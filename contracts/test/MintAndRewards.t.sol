// SPDX-License-Identifier: MIT
// Tests the RETIRED v1 system (AethrionNFT / MintController /
// RewardDistributor), not the Genesis collection. Its 7,777 / 222 / 7,555
// figures are correct for those contracts, not live spec.
pragma solidity ^0.8.24;

import {AethrionTestBase} from "./AethrionTestBase.sol";
import {MintController} from "../src/MintController.sol";
import {RewardDistributor} from "../src/RewardDistributor.sol";

/// @notice Contracts B, C and D acceptance tests (spec section 9:
///         NFT tests and reward tests).
contract MintAndRewardsTest is AethrionTestBase {
    function setUp() public {
        deployStack();
    }

    // ---- Funding gate ----

    function test_enableMintingRevertsWhenReserveUnfunded() public {
        // Fresh unfunded stack.
        RewardDistributor emptyDistributor = new RewardDistributor(token);
        MintController emptyController =
            new MintController(nft, emptyDistributor, token, treasury);
        vm.expectRevert("MintController: reward reserve not funded");
        emptyController.enableMinting();
    }

    function test_distributorHoldsFullReserveBeforeMinting() public view {
        assertTrue(distributor.isFunded());
        assertEq(token.balanceOf(address(distributor)), 200_000_000 ether);
    }

    // ---- Free mint ----

    function test_freeAndPaidRewardsAreEqual() public view {
        // Option 1: every identity earns the same reward, free or paid.
        assertEq(controller.FREE_REWARD(), 25_000 ether);
        assertEq(controller.PAID_REWARD(), 25_000 ether);
    }

    function test_firstFreeMintSucceedsAndPaysReward() public {
        enableMinting();
        uint256 tokenId = mintFreeAs(alice);
        assertEq(tokenId, 1);
        assertEq(nft.ownerOf(1), alice);
        assertEq(nft.totalMinted(), 1);
        assertEq(token.balanceOf(alice), 25_000 ether);
        assertEq(distributor.totalDistributed(), 25_000 ether);
        assertEq(controller.freeMinted(), 1);
    }

    function test_secondFreeMintFromSameWalletFails() public {
        enableMinting();
        mintFreeAs(alice);
        vm.prank(alice);
        vm.expectRevert(MintController.FreeAlreadyClaimed.selector);
        controller.freeMint();
    }

    function test_freeMintBeforeEnablingFails() public {
        vm.prank(alice);
        vm.expectRevert(MintController.MintingNotEnabled.selector);
        controller.freeMint();
    }

    function test_freeMintWhilePausedFails() public {
        enableMinting();
        controller.pause();
        vm.prank(alice);
        vm.expectRevert();
        controller.freeMint();
    }

    // ---- Paid mint ----

    function test_paidMintExactPaymentAndReward() public {
        enableMinting();
        uint256 first = mintPaidAs(alice, 3);
        assertEq(first, 1);
        assertEq(nft.ownerOf(3), alice);
        assertEq(token.balanceOf(alice), 75_000 ether); // 3 x 25,000
        assertEq(controller.paidMinted(), 3);
        assertEq(address(controller).balance, 0.006 ether);
    }

    function test_paidMintWrongPaymentFails() public {
        enableMinting();
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        vm.expectRevert(MintController.IncorrectPayment.selector);
        controller.paidMint{value: 0.001 ether}(1);
        vm.prank(alice);
        vm.expectRevert(MintController.IncorrectPayment.selector);
        controller.paidMint{value: 0.003 ether}(1);
        assertEq(nft.totalMinted(), 0);
        assertEq(token.balanceOf(alice), 0);
    }

    function test_paidMintLimitIsTwentyFivePerWallet() public {
        enableMinting();
        mintPaidAs(alice, 25);
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        vm.expectRevert(MintController.PaidLimitExceeded.selector);
        controller.paidMint{value: 0.002 ether}(1);
    }

    function test_freeAndPaidCountersStayIndependent() public {
        enableMinting();
        mintFreeAs(alice);
        mintPaidAs(alice, 25);
        assertEq(controller.freeClaimed(alice), 1);
        assertEq(controller.paidClaimed(alice), 25);
        assertEq(nft.balanceOf(alice), 26);
        assertEq(token.balanceOf(alice), 25_000 ether + 625_000 ether);
    }

    // ---- Atomicity: failed reward reverts the mint ----

    function test_failedRewardRevertsMint() public {
        enableMinting();
        // Drain the distributor's token balance directly (test-only
        // balance manipulation via deal): the next mint must revert
        // entirely: no NFT minted, no partial reward. recoverReserve
        // can no longer drain a live reserve — it requires mint closed.
        deal(address(token), address(distributor), 0);
        vm.prank(alice);
        vm.expectRevert(RewardDistributor.InsufficientReserve.selector);
        controller.freeMint();
        assertEq(nft.totalMinted(), 0);
        assertEq(token.balanceOf(alice), 0);
    }

    function test_distributeBeyondReserveReverts() public {
        enableMinting();
        vm.prank(address(controller));
        vm.expectRevert(RewardDistributor.ReserveExceeded.selector);
        distributor.distribute(alice, 200_000_001 ether);
    }

    function test_onlyMintControllerCanDistribute() public {
        vm.expectRevert(RewardDistributor.NotMintController.selector);
        distributor.distribute(alice, 1 ether);
    }

    function test_onlyMintControllerCanMintNFT() public {
        vm.expectRevert();
        nft.mint(alice, 1);
    }

    // ---- Supply caps: full 7,777 run ----

    function test_fullSupplyStopsAt7777() public {
        enableMinting();
        // 222 free mints, one per wallet.
        for (uint256 i = 0; i < 222; i++) {
            mintFreeAs(makeAddr(string(abi.encodePacked("free", i))));
        }
        assertEq(controller.freeMinted(), 222);
        // 302 wallets x 25 paid = 7,550, plus one wallet x 5 = 7,555.
        for (uint256 i = 0; i < 302; i++) {
            mintPaidAs(makeAddr(string(abi.encodePacked("paid", i))), 25);
        }
        mintPaidAs(makeAddr("lastPaid"), 5);
        assertEq(controller.paidMinted(), 7555);
        assertEq(nft.totalMinted(), 7777);

        // Total rewards: 222 x 25,000 + 7,555 x 25,000 = 194,425,000.
        assertEq(distributor.totalDistributed(), 194_425_000 ether);
        assertEq(token.balanceOf(address(distributor)), 5_575_000 ether);

        // Any further mint reverts: free supply and paid supply exhausted.
        vm.prank(makeAddr("tooLate"));
        vm.expectRevert(MintController.FreeSupplyExhausted.selector);
        controller.freeMint();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        vm.expectRevert(MintController.PaidSupplyExhausted.selector);
        controller.paidMint{value: 0.002 ether}(1);
    }

    // ---- Reserve recovery: capped, and only after mint close ----

    function test_recoverReserveBeforeCloseReverts() public {
        enableMinting();
        mintFreeAs(alice);
        // Minting is live: recovery reverts even for 1 wei.
        vm.expectRevert(RewardDistributor.MintNotClosed.selector);
        distributor.recoverReserve(address(this), 1);
    }

    function test_recoverReserveBeforeMintingEnabledReverts() public {
        // Minting never started: mintClosed is false, recovery reverts.
        vm.expectRevert(RewardDistributor.MintNotClosed.selector);
        distributor.recoverReserve(address(this), 1);
    }

    function test_recoverReserveCappedAtRemainder() public {
        enableMinting();
        mintFreeAs(alice); // 25,000 distributed; remainder 199,975,000.
        controller.closeMinting();
        // One token more than the remainder reverts.
        vm.expectRevert(RewardDistributor.RecoveryExceedsRemainder.selector);
        distributor.recoverReserve(address(this), 199_975_001 ether);
        // Exactly the remainder succeeds and empties the distributor.
        distributor.recoverReserve(address(this), 199_975_000 ether);
        assertEq(token.balanceOf(address(distributor)), 0);
        assertEq(distributor.totalDistributed(), 25_000 ether);
        // Nothing left to recover afterwards: the held balance is 0.
        vm.expectRevert(RewardDistributor.InsufficientReserve.selector);
        distributor.recoverReserve(address(this), 1);
    }

    function test_fullSupplyLeaves5575000Recoverable() public {
        enableMinting();
        // 222 free mints, one per wallet.
        for (uint256 i = 0; i < 222; i++) {
            mintFreeAs(makeAddr(string(abi.encodePacked("free", i))));
        }
        // 302 wallets x 25 paid = 7,550, plus one wallet x 5 = 7,555.
        for (uint256 i = 0; i < 302; i++) {
            mintPaidAs(makeAddr(string(abi.encodePacked("paid", i))), 25);
        }
        mintPaidAs(makeAddr("lastPaid"), 5);
        assertEq(nft.totalMinted(), 7777);
        assertEq(distributor.totalDistributed(), 194_425_000 ether);

        // Before close, recovery is still forbidden.
        vm.expectRevert(RewardDistributor.MintNotClosed.selector);
        distributor.recoverReserve(address(this), 5_575_000 ether);

        controller.closeMinting();
        // Exactly the 5,575,000 remainder is recoverable — no more.
        vm.expectRevert(RewardDistributor.RecoveryExceedsRemainder.selector);
        distributor.recoverReserve(address(this), 5_575_001 ether);
        distributor.recoverReserve(address(this), 5_575_000 ether);
        assertEq(token.balanceOf(address(distributor)), 0);
    }

    function test_closeMintingIsTerminal() public {
        enableMinting();
        controller.closeMinting();
        assertTrue(controller.mintClosed());
        assertFalse(controller.mintingEnabled());
        // Minting cannot be re-enabled after close.
        vm.expectRevert("MintController: minting closed");
        controller.enableMinting();
        // And no mint can happen after close.
        vm.prank(alice);
        vm.expectRevert(MintController.MintingNotEnabled.selector);
        controller.freeMint();
    }

    // ---- NFT metadata / royalty ----

    function test_tokenURIUsesBaseURI() public {
        enableMinting();
        nft.setBaseURI("ipfs://AETHRION/");
        mintFreeAs(alice);
        assertEq(nft.tokenURI(1), "ipfs://AETHRION/1.json");
    }

    function test_defaultRoyaltyIsFivePercent() public view {
        (address receiver, uint256 amount) = nft.royaltyInfo(1, 1 ether);
        assertEq(receiver, royaltyReceiver);
        assertEq(amount, 0.05 ether);
    }
}
