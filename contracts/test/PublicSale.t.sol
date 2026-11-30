// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {GenesisTestBase} from "./GenesisTestBase.sol";
import {PublicSale} from "../src/PublicSale.sol";
import {ReferralManager} from "../src/ReferralManager.sol";

/// @notice A referrer contract that always rejects BNB. Used to prove a
///         failed payout never loses the commission or blocks the claim.
contract PublicSaleRejector {
    function withdrawFrom(ReferralManager manager) external {
        manager.withdraw();
    }

    receive() external payable {
        revert("PublicSaleRejector: no BNB");
    }
}

/// @notice PublicSale acceptance tests (AETHRION 2.0 spec §5).
contract PublicSaleTest is GenesisTestBase {
    uint256 internal constant WINDOW = 7 days;

    function setUp() public {
        deployGenesisStack();
    }

    function openPublicSale() internal {
        publicSale.openClaims();
    }

    function openPublicSaleWithWindow() internal {
        publicSale.setPriorityEnd(block.timestamp + WINDOW);
        publicSale.openClaims();
    }

    // ---- Constants and funding ----

    function test_constants() public view {
        assertEq(publicSale.CLAIM_PRICE(), 0.015 ether);
        assertEq(publicSale.TOKENS_PER_CLAIM(), 50_000 ether);
        assertEq(publicSale.MAX_CLAIMS(), 667);
        assertEq(publicSale.MAX_ALLOCATION(), 33_350_000 ether);
        assertEq(publicSale.MAX_CLAIMS() * publicSale.TOKENS_PER_CLAIM(), publicSale.MAX_ALLOCATION());
        assertEq(publicSale.SALE_RESERVE(), 33_350_000 ether);
        assertEq(publicSale.SALE_RESERVE(), publicSale.MAX_ALLOCATION());
        assertEq(publicSale.REFERRAL_COMMISSION(), 0.0015 ether);
        assertEq(publicSale.PROJECT_SHARE(), 0.0135 ether);
        assertEq(publicSale.REFERRAL_COMMISSION() + publicSale.PROJECT_SHARE(), publicSale.CLAIM_PRICE());
    }

    function test_publicSaleFundedWithFullReserve() public view {
        assertTrue(publicSale.isFunded());
        assertEq(token.balanceOf(address(publicSale)), 33_350_000 ether);
    }

    function test_noPriorityWindowByDefault() public view {
        assertEq(publicSale.priorityEnd(), 0);
        assertFalse(publicSale.priorityWindowOpen());
    }

    // ---- Happy path ----

    function test_claimSucceedsAndReservesTokens() public {
        openPublicSale();
        claimPublicAs(alice, 0);
        assertTrue(publicSale.isClaimed(alice));
        assertEq(publicSale.totalClaims(), 1);
        assertEq(publicSale.totalAllocated(), 50_000 ether);
        assertEq(publicSale.reservedTokens(alice), 50_000 ether);
        assertEq(publicSale.totalRaised(), 0.015 ether);
        assertEq(address(publicSale).balance, 0.015 ether);
        // Reserved, not transferred: the buyer holds no tokens yet.
        assertEq(token.balanceOf(alice), 0);
        assertEq(publicSale.remainingClaims(), 666);
    }

    function test_claimBeforeOpenFails() public {
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(PublicSale.ClaimsNotOpen.selector);
        publicSale.claim{value: 0.015 ether}(0, address(0));
    }

    // ---- Priority window ----

    function test_priorityWindowNonHolderReverts() public {
        openPublicSaleWithWindow();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(PublicSale.NotStandardHolder.selector);
        publicSale.claim{value: 0.015 ether}(0, address(0));
    }

    function test_priorityWindowStandardHolderSucceeds() public {
        uint256 firstId = mintPaidAs(alice, 1); // token ID 334, Standard
        openPublicSaleWithWindow();
        claimPublicAs(alice, firstId);
        assertTrue(publicSale.isClaimed(alice));
        assertEq(publicSale.totalClaims(), 1);
    }

    function test_priorityWindowGenesisPassDoesNotQualify() public {
        mintFreeAs(alice); // token ID 1, Genesis Pass
        openPublicSaleWithWindow();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(PublicSale.NotStandardHolder.selector);
        publicSale.claim{value: 0.015 ether}(1, address(0));
    }

    function test_priorityWindowUnmintedTokenReverts() public {
        openPublicSaleWithWindow();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(PublicSale.NotStandardHolder.selector);
        publicSale.claim{value: 0.015 ether}(9999, address(0));
    }

    function test_priorityWindowOthersTokenReverts() public {
        uint256 firstId = mintPaidAs(alice, 1); // token ID 334, owned by alice
        openPublicSaleWithWindow();
        vm.deal(bob, 100 ether);
        vm.prank(bob);
        vm.expectRevert(PublicSale.NotStandardHolder.selector);
        publicSale.claim{value: 0.015 ether}(firstId, address(0));
    }

    function test_anyoneClaimsAfterWindow() public {
        openPublicSaleWithWindow();
        vm.warp(block.timestamp + WINDOW); // exactly at priorityEnd: window closed
        assertFalse(publicSale.priorityWindowOpen());
        claimPublicAs(alice, 0); // alice holds no NFT at all
        assertTrue(publicSale.isClaimed(alice));
    }

    function test_windowEndsExactlyAtPriorityEnd() public {
        openPublicSaleWithWindow();
        uint256 windowEnd = block.timestamp + WINDOW;
        vm.warp(windowEnd - 1); // one second before the end
        assertTrue(publicSale.priorityWindowOpen());
        vm.warp(windowEnd); // exactly at priorityEnd
        assertFalse(publicSale.priorityWindowOpen());
    }

    function test_oneClaimPerWalletAcrossWindows() public {
        uint256 firstId = mintPaidAs(alice, 1);
        openPublicSaleWithWindow();
        claimPublicAs(alice, firstId); // priority-window claim
        vm.warp(block.timestamp + WINDOW); // public window now
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(PublicSale.AlreadyClaimed.selector);
        publicSale.claim{value: 0.015 ether}(0, address(0));
    }

    /// @notice PS-01: one Standard NFT admits at most one priority-window
    ///         claim, even if it changes hands mid-window. Alice claims
    ///         with tokenId X, transfers X to Bob, and Bob's claim with
    ///         the same X reverts. Bob can still claim with a different
    ///         tokenId he owns.
    function test_priorityTokenCannotBeReusedAfterTransfer() public {
        uint256 firstId = mintPaidAs(alice, 1); // token ID 334, Standard
        uint256 secondId = mintPaidAs(bob, 1); // token ID 335, Standard
        openPublicSaleWithWindow();
        claimPublicAs(alice, firstId);
        assertTrue(publicSale.priorityUsed(firstId));
        // Alice passes the NFT to Bob mid-window.
        vm.prank(alice);
        nft.transferFrom(alice, bob, firstId);
        assertEq(nft.ownerOf(firstId), bob);
        // Bob's claim with the already-used tokenId reverts.
        vm.deal(bob, 100 ether);
        vm.prank(bob);
        vm.expectRevert(PublicSale.PriorityAlreadyUsed.selector);
        publicSale.claim{value: 0.015 ether}(firstId, address(0));
        // Bob can still claim with his own, unused tokenId.
        claimPublicAs(bob, secondId);
        assertTrue(publicSale.isClaimed(bob));
        assertEq(publicSale.totalClaims(), 2);
    }

    function test_duplicateClaimFails() public {
        openPublicSale();
        claimPublicAs(alice, 0);
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(PublicSale.AlreadyClaimed.selector);
        publicSale.claim{value: 0.015 ether}(0, address(0));
    }

    // ---- Payment ----

    function test_claimUnderpaymentFails() public {
        openPublicSale();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(PublicSale.IncorrectPayment.selector);
        publicSale.claim{value: 0.014 ether}(0, address(0));
        assertFalse(publicSale.isClaimed(alice));
    }

    function test_claimOverpaymentFails() public {
        openPublicSale();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(PublicSale.IncorrectPayment.selector);
        publicSale.claim{value: 0.016 ether}(0, address(0));
        assertFalse(publicSale.isClaimed(alice));
    }

    function test_claimWhilePausedFails() public {
        openPublicSale();
        publicSale.pause();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert();
        publicSale.claim{value: 0.015 ether}(0, address(0));
    }

    // ---- Allocation cap ----

    function test_allocationCap667Claims() public {
        // Self-validating slot check: totalClaims is storage slot 5
        // (_owner+_paused share slot 0, _status 1, treasury 2,
        // referralManager+claimsEnabled+launched share slot 3,
        // priorityEnd 4). If the layout ever changes, this assert
        // fails loudly.
        openPublicSale();
        claimPublicAs(alice, 0);
        assertEq(uint256(vm.load(address(publicSale), bytes32(uint256(5)))), 1);

        vm.store(address(publicSale), bytes32(uint256(5)), bytes32(uint256(667)));
        assertEq(publicSale.totalClaims(), 667);
        assertEq(publicSale.remainingClaims(), 0);
        vm.deal(bob, 100 ether);
        vm.prank(bob);
        vm.expectRevert(PublicSale.AllocationExceeded.selector);
        publicSale.claim{value: 0.015 ether}(0, address(0));
    }

    // ---- Launch and release ----

    function test_releaseBeforeLaunchFails() public {
        openPublicSale();
        claimPublicAs(alice, 0);
        vm.prank(alice);
        vm.expectRevert(PublicSale.NotLaunched.selector);
        publicSale.release();
        vm.prank(alice);
        vm.expectRevert(PublicSale.NotLaunched.selector);
        publicSale.releaseAll();
    }

    function test_launchRequiresFunding() public {
        PublicSale unfunded = new PublicSale(token, nft, treasury, address(referrals));
        vm.expectRevert(PublicSale.NotFunded.selector);
        unfunded.launch();
    }

    function test_launchThenRelease() public {
        openPublicSale();
        claimPublicAs(alice, 0);
        publicSale.closeClaims(); // launch requires claims closed
        publicSale.launch();
        assertTrue(publicSale.launched());
        vm.prank(alice);
        publicSale.release();
        assertEq(token.balanceOf(alice), 50_000 ether);
        assertTrue(publicSale.releasedForBuyer(alice));
        assertEq(publicSale.releasedTokens(alice), 50_000 ether);
        assertEq(publicSale.totalReleased(), 50_000 ether);
    }

    function test_releaseAllReleasesSingleClaim() public {
        openPublicSale();
        claimPublicAs(alice, 0);
        publicSale.closeClaims();
        publicSale.launch();
        vm.prank(alice);
        publicSale.releaseAll();
        assertEq(token.balanceOf(alice), 50_000 ether);
        // PS-03: a double releaseAll reverts AlreadyReleased, the
        // same error as a double release() — not NothingToRelease.
        vm.prank(alice);
        vm.expectRevert(PublicSale.AlreadyReleased.selector);
        publicSale.releaseAll();
    }

    /// @notice PS-02: setPriorityEnd rejects a non-zero past timestamp.
    ///         A past end would silently close the priority window;
    ///         the admin ends it early by setting 0 instead.
    ///         (Uses abi.encodeWithSignature so the test also compiles
    ///         against the unfixed contract, for fail-before checks.)
    function test_setPriorityEndRejectsPastTimestamp() public {
        vm.warp(block.timestamp + 100);
        vm.expectRevert(abi.encodeWithSignature("InvalidPriorityEnd()"));
        publicSale.setPriorityEnd(block.timestamp - 1);
    }

    /// @notice PS-02: setPriorityEnd accepts 0 (public from the start)
    ///         and a future timestamp.
    function test_setPriorityEndAcceptsZeroAndFuture() public {
        publicSale.setPriorityEnd(0);
        assertEq(publicSale.priorityEnd(), 0);
        publicSale.setPriorityEnd(block.timestamp + 1 days);
        assertEq(publicSale.priorityEnd(), block.timestamp + 1 days);
    }

    function test_duplicateReleaseFails() public {
        openPublicSale();
        claimPublicAs(alice, 0);
        publicSale.closeClaims();
        publicSale.launch();
        vm.prank(alice);
        publicSale.release();
        vm.prank(alice);
        vm.expectRevert(PublicSale.AlreadyReleased.selector);
        publicSale.release();
        assertEq(token.balanceOf(alice), 50_000 ether);
    }

    function test_releaseByNonClaimerFails() public {
        openPublicSale();
        claimPublicAs(alice, 0);
        publicSale.closeClaims();
        publicSale.launch();
        vm.prank(bob);
        vm.expectRevert(PublicSale.NotClaimer.selector);
        publicSale.release();
    }

    function test_launchTwiceFails() public {
        publicSale.closeClaims(); // launch requires claims closed
        publicSale.launch();
        vm.expectRevert(PublicSale.AlreadyLaunched.selector);
        publicSale.launch();
    }

    function test_launchWhileClaimsOpenFails() public {
        openPublicSale();
        vm.expectRevert(PublicSale.ClaimsStillOpen.selector);
        publicSale.launch();
    }

    function test_releaseWorksWhilePaused() public {
        // Pause stops new claims, never traps purchased tokens.
        openPublicSale();
        claimPublicAs(alice, 0);
        publicSale.closeClaims();
        publicSale.launch();
        publicSale.pause();
        vm.prank(alice);
        publicSale.release();
        assertEq(token.balanceOf(alice), 50_000 ether);
    }

    function test_setPriorityEndAfterLaunchFails() public {
        publicSale.closeClaims();
        publicSale.launch();
        vm.expectRevert(PublicSale.AlreadyLaunched.selector);
        publicSale.setPriorityEnd(block.timestamp + WINDOW);
    }

    // ---- Remainder ----

    function test_remainderRecoveryAfterLaunch() public {
        openPublicSale();
        claimPublicAs(alice, 0); // 50,000 allocated; remainder is 33,300,000
        publicSale.closeClaims();
        publicSale.launch();
        uint256 before = token.balanceOf(treasury);
        publicSale.recoverRemainder(treasury, 33_300_000 ether);
        assertEq(token.balanceOf(treasury) - before, 33_300_000 ether);
        // The allocated claim is still fully releasable afterwards.
        vm.prank(alice);
        publicSale.release();
        assertEq(token.balanceOf(alice), 50_000 ether);
    }

    function test_remainderRecoveryCapped() public {
        openPublicSale();
        claimPublicAs(alice, 0);
        publicSale.closeClaims();
        publicSale.launch();
        vm.expectRevert(PublicSale.AllocationExceeded.selector);
        publicSale.recoverRemainder(treasury, 33_300_001 ether);
    }

    function test_remainderRecoveryBeforeLaunchFails() public {
        vm.expectRevert(PublicSale.NotLaunched.selector);
        publicSale.recoverRemainder(treasury, 1 ether);
    }

    // ---- Proceeds and referral split ----

    function test_withdrawProceedsToTreasury() public {
        openPublicSale();
        claimPublicAs(alice, 0);
        claimPublicAs(bob, 0);
        uint256 before = treasury.balance;
        publicSale.withdrawProceeds();
        assertEq(treasury.balance - before, 0.03 ether);
        assertEq(address(publicSale).balance, 0);
    }

    function test_claimWithReferrerSplitsBnb() public {
        openPublicSale();
        claimPublicWithReferrerAs(alice, 0, bob);
        assertEq(referrals.withdrawable(bob), 0.0015 ether);
        assertEq(referrals.publicSaleEarned(bob), 0.0015 ether);
        assertEq(referrals.presaleEarned(bob), 0);
        assertEq(address(publicSale).balance, 0.0135 ether);
        assertEq(address(referrals).balance, 0.0015 ether);
    }

    function test_selfReferralRevertsWholeClaim() public {
        openPublicSale();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(ReferralManager.SelfReferral.selector);
        publicSale.claim{value: 0.015 ether}(0, alice);
        assertFalse(publicSale.isClaimed(alice));
        assertEq(referrals.referrerOf(alice), address(0));
    }

    function test_claimWithReferrerWhenManagerUnset() public {
        PublicSale noRef = new PublicSale(token, nft, treasury, address(0));
        token.transfer(address(noRef), 33_350_000 ether);
        noRef.openClaims();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(PublicSale.ReferralNotConfigured.selector);
        noRef.claim{value: 0.015 ether}(0, bob);
        // Without a referrer the same contract still accepts the claim.
        vm.prank(alice);
        noRef.claim{value: 0.015 ether}(0, address(0));
        assertEq(address(noRef).balance, 0.015 ether);
    }

    function test_rejectingReferrerClaimSucceedsAndCommissionStaysWithdrawable() public {
        PublicSaleRejector rejector = new PublicSaleRejector();
        openPublicSale();
        // The claim must NOT revert even though the referrer is a
        // contract that rejects BNB: the commission is credited to a
        // withdrawable balance, never pushed.
        claimPublicWithReferrerAs(alice, 0, address(rejector));
        assertTrue(publicSale.isClaimed(alice));
        assertEq(referrals.withdrawable(address(rejector)), 0.0015 ether);
        assertEq(referrals.publicSaleWithdrawable(address(rejector)), 0.0015 ether);
        vm.expectRevert(ReferralManager.WithdrawFailed.selector);
        rejector.withdrawFrom(referrals);
        // The commission is NOT lost: it stays withdrawable.
        assertEq(referrals.withdrawable(address(rejector)), 0.0015 ether);
        assertEq(address(referrals).balance, 0.0015 ether);
    }

    // ---- Owner guards ----

    function test_onlyOwnerFunctions() public {
        vm.prank(alice);
        vm.expectRevert();
        publicSale.openClaims();
        vm.prank(alice);
        vm.expectRevert();
        publicSale.launch();
        vm.prank(alice);
        vm.expectRevert();
        publicSale.setTreasury(alice);
        vm.prank(alice);
        vm.expectRevert();
        publicSale.setReferralManager(address(0));
        vm.prank(alice);
        vm.expectRevert();
        publicSale.setPriorityEnd(block.timestamp + WINDOW);
        vm.prank(alice);
        vm.expectRevert();
        publicSale.pause();
        vm.prank(alice);
        vm.expectRevert();
        publicSale.withdrawProceeds();
    }
}
