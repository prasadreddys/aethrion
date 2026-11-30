// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {GenesisTestBase} from "./GenesisTestBase.sol";
import {AethrionGenesisNFT} from "../src/AethrionGenesisNFT.sol";

/// @notice A treasury that tries to re-enter withdrawProceeds when it
///         receives BNB. Used to prove the nonReentrant guard (NFT-03).
///         The inner call is wrapped in try/catch so receive() itself
///         completes: the reentrancy attempt must fail (inner call
///         reverts) while the outer payment succeeds exactly once.
contract ReenteringTreasury {
    address public target;
    bool public reentered;

    constructor(address _target) {
        target = _target;
    }

    receive() external payable {
        if (!reentered) {
            reentered = true;
            // Try to re-enter withdrawProceeds. With nonReentrant (or
            // the onlyOwner/balance checks), this inner call reverts
            // and is swallowed here, so the outer payment completes
            // exactly once. Without the guard, a second drain would
            // be possible if the balance were still present.
            try AethrionGenesisNFT(target).withdrawProceeds() {} catch {}
        }
    }
}

/// @notice AethrionGenesisNFT acceptance tests (spec §2 and §10 NFT tests).
contract GenesisNFTTest is GenesisTestBase {
    function setUp() public {
        deployGenesisStack();
    }

    // ---- Constants ----

    function test_constants() public view {
        assertEq(nft.MAX_SUPPLY(), 50_000);
        assertEq(nft.GENESIS_SUPPLY(), 333);
        assertEq(nft.STANDARD_SUPPLY(), 49_667);
        assertEq(nft.GENESIS_SUPPLY() + nft.STANDARD_SUPPLY(), nft.MAX_SUPPLY());
        assertEq(nft.MAX_PER_WALLET(), 25);
        assertEq(nft.FREE_PER_WALLET(), 1);
        assertEq(nft.PAID_PRICE(), 0.002 ether);
        assertEq(nft.DEFAULT_ROYALTY_BPS(), 500);
    }

    // ---- Genesis identification ----

    function test_firstFreeMintIsGenesisIdOne() public {
        uint256 tokenId = mintFreeAs(alice);
        assertEq(tokenId, 1);
        assertTrue(nft.isGenesis(1));
        assertEq(nft.ownerOf(1), alice);
        assertEq(nft.genesisMinted(), 1);
        assertEq(nft.totalMinted(), 1);
    }

    function test_paidMintStartsAtId334AndIsNotGenesis() public {
        uint256 first = mintPaidAs(alice, 3);
        assertEq(first, 334);
        assertFalse(nft.isGenesis(334));
        assertFalse(nft.isGenesis(779));
        assertFalse(nft.isGenesis(780));
        assertEq(nft.standardMinted(), 3);
        assertEq(nft.totalMinted(), 3);
    }

    function test_genesisIdsAreSequentialAcrossMintPaths() public {
        uint256 freeId = mintFreeAs(alice); // 1
        uint256 paidFirst = mintPaidAs(bob, 1); // 334
        uint256 genesisId2 = mintFreeAs(carol); // 2
        uint256 standardId = mintPaidAs(carol, 1); // 335
        assertEq(freeId, 1);
        assertEq(paidFirst, 334);
        assertEq(genesisId2, 2);
        assertEq(standardId, 335);
        assertTrue(nft.isGenesis(2));
        assertFalse(nft.isGenesis(335));
    }

    function test_isGenesisFalseForUnmintedToken() public view {
        assertFalse(nft.isGenesis(1));
        assertFalse(nft.isGenesis(333));
        assertFalse(nft.isGenesis(50_000));
    }

    function test_genesisStatusSurvivesTransfer() public {
        mintFreeAs(alice);
        vm.prank(alice);
        nft.transferFrom(alice, bob, 1);
        assertTrue(nft.isGenesis(1));
        assertEq(nft.ownerOf(1), bob);
    }

    // ---- Free mint ----

    function test_secondFreeMintFromSameWalletFails() public {
        mintFreeAs(alice);
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.FreeAlreadyClaimed.selector);
        nft.freeMint();
    }

    function test_freeMintBeforeEnablingFails() public {
        AethrionGenesisNFT fresh = new AethrionGenesisNFT(royaltyReceiver, treasury);
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.MintingNotEnabled.selector);
        fresh.freeMint();
    }

    function test_freeMintWhilePausedFails() public {
        nft.pause();
        vm.prank(alice);
        vm.expectRevert();
        nft.freeMint();
    }

    // ---- Paid mint ----

    function test_paidMintExactPayment() public {
        uint256 first = mintPaidAs(alice, 3);
        assertEq(first, 334);
        assertEq(nft.ownerOf(336), alice);
        assertEq(nft.standardMinted(), 3);
        assertEq(address(nft).balance, 0.006 ether);
    }

    function test_paidMintUnderpaymentFails() public {
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.IncorrectPayment.selector);
        nft.paidMint{value: 0.001 ether}(1);
    }

    function test_paidMintOverpaymentFails() public {
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.IncorrectPayment.selector);
        nft.paidMint{value: 0.003 ether}(1);
    }

    function test_paidMintZeroQuantityFails() public {
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.InvalidQuantity.selector);
        nft.paidMint{value: 0}(0);
    }

    // ---- Combined wallet cap (the v2 bug: separate counters allowed 26) ----

    function test_combinedCap25FreePlusPaid() public {
        mintFreeAs(alice); // 1
        mintPaidAs(alice, 24); // 25 total
        assertEq(nft.mintedPerWallet(alice), 25);
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.WalletLimitExceeded.selector);
        nft.paidMint{value: 0.002 ether}(1); // would be 26
    }

    function test_freeMintAfter25PaidFailsWithWalletCap() public {
        mintPaidAs(alice, 25);
        assertEq(nft.mintedPerWallet(alice), 25);
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.WalletLimitExceeded.selector);
        nft.freeMint(); // would be 26; must NOT revert FreeAlreadyClaimed
    }

    function test_paidMintBatchOverCapFails() public {
        mintPaidAs(alice, 20);
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.WalletLimitExceeded.selector);
        nft.paidMint{value: 0.002 ether * 6}(6); // 20 + 6 = 26
    }

    // ---- Free mint / paid mint coverage (no minter role exists) ----

    /// @notice Genesis and Standard minting via the only two mint
    ///         paths (freeMint and paidMint). The minter role was
    ///         removed (30 Nov 2026), so this replaces the old
    ///         test_minterCanMintGenesisAndStandard.
    function test_freeAndPaidMintCoverGenesisAndStandard() public {
        uint256 genesisId = mintFreeAs(alice); // 1
        uint256 genesisId2 = mintFreeAs(carol); // 2
        uint256 standardFirst = mintPaidAs(bob, 2); // 334, 335
        assertEq(genesisId, 1);
        assertEq(genesisId2, 2);
        assertEq(standardFirst, 334);
        assertTrue(nft.isGenesis(1));
        assertTrue(nft.isGenesis(2));
        assertFalse(nft.isGenesis(334));
        assertFalse(nft.isGenesis(335));
        assertEq(nft.mintedPerWallet(alice), 1);
        assertEq(nft.mintedPerWallet(carol), 1);
        assertEq(nft.mintedPerWallet(bob), 2);
    }

    /// @notice NFT-02: setDefaultRoyalty rejects a zero receiver with
    ///         a clear contract-specific error. (OpenZeppelin's
    ///         _setDefaultRoyalty already reverts on address(0), but
    ///         with a generic library error; this fix makes the
    ///         rejection explicit and the message clear.)
    function test_setDefaultRoyaltyRejectsZeroReceiver() public {
        vm.expectRevert("AethrionGenesisNFT: zero royalty receiver");
        nft.setDefaultRoyalty(address(0), 500);
    }

    // ---- Supply caps ----

    /// @notice The 333 Genesis supply cap, proven via freeMint only:
    ///         333 distinct wallets free-mint one Genesis Pass each,
    ///         then a 334th wallet reverts with GenesisSupplyExhausted.
    ///         Replaces the old test_genesisSupplyExhaustedAt333, which
    ///         reached the cap via the removed controller mint.
    function test_genesisSupplyExhaustedAt333ViaFreeMint() public {
        for (uint256 w = 0; w < 333; w++) {
            address wallet = address(uint160(0x1000 + w));
            vm.prank(wallet);
            nft.freeMint();
        }
        assertEq(nft.genesisMinted(), 333);
        assertEq(nft.remainingGenesis(), 0);
        // Alice has never minted, so she passes the per-wallet checks
        // and hits the supply cap.
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.GenesisSupplyExhausted.selector);
        nft.freeMint();
    }

    function test_maxSupplyCapAt50000ViaStorage() public {
        // Self-validating slot check: genesisMinted is storage slot 10
        // and standardMinted is slot 11 (inherited contracts occupy
        // slots 0-9, with _owner and _paused sharing slot 8; see the
        // contract doc). If the layout ever changes, these asserts fail
        // loudly instead of testing the wrong slots.
        mintFreeAs(alice);
        assertEq(uint256(vm.load(address(nft), bytes32(uint256(10)))), 1);
        mintPaidAs(bob, 1);
        assertEq(uint256(vm.load(address(nft), bytes32(uint256(11)))), 1);

        vm.store(address(nft), bytes32(uint256(10)), bytes32(uint256(333)));
        vm.store(address(nft), bytes32(uint256(11)), bytes32(uint256(49_667)));
        assertEq(nft.totalMinted(), 50_000);
        assertEq(nft.remainingSupply(), 0);

        // carol has never minted, so she passes the wallet checks and
        // hits the supply caps.
        vm.prank(carol);
        vm.expectRevert(AethrionGenesisNFT.GenesisSupplyExhausted.selector);
        nft.freeMint();
        vm.deal(bob, 100 ether);
        vm.prank(bob);
        vm.expectRevert(AethrionGenesisNFT.StandardSupplyExhausted.selector);
        nft.paidMint{value: 0.002 ether}(1);
    }

    function test_remainingViews() public {
        mintFreeAs(alice);
        mintPaidAs(bob, 2);
        assertEq(nft.remainingGenesis(), 332);
        assertEq(nft.remainingStandard(), 49_665);
        assertEq(nft.remainingSupply(), 49_997);
    }

    // ---- Royalty, URI, treasury, close ----

    function test_royaltyInfoFivePercent() public {
        mintFreeAs(alice);
        (address receiver, uint256 amount) = nft.royaltyInfo(1, 1 ether);
        assertEq(receiver, royaltyReceiver);
        assertEq(amount, 0.05 ether);
    }

    function test_tokenURIUsesBaseURI() public {
        nft.setBaseURI("ipfs://test/");
        mintFreeAs(alice);
        assertEq(nft.tokenURI(1), "ipfs://test/1.json");
    }

    function test_withdrawProceedsToTreasury() public {
        mintPaidAs(alice, 2);
        uint256 before = treasury.balance;
        nft.withdrawProceeds();
        assertEq(treasury.balance - before, 0.004 ether);
        assertEq(address(nft).balance, 0);
    }

    function test_onlyOwnerCanWithdrawProceeds() public {
        mintPaidAs(alice, 1);
        vm.prank(alice);
        vm.expectRevert();
        nft.withdrawProceeds();
    }

    /// @notice NFT-03: a malicious treasury that re-enters
    ///         withdrawProceeds cannot drain the contract twice. The
    ///         reentrant inner call reverts (nonReentrant / onlyOwner
    ///         / zero balance), the outer payment succeeds exactly
    ///         once, and the treasury receives only the single
    ///         0.004 ether.
    function test_withdrawProceedsReentrancyBlocked() public {
        mintPaidAs(alice, 2);
        ReenteringTreasury evil = new ReenteringTreasury(address(nft));
        nft.setTreasury(address(evil));
        nft.withdrawProceeds();
        assertTrue(evil.reentered());
        assertEq(address(evil).balance, 0.004 ether);
        assertEq(address(nft).balance, 0);
    }

    function test_closeMintingIsTerminal() public {
        nft.closeMinting();
        assertTrue(nft.mintClosed());
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.MintingNotEnabled.selector);
        nft.freeMint();
        vm.expectRevert(AethrionGenesisNFT.MintingAlreadyClosed.selector);
        nft.enableMinting();
    }

    function test_onlyOwnerCanPause() public {
        vm.prank(alice);
        vm.expectRevert();
        nft.pause();
    }
}
