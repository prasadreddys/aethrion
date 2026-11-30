// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// AUDIT REGRESSION TESTS — written 2026-11-26 for the AETHRION full
// functional audit, kept in the suite as regression tests for the
// findings. Covers gaps in the original 148-test suite: cumulative
// remainder recovery, non-payable treasury lock, releaseAll gas at 333
// claims, launch-while-open, vesting fund segregation, v2 presale
// proceeds cap, and fork tests against the REAL deployed v2 + v3
// contracts (owners, 26th-NFT rule, marketplace split, royalty-receiver
// DoS, deployed v3 claim flow).
// Three tests in this file originally pinned the BUGGY behaviour found
// by the audit (recoverRemainder drain, launch-while-open, vesting
// drain). They were flipped to assert the FIXED behaviour when the
// fixes landed (HIGH-1, LOW-3, MEDIUM-2); their names now say so.
import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {AethrionToken} from "../src/AethrionToken.sol";
import {AethrionGenesisNFT} from "../src/AethrionGenesisNFT.sol";
import {GenesisPresale} from "../src/GenesisPresale.sol";
import {PublicSale} from "../src/PublicSale.sol";
import {ReferralManager} from "../src/ReferralManager.sol";
import {VestingTreasury} from "../src/VestingTreasury.sol";
import {AethrionNFT} from "../src/AethrionNFT.sol";
import {MintController} from "../src/MintController.sol";
import {Marketplace} from "../src/Marketplace.sol";
import {Presale} from "../src/Presale.sol";
import {GenesisTestBase} from "./GenesisTestBase.sol";
import {AethrionTestBase} from "./AethrionTestBase.sol";

/// @notice A treasury that rejects all incoming BNB.
contract AuditRejectingTreasury {
    fallback() external payable {
        revert("AuditRejectingTreasury: no BNB accepted");
    }
}

interface IOwnable {
    function owner() external view returns (address);
}

