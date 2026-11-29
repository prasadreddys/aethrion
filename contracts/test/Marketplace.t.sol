// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AethrionTestBase} from "./AethrionTestBase.sol";
import {Marketplace} from "../src/Marketplace.sol";

/// @notice Contract F acceptance tests (spec section 9, marketplace tests).
contract MarketplaceTest is AethrionTestBase {
    uint256 internal tokenId;

    function setUp() public {
        deployStack();
        enableMinting();
        tokenId = mintFreeAs(alice);
        // Activate the marketplace: mint + presale both confirmed closed.
        marketplace.setMintClosed();
        marketplace.setPresaleClosed();
        marketplace.activate();
    }

    function test_activationGateRequiresBothClosures() public {
        Marketplace fresh = new Marketplace(nft, feeRecipient);
        vm.expectRevert(Marketplace.ActivationGateOpen.selector);
        fresh.activate();
        fresh.setMintClosed();
        vm.expectRevert(Marketplace.ActivationGateOpen.selector);
        fresh.activate();
        fresh.setPresaleClosed();
        fresh.activate();
        assertTrue(fresh.activated());
    }

    function test_listRequiresOwnership() public {
        vm.prank(bob);
        vm.expectRevert(Marketplace.NotTokenOwner.selector);
        marketplace.list(tokenId, 1 ether);
    }

    function test_listRequiresApproval() public {
        vm.prank(alice);
        vm.expectRevert(Marketplace.NotApproved.selector);
        marketplace.list(tokenId, 1 ether);
    }

    function test_buyPaysCorrectSplit() public {
        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);

        uint256 sellerBefore = alice.balance;
        uint256 royaltyBefore = royaltyReceiver.balance;
        uint256 feesBefore = feeRecipient.balance;

        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.buy{value: 1 ether}(tokenId);

        assertEq(nft.ownerOf(tokenId), bob);
        // Price 1 BNB: fee 2.5% = 0.025, royalty 5% = 0.05, seller 0.925.
        assertEq(alice.balance - sellerBefore, 0.925 ether);
        assertEq(royaltyReceiver.balance - royaltyBefore, 0.05 ether);
        assertEq(feeRecipient.balance - feesBefore, 0.025 ether);
    }

    function test_doublePurchaseFails() public {
        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.buy{value: 1 ether}(tokenId);

        vm.deal(alice, 10 ether);
        vm.prank(alice);
        vm.expectRevert(Marketplace.NotListed.selector);
        marketplace.buy{value: 1 ether}(tokenId);
    }

    function test_wrongPaymentFails() public {
        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        vm.expectRevert(Marketplace.IncorrectPayment.selector);
        marketplace.buy{value: 0.9 ether}(tokenId);
    }

    function test_unauthorisedCancelFails() public {
        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);
        vm.prank(bob);
        vm.expectRevert(Marketplace.NotSeller.selector);
        marketplace.cancel(tokenId);
        vm.prank(alice);
        marketplace.cancel(tokenId);
        (address seller,, bool active) = marketplace.listings(tokenId);
        assertEq(seller, address(0));
        assertFalse(active);
    }

    function test_cancelRequiresActivationAndUnpaused() public {
        Marketplace fresh = new Marketplace(nft, feeRecipient);
        vm.prank(alice);
        nft.approve(address(fresh), tokenId);
        vm.prank(alice);
        vm.expectRevert(Marketplace.NotActivated.selector);
        fresh.cancel(tokenId);
        fresh.setMintClosed();
        fresh.setPresaleClosed();
        fresh.activate();
        vm.prank(alice);
        nft.approve(address(fresh), tokenId);
        vm.prank(alice);
        fresh.list(tokenId, 1 ether);
        fresh.pause();
        vm.prank(alice);
        vm.expectRevert();
        fresh.cancel(tokenId);
        fresh.unpause();
        vm.prank(alice);
        fresh.cancel(tokenId);
        (, , bool active) = fresh.listings(tokenId);
        assertFalse(active);
    }

    function test_priceUpdateOnlyBySeller() public {
        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);
        vm.prank(bob);
        vm.expectRevert(Marketplace.NotSeller.selector);
        marketplace.updatePrice(tokenId, 2 ether);
        vm.prank(alice);
        marketplace.updatePrice(tokenId, 2 ether);
        (, uint256 price, bool active) = marketplace.listings(tokenId);
        assertEq(price, 2 ether);
        assertTrue(active);
    }

    function test_listBeforeActivationFails() public {
        Marketplace fresh = new Marketplace(nft, feeRecipient);
        vm.prank(alice);
        nft.approve(address(fresh), tokenId);
        vm.prank(alice);
        vm.expectRevert(Marketplace.NotActivated.selector);
        fresh.list(tokenId, 1 ether);
    }

    // ---- Offers (BNB escrow) ----

    function _listToken() internal {
        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);
    }

    function test_marketplaceFeeIsTwoPointFivePercent() public view {
        assertEq(marketplace.feeBps(), 250);
    }

    function test_makeOfferEscrowsFunds() public {
        _listToken();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.makeOffer{value: 0.5 ether}(tokenId, 1 days);
        (address offerer, uint256 amount, uint256 expiresAt, bool active) =
            marketplace.offers(tokenId, bob);
        assertEq(offerer, bob);
        assertEq(amount, 0.5 ether);
        assertEq(expiresAt, block.timestamp + 1 days);
        assertTrue(active);
        assertEq(address(marketplace).balance, 0.5 ether);
    }

    function test_makeOfferRequiresListing() public {
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        vm.expectRevert(Marketplace.NotListed.selector);
        marketplace.makeOffer{value: 0.5 ether}(tokenId, 1 days);
    }

    function test_makeOfferRequiresValueAndDuration() public {
        _listToken();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        vm.expectRevert(Marketplace.InvalidOfferAmount.selector);
        marketplace.makeOffer{value: 0}(tokenId, 1 days);
        vm.prank(bob);
        vm.expectRevert(Marketplace.InvalidOfferAmount.selector);
        marketplace.makeOffer{value: 0.5 ether}(tokenId, 0);
    }

    function test_makeOfferRequiresActivation() public {
        Marketplace fresh = new Marketplace(nft, feeRecipient);
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        vm.expectRevert(Marketplace.NotActivated.selector);
        fresh.makeOffer{value: 0.5 ether}(tokenId, 1 days);
    }

    function test_makeSecondOfferWithoutCancelFails() public {
        _listToken();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.makeOffer{value: 0.5 ether}(tokenId, 1 days);
        vm.prank(bob);
        vm.expectRevert(Marketplace.AlreadyOffered.selector);
        marketplace.makeOffer{value: 0.6 ether}(tokenId, 1 days);
    }

    function test_acceptOfferPaysSplitAndTransfersNFT() public {
        _listToken();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.makeOffer{value: 1 ether}(tokenId, 1 days);

        uint256 sellerBefore = alice.balance;
        uint256 royaltyBefore = royaltyReceiver.balance;
        uint256 feesBefore = feeRecipient.balance;

        vm.prank(alice);
        marketplace.acceptOffer(tokenId, bob);

        assertEq(nft.ownerOf(tokenId), bob);
        // Offer 1 BNB: fee 2.5% = 0.025, royalty 5% = 0.05, seller 0.925.
        assertEq(alice.balance - sellerBefore, 0.925 ether);
        assertEq(royaltyReceiver.balance - royaltyBefore, 0.05 ether);
        assertEq(feeRecipient.balance - feesBefore, 0.025 ether);
        assertEq(address(marketplace).balance, 0);
        // Listing and offer are both cleared.
        (, , bool listingActive) = marketplace.listings(tokenId);
        assertFalse(listingActive);
        (, , , bool offerActive) = marketplace.offers(tokenId, bob);
        assertFalse(offerActive);
    }

    function test_onlySellerCanAcceptOffer() public {
        _listToken();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.makeOffer{value: 1 ether}(tokenId, 1 days);
        vm.prank(bob);
        vm.expectRevert(Marketplace.NotSeller.selector);
        marketplace.acceptOffer(tokenId, bob);
    }

    function test_expiredOfferCannotBeAccepted() public {
        _listToken();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.makeOffer{value: 1 ether}(tokenId, 1 days);
        vm.warp(block.timestamp + 1 days + 1);
        vm.prank(alice);
        vm.expectRevert(Marketplace.OfferExpired.selector);
        marketplace.acceptOffer(tokenId, bob);
        // The expired offer is still refundable by its offerer.
        uint256 bobBefore = bob.balance;
        vm.prank(bob);
        marketplace.cancelOffer(tokenId);
        assertEq(bob.balance - bobBefore, 1 ether);
    }

    function test_cancelOfferRefundsAndBlocksAccept() public {
        _listToken();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.makeOffer{value: 0.5 ether}(tokenId, 1 days);
        uint256 bobBefore = bob.balance;
        vm.prank(bob);
        marketplace.cancelOffer(tokenId);
        assertEq(bob.balance - bobBefore, 0.5 ether);
        assertEq(address(marketplace).balance, 0);
        // A cancelled offer cannot be accepted.
        vm.prank(alice);
        vm.expectRevert(Marketplace.NoOffer.selector);
        marketplace.acceptOffer(tokenId, bob);
    }

    function test_onlyOffererCanCancelOffer() public {
        _listToken();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.makeOffer{value: 0.5 ether}(tokenId, 1 days);
        vm.prank(alice);
        vm.expectRevert(Marketplace.NoOffer.selector);
        marketplace.cancelOffer(tokenId);
    }
}
