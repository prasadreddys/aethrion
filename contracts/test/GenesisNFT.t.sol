// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {GenesisTestBase} from "./GenesisTestBase.sol";
import {AethrionGenesisNFT} from "../src/AethrionGenesisNFT.sol";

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
        nft.setMinter(address(this));
        uint256[] memory genesisIds = nft.mint(carol, 1, true); // 2
        uint256[] memory standardIds = nft.mint(carol, 1, false); // 335
        assertEq(freeId, 1);
        assertEq(paidFirst, 334);
        assertEq(genesisIds[0], 2);
        assertEq(standardIds[0], 335);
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

    // ---- Minter role ----

    function test_mintWithoutMinterRoleFails() public {
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.NotMinter.selector);
        nft.mint(alice, 1, true);
    }

    function test_minterCanMintGenesisAndStandard() public {
        nft.setMinter(address(this));
        uint256[] memory genesisIds = nft.mint(alice, 2, true);
        uint256[] memory standardIds = nft.mint(bob, 2, false);
        assertEq(genesisIds[0], 1);
        assertEq(genesisIds[1], 2);
        assertEq(standardIds[0], 334);
        assertEq(standardIds[1], 335);
        assertTrue(nft.isGenesis(1));
        assertFalse(nft.isGenesis(334));
        assertEq(nft.mintedPerWallet(alice), 2);
        assertEq(nft.mintedPerWallet(bob), 2);
    }

    function test_minterRespectsWalletCap() public {
        nft.setMinter(address(this));
        nft.mint(alice, 25, false);
        vm.expectRevert(AethrionGenesisNFT.WalletLimitExceeded.selector);
        nft.mint(alice, 1, true);
    }

    // ---- Supply caps ----

    function test_genesisSupplyExhaustedAt333() public {
        nft.setMinter(address(this));
        // 13 wallets x 25 = 325, then one wallet x 8 = 333.
        for (uint256 w = 0; w < 13; w++) {
            nft.mint(address(uint160(0x1000 + w)), 25, true);
        }
        nft.mint(address(uint160(0x2000)), 8, true);
        assertEq(nft.genesisMinted(), 333);
        assertEq(nft.remainingGenesis(), 0);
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

    function test_closeMintingIsTerminal() public {
        nft.closeMinting();
        assertTrue(nft.mintClosed());
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.MintingNotEnabled.selector);
        nft.freeMint();
        vm.expectRevert(AethrionGenesisNFT.MintingAlreadyClosed.selector);
        nft.enableMinting();
    }

    function test_onlyOwnerCanPauseAndSetMinter() public {
        vm.prank(alice);
        vm.expectRevert();
        nft.pause();
        vm.prank(alice);
        vm.expectRevert();
        nft.setMinter(alice);
    }

    function test_audit_setMinterZeroReverts() public {
        vm.expectRevert("AethrionGenesisNFT: zero minter");
        nft.setMinter(address(0));
        // A valid address still sets, so the guard is a check, not a brick.
        nft.setMinter(alice);
        assertEq(nft.minter(), alice);
    }
}
