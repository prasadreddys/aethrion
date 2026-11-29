// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {AethrionGenesisNFT} from "../src/AethrionGenesisNFT.sol";
import {GenesisPresale} from "../src/GenesisPresale.sol";
import {ReferralManager} from "../src/ReferralManager.sol";

/// @notice A contract that rejects all incoming BNB. Used to prove a
///         failed referral withdrawal restores the balance.
contract RejectingReferrer {
    receive() external payable {
        revert("RejectingReferrer: no BNB accepted");
    }

    fallback() external payable {
        revert("RejectingReferrer: no BNB accepted");
    }
}

/// @notice Phase 4 fork tests (spec §10). These run against a fork of
///         BSC Testnet (chain 97) and use the REAL deployed v2
///         AethrionToken as the presale token, funded from the real
///         deployer wallet's on-chain balance. They prove the Genesis
///         contracts work against live chain state, not just a fresh
///         local token.
/// @dev Read-only against the fork: no real transaction is ever sent,
///      no gas is ever spent on chain. Run with:
///      BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.binance.org:8545 \
///        forge test --match-contract GenesisForkTest
///      The RPC URL defaults to the public BSC testnet seed when the
///      env var is unset.
contract GenesisForkTest is Test {
    // Real v2 deployment on BSC Testnet (chain 97).
    address public constant V2_TOKEN = 0x986875668336C8e08Ef8991738AEe30eA1CED14f;
    address public constant V2_DEPLOYER = 0x91E02A06659BC8512180A741D55e471cC0b66CdD;

    IERC20 public token;
    AethrionGenesisNFT public nft;
    GenesisPresale public presale;
    ReferralManager public referrals;

    address public royaltyReceiver = makeAddr("royalty");
    address public treasury = makeAddr("treasury");
    address public alice = makeAddr("alice");
    address public bob = makeAddr("bob");
    address public carol = makeAddr("carol");
    address public dave = makeAddr("dave");

    function setUp() public {
        string memory rpc = vm.envOr(
            "BSC_TESTNET_RPC_URL", string("https://data-seed-prebsc-1-s1.binance.org:8545")
        );
        vm.createSelectFork(rpc);
        token = IERC20(V2_TOKEN);
    }

    function deployForkStack() internal {
        nft = new AethrionGenesisNFT(royaltyReceiver, treasury);
        referrals = new ReferralManager();
        presale = new GenesisPresale(token, nft, treasury, address(referrals));
        referrals.setPresale(address(presale));

        // Fund the presale with the full 50M reserve from the real
        // deployer wallet's on-chain balance (650,080,000 tokens).
        vm.prank(V2_DEPLOYER);
        token.transfer(address(presale), 50_000_000 ether);

        nft.enableMinting();
        presale.openClaims();
    }

    function testFork_realTokenState() public view {
        assertEq(token.totalSupply(), 1_000_000_000 ether);
        assertEq(IERC20Metadata(V2_TOKEN).name(), "AETHRION");
        assertEq(IERC20Metadata(V2_TOKEN).symbol(), "AETHR");
        // Deployer must hold at least the 50M presale reserve.
        assertGe(token.balanceOf(V2_DEPLOYER), 50_000_000 ether);
    }

    function testFork_deployAndFundPresale() public {
        deployForkStack();
        assertTrue(presale.isFunded());
        assertEq(token.balanceOf(address(presale)), 50_000_000 ether);
        assertEq(address(presale.token()), V2_TOKEN);
        assertEq(address(referrals.presale()), address(presale));
        assertEq(address(presale.referralManager()), address(referrals));
    }

    function testFork_launchRequiresFullFunding() public {
        AethrionGenesisNFT freshNft = new AethrionGenesisNFT(royaltyReceiver, treasury);
        ReferralManager freshRefs = new ReferralManager();
        GenesisPresale unfunded = new GenesisPresale(token, freshNft, treasury, address(freshRefs));
        assertFalse(unfunded.isFunded());
        vm.expectRevert(GenesisPresale.NotFunded.selector);
        unfunded.launch();
    }

    function testFork_fullClaimFlow() public {
        deployForkStack();

        // Alice free-mints Genesis Pass #1.
        vm.prank(alice);
        uint256 tokenId = nft.freeMint();
        assertEq(tokenId, 1);
        assertTrue(nft.isGenesis(tokenId));
        assertEq(nft.ownerOf(tokenId), alice);

        // Alice claims with Carol as referrer.
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        address effective = presale.claim{value: 0.01 ether}(tokenId, carol);
        assertEq(effective, carol);
        assertTrue(presale.consumed(tokenId));
        assertEq(presale.totalClaims(), 1);
        assertEq(presale.totalAllocated(), 50_000 ether);

        // Referral split: 0.001 BNB to Carol (withdrawable), 0.009 stays.
        assertEq(referrals.withdrawable(carol), 0.001 ether);
        assertEq(address(presale).balance, 0.009 ether);

        // Launch, then Alice releases her 50,000 tokens.
        presale.closeClaims(); // launch requires claims closed (LOW-3 fix)
        presale.launch();
        assertTrue(presale.launched());
        vm.prank(alice);
        presale.release(tokenId);
        assertEq(token.balanceOf(alice), 50_000 ether);
        assertEq(presale.totalReleased(), 50_000 ether);
        assertTrue(presale.releasedForToken(tokenId));
    }

    function testFork_referralSplitThreeClaims() public {
        deployForkStack();

        // Three wallets, three Genesis Passes, one referrer.
        address[3] memory holders = [alice, bob, dave];
        for (uint256 i = 0; i < 3; i++) {
            vm.prank(holders[i]);
            uint256 tokenId = nft.freeMint();
            vm.deal(holders[i], 100 ether);
            vm.prank(holders[i]);
            presale.claim{value: 0.01 ether}(tokenId, carol);
        }

        assertEq(referrals.withdrawable(carol), 0.003 ether);
        assertEq(referrals.referralCount(carol), 3);
        assertEq(referrals.totalEarned(carol), 0.003 ether);
        assertEq(address(presale).balance, 0.027 ether);

        uint256 before = carol.balance;
        vm.prank(carol);
        referrals.withdraw();
        assertEq(carol.balance - before, 0.003 ether);
        assertEq(referrals.withdrawable(carol), 0);
        assertEq(referrals.totalCommissionsPaid(), 0.003 ether);
    }

    function testFork_rejectingReferrerWithdrawRestores() public {
        deployForkStack();
        RejectingReferrer rejecter = new RejectingReferrer();

        vm.prank(alice);
        uint256 tokenId = nft.freeMint();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        presale.claim{value: 0.01 ether}(tokenId, address(rejecter));

        assertEq(referrals.withdrawable(address(rejecter)), 0.001 ether);

        vm.prank(address(rejecter));
        vm.expectRevert(ReferralManager.WithdrawFailed.selector);
        referrals.withdraw();

        // Balance restored, commission is never lost.
        assertEq(referrals.withdrawable(address(rejecter)), 0.001 ether);
        assertEq(referrals.totalCommissionsPaid(), 0);
    }

    function testFork_combinedCap25() public {
        deployForkStack();

        // Alice: 1 free + 24 paid = 25. The 26th reverts.
        vm.prank(alice);
        nft.freeMint();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        nft.paidMint{value: 0.002 ether * 24}(24);
        assertEq(nft.mintedPerWallet(alice), 25);

        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(AethrionGenesisNFT.WalletLimitExceeded.selector);
        nft.paidMint{value: 0.002 ether}(1);

        // Bob: 25 paid first, then free mint reverts with the cap.
        vm.deal(bob, 100 ether);
        vm.prank(bob);
        nft.paidMint{value: 0.002 ether * 25}(25);
        vm.prank(bob);
        vm.expectRevert(AethrionGenesisNFT.WalletLimitExceeded.selector);
        nft.freeMint();
    }

    function testFork_supplyBoundary50000() public {
        deployForkStack();

        assertEq(nft.MAX_SUPPLY(), 50_000);
        assertEq(nft.GENESIS_SUPPLY(), 333);
        assertEq(nft.STANDARD_SUPPLY(), 49_667);
        assertEq(nft.GENESIS_SUPPLY() + nft.STANDARD_SUPPLY(), nft.MAX_SUPPLY());

        // Pin the counters one short of each sub-cap (slots 10 and 11,
        // as documented in AethrionGenesisNFT.sol and pinned by the
        // local supply-cap test), then mint the last token of each kind.
        vm.store(address(nft), bytes32(uint256(11)), bytes32(uint256(49_666)));
        vm.deal(bob, 100 ether);
        vm.prank(bob);
        uint256 lastStandard = nft.paidMint{value: 0.002 ether}(1);
        assertEq(lastStandard, 50_000);
        assertFalse(nft.isGenesis(lastStandard));

        vm.deal(bob, 100 ether);
        vm.prank(bob);
        vm.expectRevert(AethrionGenesisNFT.StandardSupplyExhausted.selector);
        nft.paidMint{value: 0.002 ether}(1);

        vm.store(address(nft), bytes32(uint256(10)), bytes32(uint256(332)));
        vm.prank(alice);
        uint256 lastGenesis = nft.freeMint();
        assertEq(lastGenesis, 333);
        assertTrue(nft.isGenesis(lastGenesis));
        assertEq(nft.totalMinted(), 50_000);

        vm.prank(carol);
        vm.expectRevert(AethrionGenesisNFT.GenesisSupplyExhausted.selector);
        nft.freeMint();
    }
}