contract AuditLocalGenesisTest is GenesisTestBase {
    /// @notice HIGH-1 regression: recoverRemainder is capped
    ///         CUMULATIVELY at PRESALE_RESERVE - totalAllocated.
    ///         `totalRecovered` tracks every recovery, so a second call
    ///         can no longer drain tokens reserved for unreleased claims.
    ///         (This test originally demonstrated the drain on the old
    ///         code; it now asserts the fix.)
    function test_audit_recoverRemainderCumulativeCap() public {
        deployGenesisStack();
        uint256 id = mintFreeAs(alice);
        claimAs(alice, id);
        presale.closeClaims();
        presale.launch();

        uint256 remainder = presale.PRESALE_RESERVE() - presale.totalAllocated();
        assertEq(remainder, 49_950_000 ether);

        // First recovery: the intended remainder.
        presale.recoverRemainder(treasury, remainder);
        assertEq(token.balanceOf(address(presale)), 50_000 ether);
        assertEq(presale.totalRecovered(), 49_950_000 ether);

        // Second recovery: must revert. Alice's reserved 50,000 can no
        // longer be taken: the cumulative cap is now 0.
        vm.expectRevert(GenesisPresale.AllocationExceeded.selector);
        presale.recoverRemainder(treasury, 50_000 ether);
        assertEq(token.balanceOf(address(presale)), 50_000 ether);
        assertEq(token.balanceOf(treasury), 49_950_000 ether);

        // Alice's confirmed purchase still releases in full.
        vm.prank(alice);
        presale.release(id);
        assertEq(token.balanceOf(alice), 50_000 ether);
        assertEq(presale.totalReleased(), 50_000 ether);
    }

    function test_audit_recoverRemainderHonestPath() public {
        deployGenesisStack();
        uint256 id = mintFreeAs(alice);
        claimAs(alice, id);
        presale.closeClaims();
        presale.launch();
        vm.prank(alice);
        presale.release(id);
        presale.recoverRemainder(treasury, 49_950_000 ether);
        assertEq(token.balanceOf(address(presale)), 0);
        vm.expectRevert();
        presale.recoverRemainder(treasury, 1);
    }

    /// @notice withdrawProceeds uses a raw push to the treasury. A
    ///         treasury that cannot receive BNB bricks the withdrawal,
    ///         but the funds are recoverable by pointing the treasury
    ///         at a payable address.
    function test_audit_withdrawProceedsRejectingTreasury() public {
        AuditRejectingTreasury bad = new AuditRejectingTreasury();
        AethrionGenesisNFT n2 = new AethrionGenesisNFT(royaltyReceiver, address(bad));
        n2.enableMinting();
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        n2.paidMint{value: 0.002 ether}(1);
        assertEq(address(n2).balance, 0.002 ether);

        vm.expectRevert("AethrionGenesisNFT: withdraw failed");
        n2.withdrawProceeds();
        assertEq(address(n2).balance, 0.002 ether);

        n2.setTreasury(treasury);
        n2.withdrawProceeds();
        assertEq(address(n2).balance, 0);
        assertEq(treasury.balance, 0.002 ether);
    }

    /// @notice releaseAll loops over every claim of the caller. Worst
    ///         case is one buyer holding all 333 Genesis Passes (via
    ///         transfer) and claiming all of them. Measure the gas.
    function test_audit_releaseAllGas333Claims() public {
        deployGenesisStack();
        address whale = makeAddr("whale");
        vm.deal(whale, 100 ether);
        // Mint 333 Genesis Passes to 333 distinct wallets via the
        // controller path, then transfer them all to the whale.
        for (uint256 i = 0; i < 333; i++) {
            address holder = address(uint160(0x1000 + i));
            uint256[] memory ids = mintGenesisAsMinter(holder, 1);
            vm.prank(holder);
            nft.transferFrom(holder, whale, ids[0]);
        }
        assertEq(nft.balanceOf(whale), 333);
        for (uint256 tokenId = 1; tokenId <= 333; tokenId++) {
            vm.prank(whale);
            presale.claim{value: 0.01 ether}(tokenId, address(0));
        }
        assertEq(presale.totalClaims(), 333);
        assertEq(presale.totalAllocated(), 16_650_000 ether);
        presale.closeClaims();
        presale.launch();

        uint256 g0 = gasleft();
        vm.prank(whale);
        presale.releaseAll();
        uint256 gUsed = g0 - gasleft();
        emit log_named_uint("releaseAll gas, 333 claims", gUsed);
        assertEq(presale.totalReleased(), 16_650_000 ether);
        assertEq(token.balanceOf(whale), 16_650_000 ether);
    }

    /// @notice LOW-3 regression: launch() requires claims to be closed
    ///         first. Launching while claims are open reverts, so no
    ///         claim can land after launch has been authorised. (This
    ///         test originally demonstrated the old behaviour, where
    ///         launch succeeded with claims open.)
    function test_audit_launchWhileClaimsOpenReverts() public {
        deployGenesisStack();
        assertTrue(presale.claimsEnabled());
        vm.expectRevert(GenesisPresale.ClaimsStillOpen.selector);
        presale.launch();
        assertFalse(presale.launched());

        // The intended order works: close claims, then launch.
        presale.closeClaims();
        presale.launch();
        assertTrue(presale.launched());

        // And no claim can land after launch.
        uint256 id = mintFreeAs(alice);
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.ClaimsNotOpen.selector);
        presale.claim{value: 0.01 ether}(id, address(0));
    }

    /// @notice LOW-4 regression: wiring a zero address as the presale
    ///         (ReferralManager) or the referral manager (GenesisPresale)
    ///         reverts. Setting zero used to brick referred claims until
    ///         someone reset the address.
    ///         REF-01 (audit 30 Nov 2026): the presale pointer is now
    ///         set-once, so a valid address can no longer re-point it
    ///         either — re-pointing reverts AlreadySet.
    function test_audit_setPresaleZeroReverts() public {
        deployGenesisStack();
        vm.expectRevert("ReferralManager: zero presale");
        referrals.setPresale(address(0));
        assertEq(referrals.presale(), address(presale));
        // Re-pointing to a valid address also reverts now (set-once).
        vm.expectRevert(ReferralManager.AlreadySet.selector);
        referrals.setPresale(alice);
        assertEq(referrals.presale(), address(presale));
    }

    function test_audit_setReferralManagerZeroReverts() public {
        deployGenesisStack();
        vm.expectRevert("GenesisPresale: zero referral manager");
        presale.setReferralManager(address(0));
        assertEq(address(presale.referralManager()), address(referrals));
        // A valid address still sets fine.
        presale.setReferralManager(alice);
        assertEq(address(presale.referralManager()), alice);
    }

    /// @notice MEDIUM-2 regression: VestingTreasury.withdrawTreasury is
    ///         capped at the contract balance minus the tokens still owed
    ///         to vesting beneficiaries. The owner can no longer drain
    ///         funds backing a live schedule. (This test originally
    ///         demonstrated the drain on the old code; it now asserts
    ///         the fix.)
    function test_audit_vestingWithdrawCappedAtFreeBalance() public {
        deployGenesisStack();
        VestingTreasury v = new VestingTreasury(token);
        token.transfer(address(v), 100_000_000 ether);
        uint256 id = v.createVesting(alice, 100_000_000 ether, block.timestamp, 365 days, 1095 days);
        assertEq(v.totalUnreleased(), 100_000_000 ether);

        // The full 100M backs the schedule: no free balance to withdraw.
        vm.expectRevert(VestingTreasury.InsufficientReserve.selector);
        v.withdrawTreasury(treasury, 100_000_000 ether);
        assertEq(token.balanceOf(address(v)), 100_000_000 ether);
        vm.expectRevert(VestingTreasury.InsufficientReserve.selector);
        v.withdrawTreasury(treasury, 1 ether);

        // Unallocated tokens above the schedule ARE withdrawable.
        token.transfer(address(v), 1_000_000 ether);
        v.withdrawTreasury(treasury, 1_000_000 ether);
        assertEq(token.balanceOf(address(v)), 100_000_000 ether);

        // After the schedule fully vests and releases, nothing is owed
        // and the cap opens up (balance is 0 here, so any withdrawal
        // still reverts on the balance check).
        vm.warp(block.timestamp + 365 days + 1095 days + 1);
        assertEq(v.claimable(id), 100_000_000 ether);
        v.release(id);
        assertEq(token.balanceOf(alice), 100_000_000 ether);
        assertEq(v.totalUnreleased(), 0);
        assertEq(token.balanceOf(address(v)), 0);
        vm.expectRevert(VestingTreasury.InsufficientReserve.selector);
        v.withdrawTreasury(treasury, 1 ether);
    }
}

