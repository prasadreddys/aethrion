// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {GenesisTestBase} from "./GenesisTestBase.sol";
import {ReferralManager} from "../src/ReferralManager.sol";
import {GenesisPresale} from "../src/GenesisPresale.sol";

/// @notice A referrer contract that always rejects BNB. Used to prove a
///         failed payout never loses the commission.
contract Rejector {
    function withdrawFrom(ReferralManager manager) external {
        manager.withdraw();
    }

    receive() external payable {
        revert("Rejector: no BNB");
    }
}

/// @notice A referrer contract that tries to re-enter withdraw() from its
///         receive hook. Used to prove the reentrancy guard holds: the
///         inner call reverts, the outer withdrawal still succeeds once.
contract ReentrancyAttacker {
    ReferralManager public immutable manager;
    bool public reentered;

    constructor(ReferralManager _manager) {
        manager = _manager;
    }

    function withdrawFrom() external {
        manager.withdraw();
    }

    receive() external payable {
        if (!reentered) {
            reentered = true;
            try manager.withdraw() {} catch {}
        }
    }
}

/// @notice ReferralManager acceptance tests (spec §6 and §10 referral tests).
contract ReferralManagerTest is GenesisTestBase {
    // Accept rescued BNB (the test contract is the ReferralManager owner).
    receive() external payable {}

    function setUp() public {
        deployGenesisStack();
    }

    // ---- Attribution ----

    function test_firstReferralAttribution() public {
        mintFreeAs(alice);
        claimWithReferrerAs(alice, 1, bob);
        assertEq(referrals.referrerOf(alice), bob);
        assertEq(referrals.withdrawable(bob), 0.001 ether);
        assertEq(referrals.totalEarned(bob), 0.001 ether);
        assertEq(referrals.referralCount(bob), 1);
        assertEq(referrals.totalReferrals(), 1);
    }

    function test_permanentReferrerFirstWins() public {
        mintGenesisAsMinter(alice, 2);
        claimWithReferrerAs(alice, 1, bob);
        claimWithReferrerAs(alice, 2, carol); // carol's code is ignored
        assertEq(referrals.referrerOf(alice), bob);
        assertEq(referrals.withdrawable(bob), 0.002 ether);
        assertEq(referrals.withdrawable(carol), 0);
        assertEq(referrals.referralCount(bob), 2);
        assertEq(referrals.referralCount(carol), 0);
    }

    function test_noReferrerNoCommission() public {
        mintFreeAs(alice);
        claimAs(alice, 1);
        assertEq(referrals.referrerOf(alice), address(0));
        assertEq(referrals.withdrawable(bob), 0);
        assertEq(referrals.totalReferrals(), 0);
        assertEq(address(presale).balance, 0.01 ether);
    }

    function test_storedReferrerEarnsEvenWithoutCode() public {
        mintGenesisAsMinter(alice, 2);
        claimWithReferrerAs(alice, 1, bob);
        claimAs(alice, 2); // no code passed, but bob is permanent
        assertEq(referrals.withdrawable(bob), 0.002 ether);
        assertEq(referrals.referralCount(bob), 2);
    }

    // ---- Self-referral ----

    function test_selfReferralRevertsWholeClaim() public {
        mintFreeAs(alice);
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(ReferralManager.SelfReferral.selector);
        presale.claim{value: 0.01 ether}(1, alice);
        assertFalse(presale.isClaimed(1));
        assertEq(referrals.referrerOf(alice), address(0));
    }

    function test_selfReferralIgnoredWhenStoredReferrerExists() public {
        mintGenesisAsMinter(alice, 2);
        claimWithReferrerAs(alice, 1, bob);
        // Passing herself now is ignored: the stored referrer governs.
        claimWithReferrerAs(alice, 2, alice);
        assertEq(referrals.referrerOf(alice), bob);
        assertEq(referrals.withdrawable(bob), 0.002 ether);
        assertEq(referrals.withdrawable(alice), 0);
    }

    // ---- Commission math ----

    function test_commissionMathThreeReferrals() public {
        mintFreeAs(alice);
        mintFreeAs(bob);
        mintFreeAs(carol);
        claimWithReferrerAs(alice, 1, dave);
        claimWithReferrerAs(bob, 2, dave);
        claimWithReferrerAs(carol, 3, dave);
        assertEq(referrals.withdrawable(dave), 0.003 ether);
        assertEq(referrals.totalEarned(dave), 0.003 ether);
        assertEq(referrals.referralCount(dave), 3);
        // Project keeps 0.009 per claim: 3 x 0.009 = 0.027.
        assertEq(address(presale).balance, 0.027 ether);
        assertEq(address(referrals).balance, 0.003 ether);
    }

    function test_noCommissionRetroactively() public {
        // First claim with no referrer earns nobody anything. A later
        // claim with a referrer pays only for that later claim.
        mintGenesisAsMinter(alice, 2);
        claimAs(alice, 1);
        assertEq(referrals.totalReferrals(), 0);
        claimWithReferrerAs(alice, 2, bob);
        assertEq(referrals.withdrawable(bob), 0.001 ether);
        assertEq(referrals.referralCount(bob), 1);
    }

    // ---- Withdrawals ----

    function test_withdrawSucceedsOnce() public {
        mintFreeAs(alice);
        claimWithReferrerAs(alice, 1, bob);
        uint256 before = bob.balance;
        vm.prank(bob);
        referrals.withdraw();
        assertEq(bob.balance - before, 0.001 ether);
        assertEq(referrals.withdrawable(bob), 0);
        assertEq(referrals.totalCommissionsPaid(), 0.001 ether);
        vm.prank(bob);
        vm.expectRevert(ReferralManager.NothingToWithdraw.selector);
        referrals.withdraw();
    }

    function test_withdrawFailedRestoresBalance() public {
        Rejector rejector = new Rejector();
        mintFreeAs(alice);
        claimWithReferrerAs(alice, 1, address(rejector));
        assertEq(referrals.withdrawable(address(rejector)), 0.001 ether);
        vm.expectRevert(ReferralManager.WithdrawFailed.selector);
        rejector.withdrawFrom(referrals);
        // The commission is NOT lost: it stays withdrawable.
        assertEq(referrals.withdrawable(address(rejector)), 0.001 ether);
        assertEq(address(referrals).balance, 0.001 ether);
    }

    function test_withdrawReentrancyAttemptFails() public {
        ReentrancyAttacker attacker = new ReentrancyAttacker(referrals);
        mintFreeAs(alice);
        claimWithReferrerAs(alice, 1, address(attacker));
        assertEq(referrals.withdrawable(address(attacker)), 0.001 ether);
        attacker.withdrawFrom();
        // The attacker got paid exactly once; the re-entrant call failed.
        assertTrue(attacker.reentered());
        assertEq(address(attacker).balance, 0.001 ether);
        assertEq(referrals.withdrawable(address(attacker)), 0);
        vm.expectRevert(ReferralManager.NothingToWithdraw.selector);
        attacker.withdrawFrom();
    }

    // ---- Scope: what never earns a commission ----

    function test_noCommissionForFreeOrPaidMints() public {
        mintFreeAs(alice);
        mintPaidAs(bob, 2);
        assertEq(referrals.totalReferrals(), 0);
        assertEq(referrals.withdrawable(alice), 0);
        assertEq(referrals.withdrawable(bob), 0);
    }

    function test_recordClaimOnlyAuthorisedSales() public {
        vm.deal(address(this), 1 ether);
        vm.expectRevert(ReferralManager.NotSale.selector);
        referrals.recordClaim{value: 0.001 ether}(alice, bob);
    }

    function test_recordClaimFromPublicSaleWrongValueFails() public {
        vm.deal(address(publicSale), 1 ether);
        vm.prank(address(publicSale));
        vm.expectRevert(ReferralManager.IncorrectCommission.selector);
        referrals.recordClaim{value: 0.001 ether}(alice, bob);
    }

    function test_recordClaimFromPublicSaleCorrectValueSucceeds() public {
        vm.deal(address(publicSale), 1 ether);
        vm.prank(address(publicSale));
        address effective = referrals.recordClaim{value: 0.0015 ether}(alice, bob);
        assertEq(effective, bob);
        assertEq(referrals.publicSaleWithdrawable(bob), 0.0015 ether);
        assertEq(referrals.presaleWithdrawable(bob), 0);
        assertEq(referrals.withdrawable(bob), 0.0015 ether);
    }

    function test_onlyOwnerCanSetPublicSale() public {
        vm.prank(alice);
        vm.expectRevert();
        referrals.setPublicSale(alice);
    }

    function test_recordClaimWrongValueFails() public {
        vm.deal(address(presale), 1 ether);
        vm.prank(address(presale));
        vm.expectRevert(ReferralManager.IncorrectCommission.selector);
        referrals.recordClaim{value: 0.002 ether}(alice, bob);
    }

    function test_referralCodeDerivedFromAddress() public view {
        bytes32 code = referrals.referralCode(bob);
        assertEq(code, keccak256(abi.encodePacked(bob)));
        assertTrue(referrals.referralCode(bob) != referrals.referralCode(carol));
        assertTrue(referrals.referralCode(bob) != referrals.referralCode(address(0)));
    }

    function test_onlyOwnerCanSetPresale() public {
        vm.prank(alice);
        vm.expectRevert();
        referrals.setPresale(alice);
    }

    /// @notice REF-01: the sale pointers are set-once. Re-pointing
    ///         to a different contract reverts AlreadySet, so a
    ///         miswiring cannot brick referred claims. Uses a fresh
    ///         ReferralManager because setUp already points this
    ///         test's manager at the deployed sales.
    function test_setPresaleIsSetOnce() public {
        ReferralManager fresh = new ReferralManager();
        fresh.setPresale(alice);
        assertEq(fresh.presale(), alice);
        vm.expectRevert(ReferralManager.AlreadySet.selector);
        fresh.setPresale(bob);
    }

    /// @notice REF-01: the public sale pointer is set-once too.
    function test_setPublicSaleIsSetOnce() public {
        ReferralManager fresh = new ReferralManager();
        fresh.setPublicSale(alice);
        assertEq(fresh.publicSale(), alice);
        vm.expectRevert(ReferralManager.AlreadySet.selector);
        fresh.setPublicSale(bob);
    }

    /// @notice REF-02: force-sent BNB (balance above totalOwed) is
    ///         rescuable by the owner, while owed commissions are
    ///         untouched.
    function test_rescueExcessRecoversForceSentBNB() public {
        // Simulate force-sent BNB: vm.deal sets the balance without
        // going through recordClaim, so totalOwed stays 0.
        vm.deal(address(referrals), 1 ether);
        assertEq(referrals.totalOwed(), 0);
        uint256 ownerBefore = address(this).balance;
        referrals.rescueExcess();
        assertEq(address(referrals).balance, 0);
        assertEq(address(this).balance, ownerBefore + 1 ether);
    }

    /// @notice REF-02: rescueExcess reverts when there is no excess.
    function test_rescueExcessRevertsWhenNothingExcess() public {
        vm.expectRevert(ReferralManager.NothingToRescue.selector);
        referrals.rescueExcess();
    }

    /// @notice NFT-01: one Genesis Pass per wallet means a wallet can no
    ///         longer get its two passes from two separate calls (freeMint
    ///         then a controller mint, or the reverse). This test keeps
    ///         its coverage of the claim() return value by giving alice
    ///         both passes in a single controller call, which consumes
    ///         the free allowance once (see GenesisNFT.t.sol).
    function test_presaleClaimWithReferrerEmitsEffectiveReferrer() public {
        // First claim with bob, second with carol: both credit bob.
        mintGenesisAsMinter(alice, 2); // token IDs 1 and 2
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        address effective = presale.claim{value: 0.01 ether}(1, bob);
        assertEq(effective, bob);
        vm.prank(alice);
        effective = presale.claim{value: 0.01 ether}(2, carol);
        assertEq(effective, bob);
    }

    // ---- Two-sale accounting (AETHRION 2.0) ----

    function test_perSaleCommissionsAndTotals() public {
        mintFreeAs(alice);
        claimWithReferrerAs(alice, 1, bob); // presale: 0.001
        publicSale.openClaims();
        claimPublicWithReferrerAs(carol, 0, bob); // public sale: 0.0015
        // Per-sale earned and counts.
        assertEq(referrals.presaleEarned(bob), 0.001 ether);
        assertEq(referrals.publicSaleEarned(bob), 0.0015 ether);
        assertEq(referrals.presaleReferralCount(bob), 1);
        assertEq(referrals.publicSaleReferralCount(bob), 1);
        assertEq(referrals.presaleWithdrawable(bob), 0.001 ether);
        assertEq(referrals.publicSaleWithdrawable(bob), 0.0015 ether);
        // Aggregates still work exactly as before.
        assertEq(referrals.totalEarned(bob), 0.0025 ether);
        assertEq(referrals.referralCount(bob), 2);
        assertEq(referrals.withdrawable(bob), 0.0025 ether);
        assertEq(referrals.totalPresaleReferrals(), 1);
        assertEq(referrals.totalPublicSaleReferrals(), 1);
        assertEq(referrals.totalReferrals(), 2);
        // Project shares stay in their own sale contracts.
        assertEq(address(presale).balance, 0.009 ether);
        assertEq(address(publicSale).balance, 0.0135 ether);
        assertEq(address(referrals).balance, 0.0025 ether);
    }

    function test_permanentReferrerAcrossSalesPresaleFirst() public {
        mintFreeAs(alice);
        claimWithReferrerAs(alice, 1, bob); // presale refers bob
        publicSale.openClaims();
        // Public claim passes carol's code: the stored referrer wins.
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        address effective = publicSale.claim{value: 0.015 ether}(0, carol);
        assertEq(effective, bob);
        assertEq(referrals.referrerOf(alice), bob);
        assertEq(referrals.presaleEarned(bob), 0.001 ether);
        assertEq(referrals.publicSaleEarned(bob), 0.0015 ether);
        assertEq(referrals.publicSaleEarned(carol), 0);
        assertEq(referrals.publicSaleReferralCount(carol), 0);
    }

    function test_permanentReferrerAcrossSalesPublicFirst() public {
        mintFreeAs(alice);
        publicSale.openClaims();
        claimPublicWithReferrerAs(alice, 0, bob); // public sale refers bob
        // Presale claim passes carol's code: the stored referrer wins.
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        address effective = presale.claim{value: 0.01 ether}(1, carol);
        assertEq(effective, bob);
        assertEq(referrals.referrerOf(alice), bob);
        assertEq(referrals.publicSaleEarned(bob), 0.0015 ether);
        assertEq(referrals.presaleEarned(bob), 0.001 ether);
        assertEq(referrals.presaleEarned(carol), 0);
    }

    function test_selfReferralRevertsPublicSaleClaim() public {
        publicSale.openClaims();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(ReferralManager.SelfReferral.selector);
        publicSale.claim{value: 0.015 ether}(0, alice);
        assertFalse(publicSale.isClaimed(alice));
        assertEq(referrals.referrerOf(alice), address(0));
    }

    function test_withdrawPaysBothSalesWithExactAttribution() public {
        mintFreeAs(alice);
        claimWithReferrerAs(alice, 1, bob); // presale: 0.001 to bob
        publicSale.openClaims();
        claimPublicWithReferrerAs(carol, 0, bob); // public: 0.0015 to bob
        uint256 before = bob.balance;
        vm.prank(bob);
        referrals.withdraw();
        assertEq(bob.balance - before, 0.0025 ether);
        assertEq(referrals.withdrawable(bob), 0);
        assertEq(referrals.presaleWithdrawable(bob), 0);
        assertEq(referrals.publicSaleWithdrawable(bob), 0);
        assertEq(referrals.totalPresaleCommissionsPaid(), 0.001 ether);
        assertEq(referrals.totalPublicSaleCommissionsPaid(), 0.0015 ether);
        assertEq(referrals.totalCommissionsPaid(), 0.0025 ether);
        vm.prank(bob);
        vm.expectRevert(ReferralManager.NothingToWithdraw.selector);
        referrals.withdraw();
    }

    function test_withdrawPublicSaleOnlyAttribution() public {
        publicSale.openClaims();
        claimPublicWithReferrerAs(alice, 0, bob); // public only: 0.0015
        vm.prank(bob);
        referrals.withdraw();
        assertEq(referrals.totalPublicSaleCommissionsPaid(), 0.0015 ether);
        assertEq(referrals.totalPresaleCommissionsPaid(), 0);
        assertEq(referrals.totalCommissionsPaid(), 0.0015 ether);
    }

    function test_rejectingReferrerPublicSaleClaimSucceeds() public {
        Rejector rejector = new Rejector();
        publicSale.openClaims();
        // The claim must NOT revert: the 0.0015 commission is credited
        // to a withdrawable balance, never pushed to the referrer.
        claimPublicWithReferrerAs(alice, 0, address(rejector));
        assertTrue(publicSale.isClaimed(alice));
        assertEq(referrals.publicSaleWithdrawable(address(rejector)), 0.0015 ether);
        assertEq(referrals.withdrawable(address(rejector)), 0.0015 ether);
        vm.expectRevert(ReferralManager.WithdrawFailed.selector);
        rejector.withdrawFrom(referrals);
        // The commission is NOT lost: both buckets stay intact.
        assertEq(referrals.publicSaleWithdrawable(address(rejector)), 0.0015 ether);
        assertEq(referrals.presaleWithdrawable(address(rejector)), 0);
        assertEq(address(referrals).balance, 0.0015 ether);
    }
}
