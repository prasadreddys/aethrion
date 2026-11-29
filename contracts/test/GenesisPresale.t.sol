// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {GenesisTestBase} from "./GenesisTestBase.sol";
import {GenesisPresale} from "../src/GenesisPresale.sol";
import {AethrionGenesisNFT} from "../src/AethrionGenesisNFT.sol";

/// @notice GenesisPresale acceptance tests (spec §4, §5 and §10 presale tests).
contract GenesisPresaleTest is GenesisTestBase {
    function setUp() public {
        deployGenesisStack();
    }

    // ---- Constants and funding ----

    function test_constants() public view {
        assertEq(presale.CLAIM_PRICE(), 0.01 ether);
        assertEq(presale.TOKENS_PER_CLAIM(), 50_000 ether);
        assertEq(presale.MAX_CLAIMS(), 333);
        assertEq(presale.MAX_ALLOCATION(), 16_650_000 ether);
        assertEq(presale.MAX_CLAIMS() * presale.TOKENS_PER_CLAIM(), presale.MAX_ALLOCATION());
        assertEq(presale.PRESALE_RESERVE(), 50_000_000 ether);
        assertEq(presale.UNALLOCATED_RESERVE(), 33_350_000 ether);
        assertEq(presale.PRESALE_RESERVE() - presale.MAX_ALLOCATION(), presale.UNALLOCATED_RESERVE());
        assertEq(presale.REFERRAL_COMMISSION(), 0.001 ether);
        assertEq(presale.PROJECT_SHARE(), 0.009 ether);
        assertEq(presale.REFERRAL_COMMISSION() + presale.PROJECT_SHARE(), presale.CLAIM_PRICE());
    }

    function test_presaleFundedWithFullReserve() public view {
        assertTrue(presale.isFunded());
        assertEq(token.balanceOf(address(presale)), 50_000_000 ether);
        assertEq(presale.unallocatedReserve(), 50_000_000 ether);
    }

    // ---- Happy path ----

    function test_claimSucceedsAndReservesTokens() public {
        uint256 tokenId = mintFreeAs(alice);
        claimAs(alice, tokenId);
        assertTrue(presale.isClaimed(tokenId));
        assertEq(presale.claimedBy(tokenId), alice);
        assertEq(presale.totalClaims(), 1);
        assertEq(presale.totalAllocated(), 50_000 ether);
        assertEq(presale.reservedTokens(alice), 50_000 ether);
        assertEq(presale.totalRaised(), 0.01 ether);
        assertEq(address(presale).balance, 0.01 ether);
        // Reserved, not transferred: the buyer holds no tokens yet.
        assertEq(token.balanceOf(alice), 0);
        assertEq(presale.remainingClaims(), 332);
    }

    function test_claimBeforeOpenFails() public {
        mintFreeAs(alice);
        presale.closeClaims();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.ClaimsNotOpen.selector);
        presale.claim{value: 0.01 ether}(1, address(0));
    }

    // ---- Eligibility ----

    function test_claimStandardNFTFails() public {
        mintPaidAs(alice, 1); // token ID 334, standard
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.NotGenesis.selector);
        presale.claim{value: 0.01 ether}(334, address(0));
    }

    function test_claimNotOwnedFails() public {
        mintFreeAs(alice);
        vm.deal(bob, 100 ether);
        vm.prank(bob);
        vm.expectRevert(GenesisPresale.NotNFTOwner.selector);
        presale.claim{value: 0.01 ether}(1, address(0));
    }

    function test_claimNonexistentTokenFails() public {
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.NotGenesis.selector);
        presale.claim{value: 0.01 ether}(9999, address(0));
    }

    function test_transferBeforeClaimEligibilityFollowsNFT() public {
        mintFreeAs(alice);
        vm.prank(alice);
        nft.transferFrom(alice, bob, 1);
        // The new owner can claim; the old owner cannot.
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.NotNFTOwner.selector);
        presale.claim{value: 0.01 ether}(1, address(0));
        claimAs(bob, 1);
        assertEq(presale.claimedBy(1), bob);
    }

    function test_transferAfterClaimDoesNotRestoreEligibility() public {
        mintFreeAs(alice);
        claimAs(alice, 1);
        vm.prank(alice);
        nft.transferFrom(alice, bob, 1);
        vm.deal(bob, 100 ether);
        vm.prank(bob);
        vm.expectRevert(GenesisPresale.AlreadyClaimed.selector);
        presale.claim{value: 0.01 ether}(1, address(0));
    }

    function test_duplicateClaimFails() public {
        mintFreeAs(alice);
        claimAs(alice, 1);
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.AlreadyClaimed.selector);
        presale.claim{value: 0.01 ether}(1, address(0));
    }

    function test_fiveNFTsFiveClaims() public {
        mintGenesisAsMinter(alice, 5);
        for (uint256 i = 1; i <= 5; i++) {
            claimAs(alice, i);
        }
        assertEq(presale.totalClaims(), 5);
        assertEq(presale.reservedTokens(alice), 250_000 ether);
        presale.closeClaims(); // launch requires claims closed (LOW-3 fix)
        presale.launch();
        vm.prank(alice);
        presale.releaseAll();
        assertEq(token.balanceOf(alice), 250_000 ether);
        assertEq(presale.totalReleased(), 250_000 ether);
    }

    // ---- Payment ----

    function test_claimUnderpaymentFails() public {
        mintFreeAs(alice);
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.IncorrectPayment.selector);
        presale.claim{value: 0.009 ether}(1, address(0));
        assertFalse(presale.isClaimed(1));
    }

    function test_claimOverpaymentFails() public {
        mintFreeAs(alice);
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.IncorrectPayment.selector);
        presale.claim{value: 0.011 ether}(1, address(0));
        assertFalse(presale.isClaimed(1));
    }

    function test_claimWhilePausedFails() public {
        mintFreeAs(alice);
        presale.pause();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert();
        presale.claim{value: 0.01 ether}(1, address(0));
    }

    // ---- Allocation cap ----

    function test_allocationCap333Claims() public {
        // Self-validating slot check: totalClaims is storage slot 4
        // (_owner+_paused share slot 0, _status 1, treasury 2,
        // referralManager+claimsEnabled+launched share slot 3). If the
        // layout ever changes, this assert fails loudly.
        mintFreeAs(alice);
        claimAs(alice, 1);
        assertEq(uint256(vm.load(address(presale), bytes32(uint256(4)))), 1);

        vm.store(address(presale), bytes32(uint256(4)), bytes32(uint256(333)));
        assertEq(presale.totalClaims(), 333);
        assertEq(presale.remainingClaims(), 0);
        mintFreeAs(bob); // token ID 2, unclaimed
        vm.deal(bob, 100 ether);
        vm.prank(bob);
        vm.expectRevert(GenesisPresale.AllocationExceeded.selector);
        presale.claim{value: 0.01 ether}(2, address(0));
    }

    // ---- Launch and release ----

    function test_releaseBeforeLaunchFails() public {
        mintFreeAs(alice);
        claimAs(alice, 1);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.NotLaunched.selector);
        presale.release(1);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.NotLaunched.selector);
        presale.releaseAll();
    }

    function test_launchRequiresFunding() public {
        GenesisPresale unfunded = new GenesisPresale(token, nft, treasury, address(referrals));
        vm.expectRevert(GenesisPresale.NotFunded.selector);
        unfunded.launch();
    }

    function test_launchThenRelease() public {
        mintFreeAs(alice);
        claimAs(alice, 1);
        presale.closeClaims(); // launch requires claims closed (LOW-3 fix)
        presale.launch();
        assertTrue(presale.launched());
        vm.prank(alice);
        presale.release(1);
        assertEq(token.balanceOf(alice), 50_000 ether);
        assertTrue(presale.releasedForToken(1));
        assertEq(presale.releasedTokens(alice), 50_000 ether);
        assertEq(presale.totalReleased(), 50_000 ether);
    }

    function test_duplicateReleaseFails() public {
        mintFreeAs(alice);
        claimAs(alice, 1);
        presale.closeClaims(); // launch requires claims closed (LOW-3 fix)
        presale.launch();
        vm.prank(alice);
        presale.release(1);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.AlreadyReleased.selector);
        presale.release(1);
        assertEq(token.balanceOf(alice), 50_000 ether);
    }

    function test_releaseByNonClaimerFails() public {
        mintFreeAs(alice);
        claimAs(alice, 1);
        presale.closeClaims(); // launch requires claims closed (LOW-3 fix)
        presale.launch();
        vm.prank(bob);
        vm.expectRevert(GenesisPresale.NotClaimer.selector);
        presale.release(1);
    }

    function test_releaseRightStaysWithClaimerAfterTransfer() public {
        mintFreeAs(alice);
        claimAs(alice, 1);
        vm.prank(alice);
        nft.transferFrom(alice, bob, 1);
        presale.closeClaims(); // launch requires claims closed (LOW-3 fix)
        presale.launch();
        // The new NFT owner cannot release; the claimer still can.
        vm.prank(bob);
        vm.expectRevert(GenesisPresale.NotClaimer.selector);
        presale.release(1);
        vm.prank(alice);
        presale.release(1);
        assertEq(token.balanceOf(alice), 50_000 ether);
        assertEq(token.balanceOf(bob), 0);
    }

    function test_releaseAllTwiceSecondFails() public {
        mintGenesisAsMinter(alice, 3);
        for (uint256 i = 1; i <= 3; i++) claimAs(alice, i);
        presale.closeClaims(); // launch requires claims closed (LOW-3 fix)
        presale.launch();
        vm.prank(alice);
        presale.releaseAll();
        assertEq(token.balanceOf(alice), 150_000 ether);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.NothingToRelease.selector);
        presale.releaseAll();
    }

    function test_launchTwiceFails() public {
        presale.closeClaims(); // launch requires claims closed (LOW-3 fix)
        presale.launch();
        vm.expectRevert(GenesisPresale.AlreadyLaunched.selector);
        presale.launch();
    }

    function test_releaseWorksWhilePaused() public {
        // Pause stops new claims, never traps purchased tokens.
        mintFreeAs(alice);
        claimAs(alice, 1);
        presale.closeClaims(); // launch requires claims closed (LOW-3 fix)
        presale.launch();
        presale.pause();
        vm.prank(alice);
        presale.release(1);
        assertEq(token.balanceOf(alice), 50_000 ether);
    }

    // ---- Remainder ----

    function test_remainderRecoveryAfterLaunch() public {
        mintFreeAs(alice);
        claimAs(alice, 1); // 50,000 allocated; remainder is 49,950,000
        presale.closeClaims(); // launch requires claims closed (LOW-3 fix)
        presale.launch();
        uint256 before = token.balanceOf(treasury);
        presale.recoverRemainder(treasury, 49_950_000 ether);
        assertEq(token.balanceOf(treasury) - before, 49_950_000 ether);
        // The allocated claim is still fully releasable afterwards.
        vm.prank(alice);
        presale.release(1);
        assertEq(token.balanceOf(alice), 50_000 ether);
    }

    function test_remainderRecoveryCapped() public {
        mintFreeAs(alice);
        claimAs(alice, 1);
        presale.closeClaims(); // launch requires claims closed (LOW-3 fix)
        presale.launch();
        vm.expectRevert(GenesisPresale.AllocationExceeded.selector);
        presale.recoverRemainder(treasury, 49_950_001 ether);
    }

    function test_remainderRecoveryBeforeLaunchFails() public {
        vm.expectRevert(GenesisPresale.NotLaunched.selector);
        presale.recoverRemainder(treasury, 1 ether);
    }

    // ---- Proceeds and referral split ----

    function test_withdrawProceedsToTreasury() public {
        mintFreeAs(alice);
        claimAs(alice, 1);
        mintFreeAs(bob);
        claimAs(bob, 2);
        uint256 before = treasury.balance;
        presale.withdrawProceeds();
        assertEq(treasury.balance - before, 0.02 ether);
        assertEq(address(presale).balance, 0);
    }

    function test_claimWithReferrerSplitsBnb() public {
        mintFreeAs(alice);
        claimWithReferrerAs(alice, 1, bob);
        assertEq(referrals.withdrawable(bob), 0.001 ether);
        assertEq(address(presale).balance, 0.009 ether);
        assertEq(address(referrals).balance, 0.001 ether);
    }

    function test_claimWithReferrerWhenManagerUnset() public {
        GenesisPresale noRef = new GenesisPresale(token, nft, treasury, address(0));
        token.transfer(address(noRef), 50_000_000 ether);
        noRef.openClaims();
        mintFreeAs(alice);
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        vm.expectRevert(GenesisPresale.ReferralNotConfigured.selector);
        noRef.claim{value: 0.01 ether}(1, bob);
        // Without a referrer the same contract still accepts the claim.
        vm.prank(alice);
        noRef.claim{value: 0.01 ether}(1, address(0));
        assertEq(address(noRef).balance, 0.01 ether);
    }

    // ---- Owner guards ----

    function test_onlyOwnerFunctions() public {
        vm.prank(alice);
        vm.expectRevert();
        presale.openClaims();
        vm.prank(alice);
        vm.expectRevert();
        presale.launch();
        vm.prank(alice);
        vm.expectRevert();
        presale.setTreasury(alice);
        vm.prank(alice);
        vm.expectRevert();
        presale.setReferralManager(address(0));
        vm.prank(alice);
        vm.expectRevert();
        presale.pause();
        vm.prank(alice);
        vm.expectRevert();
        presale.withdrawProceeds();
    }
}