contract AuditLocalV2Test is AethrionTestBase {
    /// @notice RewardDistributor recovery is capped per call at the
    ///         remainder, but cumulative recovery is bounded only by the
    ///         contract balance. With no donations that equals the
    ///         remainder, so the invariant holds; a donation lets the
    ///         owner recover remainder + donation.
    function test_audit_rewardDistributorCumulativeRecovery() public {
        deployStack();
        enableMinting();
        controller.closeMinting();
        distributor.recoverReserve(treasury, 100_000_000 ether);
        distributor.recoverReserve(treasury, 100_000_000 ether);
        assertEq(token.balanceOf(address(distributor)), 0);
        vm.expectRevert();
        distributor.recoverReserve(treasury, 1);
    }

    function test_audit_rewardDistributorRecoveryExceedsRemainderOnlyByDonation() public {
        deployStack();
        enableMinting();
        controller.closeMinting();
        // A third party donates 1M tokens to the distributor.
        token.transfer(address(distributor), 1_000_000 ether);
        distributor.recoverReserve(treasury, 200_000_000 ether);
        distributor.recoverReserve(treasury, 1_000_000 ether);
        assertEq(token.balanceOf(address(distributor)), 0);
    }

    /// @notice MAX_PROCEEDS (10 BNB) is never referenced in buy(), but
    ///         the 150M allocation cap implies it exactly: 150M / 30k =
    ///         5,000 units x 0.002 BNB = 10 BNB.
    function test_audit_v2PresaleMaxProceedsImpliedByAllocation() public {
        deployStack();
        vm.warp(PRESALE_START + 1);
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        presale.buy{value: 10 ether}();
        assertEq(presale.totalSold(), 150_000_000 ether);
        assertEq(presale.totalRaised(), 10 ether);
        assertEq(presale.totalRaised(), presale.MAX_PROCEEDS());
        vm.prank(alice);
        vm.expectRevert();
        presale.buy{value: 0.002 ether}();
    }
}

contract AuditForkTest is Test {
    address public constant DEPLOYER = 0x91E02A06659BC8512180A741D55e471cC0b66CdD;
    // Admin wallet (main wallet): owns all v5 contracts since the ADM-1
    // ownership transfer on 30 Nov 2026. The v2 contracts stay deployer-owned.
    address public constant ADMIN = 0xFB92c7612444d69f9C03d1a2bE937D64B21035E8;

    address public constant V2_TOKEN = 0x986875668336C8e08Ef8991738AEe30eA1CED14f;
    address public constant V2_NFT = 0xE548fA687DC83D390d96dEA2DE479f861E5388Cc;
    address public constant V2_MC = 0xA72022aF507f08D269E9c791F3CA4de690446FFb;
    address public constant V2_DIST = 0xD631a8bce797406D5199a3361AA3Ada603AD3Cad;
    address public constant V2_PRESALE = 0xbD74da897f53e06d22728Bcdf26C4c0092e62A47;
    address public constant V2_MARKET = 0x788882a074Bf6cD1398a535DEC66a0112BB3c61a;
    address public constant V2_VEST = 0x5772bCd1e4838f31F3B0A47eAa7dEa93351F39cc;

    address public constant G_TOKEN = 0xC26437FA1f94a05c776CB92f54E186d083B42cC6;
    address public constant G_NFT = 0x24622fa2f68D704cF293530d821F94F6524abca6;
    address public constant G_PRESALE = 0x3a56a3218e386d73a0B5Fb8F416c941E942D7B3a;
    address public constant G_PUBLICSALE = 0x278ED98a9A44D7a4740F7d899795d4e3679748f5;
    address public constant G_REF = 0xfE0C2cce40C0D68FF3d1F3aA377CEab65b8Ac059;
    address public constant G_VEST = 0x6C0ce0f848855642d97B3D2a62895Be274a2315b;

    function setUp() public {
        string memory rpc = vm.envOr(
            "BSC_TESTNET_RPC_URL", string("https://data-seed-prebsc-1-s1.binance.org:8545")
        );
        vm.createSelectFork(rpc);
    }

    // v2 contracts stay deployer-owned; v5 contracts are admin-owned
    // since the ADM-1 transfer on 30 Nov 2026.
    function testFork_audit_ownersAreSingleDeployer() public view {
        address[7] memory v2Contracts = [
            V2_TOKEN, V2_NFT, V2_MC, V2_DIST, V2_PRESALE, V2_MARKET, V2_VEST
        ];
        for (uint256 i = 0; i < v2Contracts.length; i++) {
            assertEq(IOwnable(v2Contracts[i]).owner(), DEPLOYER);
        }
        address[5] memory v5Contracts = [
            G_TOKEN, G_NFT, G_PRESALE, G_REF, G_VEST
        ];
        for (uint256 i = 0; i < v5Contracts.length; i++) {
            assertEq(IOwnable(v5Contracts[i]).owner(), ADMIN);
        }
    }

    // NOTE: pins LIVE testnet state as of 28 Nov 2026 evening on the v5 deployment
    // (AETHRION 2.0: 4 minted: 2 Genesis + 2 Standard; 2 presale claims;
    // 100,000 allocated; presale balance 49,900,000; 2 public claims;
    // 100,000 allocated; public balance 33,250,000). Live state moves with
    // every mint/claim, so update these pins when it does. The v4 (333)
    // deployment stays live at the old addresses as history.
    function testFork_audit_liveStateMatchesRecord() public view {
        assertEq(IERC20(V2_TOKEN).totalSupply(), 1_000_000_000 ether);
        assertEq(IERC20(G_TOKEN).totalSupply(), 1_000_000_000 ether);
        assertEq(AethrionGenesisNFT(G_NFT).totalMinted(), 4);
        assertEq(AethrionGenesisNFT(G_NFT).genesisMinted(), 2);
        assertEq(AethrionGenesisNFT(G_NFT).standardMinted(), 2);
        assertEq(GenesisPresale(G_PRESALE).totalClaims(), 2);
        assertEq(GenesisPresale(G_PRESALE).totalAllocated(), 100_000 ether);
        assertTrue(GenesisPresale(G_PRESALE).launched());
        assertEq(PublicSale(G_PUBLICSALE).totalClaims(), 2);
        assertEq(PublicSale(G_PUBLICSALE).totalAllocated(), 100_000 ether);
        assertTrue(PublicSale(G_PUBLICSALE).launched());
        assertEq(IERC20(G_TOKEN).balanceOf(G_PUBLICSALE), 33_250_000 ether);
        assertEq(MintController(V2_MC).freeMinted(), 1);
        assertEq(MintController(V2_MC).paidMinted(), 1);
        assertEq(Presale(V2_PRESALE).totalSold(), 30_000 ether);
        assertEq(IERC20(G_TOKEN).balanceOf(G_PRESALE), 49_900_000 ether);
    }

    /// @notice v2 tracks free and paid counters independently: one
    ///         wallet can free-mint 1 AND paid-mint 25 = 26 NFTs, one
    ///         more than the stated 25-per-wallet limit.
    function testFork_audit_v2TwentySixthNFT() public {
        address user = makeAddr("forkuser");
        vm.deal(user, 100 ether);
        MintController mc = MintController(V2_MC);
        AethrionNFT nft = AethrionNFT(V2_NFT);
        uint256 before = nft.totalMinted();

        vm.prank(user);
        mc.freeMint();
        vm.prank(user);
        mc.paidMint{value: 0.05 ether}(25);

        assertEq(nft.balanceOf(user), 26);
        assertEq(mc.freeClaimed(user), 1);
        assertEq(mc.paidClaimed(user), 25);
        assertEq(nft.totalMinted(), before + 26);
        // A 27th NFT is correctly refused (paid cap hit).
        vm.prank(user);
        vm.expectRevert();
        mc.paidMint{value: 0.002 ether}(1);
    }

    /// @notice Full marketplace buy on the REAL deployed contracts:
    ///         owner activates (fork-pranked), deployer lists NFT #1 at
    ///         1 BNB, a buyer buys. Fee 2.5% + royalty 5% + seller 92.5%.
    function testFork_audit_marketplaceBuySplit() public {
        Marketplace market = Marketplace(V2_MARKET);
        AethrionNFT nft = AethrionNFT(V2_NFT);
        address feeRecipient = market.feeRecipient();
        address buyer = makeAddr("forkbuyer");
        vm.deal(buyer, 10 ether);

        (address royaltyReceiver, uint256 royaltyAmount) = nft.royaltyInfo(1, 1 ether);
        assertEq(royaltyReceiver, DEPLOYER);
        assertEq(royaltyAmount, 0.05 ether);
        assertEq(market.feeBps(), 250);

        vm.startPrank(DEPLOYER);
        market.setMintClosed();
        market.setPresaleClosed();
        market.activate();
        nft.approve(V2_MARKET, 1);
        market.list(1, 1 ether);
        vm.stopPrank();

        // On the testnet deployment the fee recipient, royalty receiver
        // and seller are all the deployer (placeholder setup), so the
        // deployer receives the whole 1 BNB: seller 0.925 + royalty
        // 0.05 + fee 0.025. The split itself is verified with distinct
        // addresses in the local Marketplace tests.
        assertEq(feeRecipient, DEPLOYER);
        uint256 deployerBefore = DEPLOYER.balance;
        vm.prank(buyer);
        market.buy{value: 1 ether}(1);

        assertEq(nft.ownerOf(1), buyer);
        assertEq(DEPLOYER.balance - deployerBefore, 1 ether);
        (,, bool active) = market.listings(1);
        assertFalse(active);
    }

    /// @notice If the royalty receiver cannot receive BNB, EVERY
    ///         marketplace buy reverts (royalty push is required). The
    ///         owner controls the receiver, so this is owner-gated.
    function testFork_audit_royaltyReceiverDoS() public {
        Marketplace market = Marketplace(V2_MARKET);
        AethrionNFT nft = AethrionNFT(V2_NFT);
        AuditRejectingTreasury bad = new AuditRejectingTreasury();
        address buyer = makeAddr("forkbuyer2");
        vm.deal(buyer, 10 ether);

        vm.startPrank(DEPLOYER);
        market.setMintClosed();
        market.setPresaleClosed();
        market.activate();
        nft.approve(V2_MARKET, 2);
        market.list(2, 1 ether);
        nft.setDefaultRoyalty(address(bad), 500);
        vm.stopPrank();

        vm.prank(buyer);
        vm.expectRevert("Marketplace: royalty payment failed");
        market.buy{value: 1 ether}(2);

        // Restoring a payable receiver unblocks trading.
        vm.prank(DEPLOYER);
        nft.setDefaultRoyalty(DEPLOYER, 500);
        vm.prank(buyer);
        market.buy{value: 1 ether}(2);
        assertEq(nft.ownerOf(2), buyer);
    }

    /// @notice FALSIFIED CANDIDATE: setDefaultRoyalty has no explicit
    ///         zero-receiver check in the AETHRION code, but OpenZeppelin's
    ///         _setDefaultRoyalty reverts ERC2981InvalidDefaultRoyaltyReceiver
    ///         for address(0), so a zero royalty receiver (and any royalty
    ///         burn to 0x0) is impossible. This test pins that guard.
    function testFork_audit_royaltyReceiverZeroReverts() public {
        AethrionNFT nft = AethrionNFT(V2_NFT);
        vm.prank(DEPLOYER);
        vm.expectRevert();
        nft.setDefaultRoyalty(address(0), 500);
    }

    /// @notice Full claim flow against the REAL deployed v5 contracts on
    ///         the fork: reopen claims (owner-pranked), free-mint Genesis
    ///         #2, claim with a referrer, verify the 0.001/0.009 split,
    ///         release the 50,000 tokens (presale already launched).
    function testFork_audit_deployedV3ClaimFlow() public {
        AethrionGenesisNFT nft = AethrionGenesisNFT(G_NFT);
        GenesisPresale presale = GenesisPresale(G_PRESALE);
        ReferralManager refs = ReferralManager(G_REF);
        address carol = makeAddr("forkcarol");
        address bob = makeAddr("forkbob");
        vm.deal(carol, 10 ether);

        vm.prank(ADMIN);
        presale.openClaims();

        vm.prank(carol);
        uint256 id = nft.freeMint();
        assertEq(id, 3);
        assertTrue(nft.isGenesis(id));

        uint256 presaleBnbBefore = address(presale).balance;
        vm.prank(carol);
        presale.claim{value: 0.01 ether}(id, bob);

        assertEq(presale.totalClaims(), 3);
        assertEq(presale.totalAllocated(), 150_000 ether);
        assertEq(refs.withdrawable(bob), 0.001 ether);
        assertEq(address(presale).balance - presaleBnbBefore, 0.009 ether);
        assertEq(refs.referrerOf(carol), bob);

        vm.prank(carol);
        presale.release(id);
        assertEq(IERC20(G_TOKEN).balanceOf(carol), 50_000 ether);
        assertEq(presale.totalReleased(), 150_000 ether);
    }
}
