// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AethrionTestBase} from "./AethrionTestBase.sol";
import {Marketplace} from "../src/Marketplace.sol";
import {IERC721Receiver} from "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {IERC2981} from "@openzeppelin/contracts/interfaces/IERC2981.sol";
import {IERC165} from "@openzeppelin/contracts/utils/introspection/IERC165.sol";

/// @notice A contract that rejects all ETH (no receive/fallback).
///         Used to prove a sale completes even when a payee cannot
///         receive BNB (F6).
contract Rejector {}

/// @notice A contract that force-sends its BNB via selfdestruct.
///         Used to prove rescueStuckBNB recovers stranded funds
///         (MKT-05). Plain transfers to the Marketplace revert (no
///         receive), but selfdestruct bypasses that.
contract ForceSender {
    function forceSend(address payable to) external {
        selfdestruct(to);
    }
}

/// @notice An ERC721 receiver that rejects all ETH. Used to prove a
///         sale completes even when the seller cannot receive BNB (F6).
contract RejectingSeller is IERC721Receiver {
    function onERC721Received(address, address, uint256, bytes calldata)
        external
        pure
        returns (bytes4)
    {
        return IERC721Receiver.onERC721Received.selector;
    }
}

/// @notice A minimal ERC721 reporting a configurable royalty (no cap).
///         Used to prove buy reverts cleanly when fee + royalty
///         exceeds the price (MKT-04). The paired Genesis NFT caps
///         royalty at 10%, but the Marketplace takes a generic
///         IERC721 and must not trust royaltyInfo blindly.
contract HighRoyaltyNFT is ERC721, IERC2981 {
    uint96 public royaltyBps;

    constructor(uint96 _royaltyBps) ERC721("HighRoyalty", "HR") {
        royaltyBps = _royaltyBps;
    }

    function mint(address to, uint256 tokenId) external {
        _mint(to, tokenId);
    }

    function royaltyInfo(uint256, uint256 salePrice)
        external
        view
        returns (address, uint256)
    {
        return (address(this), (salePrice * royaltyBps) / 10000);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, IERC165)
        returns (bool)
    {
        return interfaceId == type(IERC2981).interfaceId
            || super.supportsInterface(interfaceId);
    }
}

/// @notice Contract F acceptance tests (spec section 9, marketplace tests).
contract MarketplaceTest is AethrionTestBase {
    uint256 internal tokenId;

    // The test contract is the Marketplace owner (deployer), so it
    // must be able to receive ETH for rescueStuckBNB tests.
    receive() external payable {}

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

        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.buy{value: 1 ether}(tokenId);

        assertEq(nft.ownerOf(tokenId), bob);
        // Price 1 BNB: fee 2.5% = 0.025, royalty 5% = 0.05, seller 0.925.
        // Pull pattern (F6): proceeds are credited, not pushed. Balances
        // do not change until each payee withdraws.
        assertEq(marketplace.pendingWithdrawals(alice), 0.925 ether);
        assertEq(marketplace.pendingWithdrawals(royaltyReceiver), 0.05 ether);
        assertEq(marketplace.pendingWithdrawals(feeRecipient), 0.025 ether);
        assertEq(address(marketplace).balance, 1 ether);

        uint256 sellerBefore = alice.balance;
        uint256 royaltyBefore = royaltyReceiver.balance;
        uint256 feesBefore = feeRecipient.balance;
        vm.prank(alice);
        marketplace.withdraw();
        vm.prank(royaltyReceiver);
        marketplace.withdraw();
        vm.prank(feeRecipient);
        marketplace.withdraw();
        assertEq(alice.balance - sellerBefore, 0.925 ether);
        assertEq(royaltyReceiver.balance - royaltyBefore, 0.05 ether);
        assertEq(feeRecipient.balance - feesBefore, 0.025 ether);
        assertEq(address(marketplace).balance, 0);
    }

    function test_withdrawRevertsWhenNothingPending() public {
        vm.prank(alice);
        vm.expectRevert(Marketplace.NothingToWithdraw.selector);
        marketplace.withdraw();
    }

    /// @notice F6: the fee recipient is a contract that rejects ETH.
    ///         Before the pull-pattern fix, buy reverted ("fee payment
    ///         failed") and the listing could never be bought. After
    ///         the fix, the buy completes and the fee sits as a pending
    ///         withdrawal (unclaimable by the rejector, but the sale
    ///         and the other payees are unaffected).
    function test_buySucceedsWhenFeeRecipientRejectsEth() public {
        Rejector rejector = new Rejector();
        Marketplace fresh = new Marketplace(nft, address(rejector));
        fresh.setMintClosed();
        fresh.setPresaleClosed();
        fresh.activate();

        vm.prank(alice);
        nft.approve(address(fresh), tokenId);
        vm.prank(alice);
        fresh.list(tokenId, 1 ether);

        vm.deal(bob, 10 ether);
        vm.prank(bob);
        fresh.buy{value: 1 ether}(tokenId);

        assertEq(nft.ownerOf(tokenId), bob);
        assertEq(fresh.pendingWithdrawals(address(rejector)), 0.025 ether);
        assertEq(fresh.pendingWithdrawals(alice), 0.925 ether);
        assertEq(fresh.pendingWithdrawals(royaltyReceiver), 0.05 ether);
        // The seller and royalty receiver can still withdraw.
        uint256 sellerBefore = alice.balance;
        vm.prank(alice);
        fresh.withdraw();
        assertEq(alice.balance - sellerBefore, 0.925 ether);
    }

    /// @notice F6: the royalty receiver is a contract that rejects ETH.
    ///         Before the fix, buy reverted ("royalty payment failed")
    ///         and the listing could never be bought. After the fix,
    ///         the buy completes and the royalty sits pending.
    function test_buySucceedsWhenRoyaltyReceiverRejectsEth() public {
        Rejector rejector = new Rejector();
        nft.setDefaultRoyalty(address(rejector), 500);

        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);

        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.buy{value: 1 ether}(tokenId);

        assertEq(nft.ownerOf(tokenId), bob);
        assertEq(marketplace.pendingWithdrawals(address(rejector)), 0.05 ether);
        assertEq(marketplace.pendingWithdrawals(alice), 0.925 ether);
        assertEq(marketplace.pendingWithdrawals(feeRecipient), 0.025 ether);
    }

    /// @notice F6: the seller is a contract that rejects ETH (but can
    ///         receive the NFT). Before the fix, buy reverted ("seller
    ///         payment failed") and the listing could never be bought.
    ///         After the fix, the buy completes and the seller proceeds
    ///         sit as a pending withdrawal.
    function test_buySucceedsWhenSellerRejectsEth() public {
        RejectingSeller seller = new RejectingSeller();
        vm.prank(address(seller));
        uint256 sellerToken = controller.freeMint();
        vm.prank(address(seller));
        nft.approve(address(marketplace), sellerToken);
        vm.prank(address(seller));
        marketplace.list(sellerToken, 1 ether);

        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.buy{value: 1 ether}(sellerToken);

        assertEq(nft.ownerOf(sellerToken), bob);
        assertEq(marketplace.pendingWithdrawals(address(seller)), 0.925 ether);
        assertEq(marketplace.pendingWithdrawals(royaltyReceiver), 0.05 ether);
        assertEq(marketplace.pendingWithdrawals(feeRecipient), 0.025 ether);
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
        // MKT-06: cancel is NOT gated by pause. Delisting moves no
        // funds, so sellers can remove listings while paused.
        fresh.pause();
        vm.prank(alice);
        fresh.cancel(tokenId);
        (, , bool active) = fresh.listings(tokenId);
        assertFalse(active);
    }

    /// @notice MKT-06: cancel succeeds while paused (delisting moves
    ///         no funds). Before the fix, cancel reverted with
    ///         EnforcedPause and stale listings were frozen visible
    ///         until unpause.
    function test_cancelSucceedsWhilePaused() public {
        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);
        marketplace.pause();
        vm.prank(alice);
        marketplace.cancel(tokenId);
        (, , bool active) = marketplace.listings(tokenId);
        assertFalse(active);
    }

    /// @notice MKT-03: the seller transfers the NFT away after
    ///         listing. Before the fix, every buy attempt reverted
    ///         opaquely inside safeTransferFrom. After the fix, buy
    ///         reverts StaleListing. The seller can still remove the
    ///         stale listing with cancel (it needs only the seller
    ///         address, not current ownership).
    function test_buyAfterSellerTransferRevertsStaleListing() public {
        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);
        vm.prank(alice);
        nft.transferFrom(alice, bob, tokenId);
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        vm.expectRevert(Marketplace.StaleListing.selector);
        marketplace.buy{value: 1 ether}(tokenId);
        // The original seller can still delist the stale listing.
        vm.prank(alice);
        marketplace.cancel(tokenId);
        (, , bool active) = marketplace.listings(tokenId);
        assertFalse(active);
    }

    /// @notice MKT-03: the seller revokes marketplace approval after
    ///         listing. Buy reverts StaleListing.
    function test_buyAfterApprovalRevokeRevertsStaleListing() public {
        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);
        vm.prank(alice);
        nft.approve(address(0), tokenId);
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        vm.expectRevert(Marketplace.StaleListing.selector);
        marketplace.buy{value: 1 ether}(tokenId);
    }

    /// @notice MKT-03: a seller who no longer owns the token cannot
    ///         reprice the stale listing.
    function test_updatePriceAfterSellerTransferReverts() public {
        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);
        vm.prank(alice);
        nft.transferFrom(alice, bob, tokenId);
        vm.prank(alice);
        vm.expectRevert(Marketplace.StaleListing.selector);
        marketplace.updatePrice(tokenId, 2 ether);
    }

    /// @notice MKT-05: BNB force-sent to the Marketplace (selfdestruct
    ///         bypasses the missing receive) can be rescued by the
    ///         owner. Before the fix there was no rescue function and
    ///         the BNB was stranded forever.
    function test_rescueStuckBNBRecoversForceSentFunds() public {
        ForceSender sender = new ForceSender();
        vm.deal(address(sender), 2 ether);
        sender.forceSend(payable(address(marketplace)));
        assertEq(address(marketplace).balance, 2 ether);
        uint256 ownerBefore = address(this).balance;
        marketplace.rescueStuckBNB();
        assertEq(address(this).balance - ownerBefore, 2 ether);
        assertEq(address(marketplace).balance, 0);
    }

    /// @notice MKT-05: rescue cannot touch escrowed offers or pending
    ///         withdrawals. Only the excess above what is owed is
    ///         rescueable.
    function test_rescueStuckBNBProtectsEscrowAndPending() public {
        _listToken();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.makeOffer{value: 0.5 ether}(tokenId, 1 days);
        // Force-send 1 ether on top of the 0.5 ether escrow.
        ForceSender sender = new ForceSender();
        vm.deal(address(sender), 1 ether);
        sender.forceSend(payable(address(marketplace)));
        assertEq(address(marketplace).balance, 1.5 ether);
        // Only the 1 ether excess is rescueable; the 0.5 escrow stays.
        uint256 ownerBefore = address(this).balance;
        marketplace.rescueStuckBNB();
        assertEq(address(this).balance - ownerBefore, 1 ether);
        assertEq(address(marketplace).balance, 0.5 ether);
        // The offerer can still reclaim their full escrow.
        vm.prank(bob);
        marketplace.cancelOffer(tokenId);
        assertEq(marketplace.pendingWithdrawals(bob), 0.5 ether);
    }

    /// @notice MKT-05: rescue reverts when there is nothing to rescue.
    function test_rescueStuckBNBRevertsWhenNothingStranded() public {
        vm.expectRevert(Marketplace.NothingToRescue.selector);
        marketplace.rescueStuckBNB();
    }

    /// @notice MKT-07: the seller cannot buy their own listing.
    function test_selfBuyReverts() public {
        _listToken();
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        vm.expectRevert(Marketplace.SelfDealing.selector);
        marketplace.buy{value: 1 ether}(tokenId);
    }

    /// @notice MKT-07: the seller cannot make an offer on their own listing.
    function test_selfOfferReverts() public {
        _listToken();
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        vm.expectRevert(Marketplace.SelfDealing.selector);
        marketplace.makeOffer{value: 0.5 ether}(tokenId, 1 days);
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

    /// @notice list() may overwrite a STALE listing: Alice lists,
    ///         transfers the token away, and the new owner Bob lists
    ///         the same tokenId, replacing Alice's stale listing.
    function test_listOverwritesStaleListing() public {
        _listToken(); // Alice lists tokenId at 1 ether.
        vm.prank(alice);
        nft.transferFrom(alice, bob, tokenId);
        assertEq(nft.ownerOf(tokenId), bob);
        // Bob lists the same tokenId, overwriting Alice's stale listing.
        vm.prank(bob);
        nft.approve(address(marketplace), tokenId);
        vm.prank(bob);
        marketplace.list(tokenId, 2 ether);
        (address seller, uint256 price, bool active) = marketplace.listings(tokenId);
        assertEq(seller, bob);
        assertEq(price, 2 ether);
        assertTrue(active);
    }

    /// @notice list() may NOT overwrite a live listing: while Alice
    ///         still owns the token, her own re-list reverts, and a
    ///         non-owner cannot list it at all.
    function test_listCannotOverwriteLiveListing() public {
        _listToken(); // Alice lists tokenId.
        vm.prank(bob);
        vm.expectRevert(Marketplace.NotTokenOwner.selector);
        marketplace.list(tokenId, 2 ether);
        vm.prank(alice);
        vm.expectRevert(Marketplace.AlreadyListed.selector);
        marketplace.list(tokenId, 2 ether);
    }

    /// @notice makeOffer() may replace an EXPIRED offer: the old
    ///         amount is refunded into pendingWithdrawals and the new
    ///         offer takes its place. The refund is withdrawable.
    function test_makeOfferReplacesExpiredOffer() public {
        _listToken();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.makeOffer{value: 0.5 ether}(tokenId, 1 days);
        assertEq(marketplace.totalEscrowed(), 0.5 ether);
        vm.warp(block.timestamp + 1 days + 1); // offer expired
        vm.prank(bob);
        marketplace.makeOffer{value: 0.6 ether}(tokenId, 1 days);
        assertEq(marketplace.pendingWithdrawals(bob), 0.5 ether);
        assertEq(marketplace.totalPendingWithdrawals(), 0.5 ether);
        assertEq(marketplace.totalEscrowed(), 0.6 ether);
        (address offerer, uint256 amount, uint256 expiresAt, bool active) =
            marketplace.offers(tokenId, bob);
        assertEq(offerer, bob);
        assertEq(amount, 0.6 ether);
        assertTrue(active);
        assertEq(expiresAt, block.timestamp + 1 days);
        uint256 bobBefore = bob.balance;
        vm.prank(bob);
        marketplace.withdraw();
        assertEq(bob.balance - bobBefore, 0.5 ether);
    }

    /// @notice makeOffer() may NOT replace a live (non-expired) offer.
    function test_makeOfferCannotReplaceLiveOffer() public {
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

        vm.prank(alice);
        marketplace.acceptOffer(tokenId, bob);

        assertEq(nft.ownerOf(tokenId), bob);
        // Offer 1 BNB: fee 2.5% = 0.025, royalty 5% = 0.05, seller 0.925.
        // Pull pattern (F6): proceeds are credited, not pushed. The
        // escrowed 1 BNB stays in the contract until withdrawn.
        assertEq(marketplace.pendingWithdrawals(alice), 0.925 ether);
        assertEq(marketplace.pendingWithdrawals(royaltyReceiver), 0.05 ether);
        assertEq(marketplace.pendingWithdrawals(feeRecipient), 0.025 ether);
        assertEq(address(marketplace).balance, 1 ether);

        uint256 sellerBefore = alice.balance;
        uint256 royaltyBefore = royaltyReceiver.balance;
        uint256 feesBefore = feeRecipient.balance;
        vm.prank(alice);
        marketplace.withdraw();
        vm.prank(royaltyReceiver);
        marketplace.withdraw();
        vm.prank(feeRecipient);
        marketplace.withdraw();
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
        // Pull pattern (MKT-02): the refund is credited, not pushed.
        vm.prank(bob);
        marketplace.cancelOffer(tokenId);
        assertEq(marketplace.pendingWithdrawals(bob), 1 ether);
        uint256 bobBefore = bob.balance;
        vm.prank(bob);
        marketplace.withdraw();
        assertEq(bob.balance - bobBefore, 1 ether);
    }

    function test_cancelOfferRefundsAndBlocksAccept() public {
        _listToken();
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.makeOffer{value: 0.5 ether}(tokenId, 1 days);
        vm.prank(bob);
        marketplace.cancelOffer(tokenId);
        // Pull pattern (MKT-02): the refund is credited, not pushed.
        assertEq(marketplace.pendingWithdrawals(bob), 0.5 ether);
        uint256 bobBefore = bob.balance;
        vm.prank(bob);
        marketplace.withdraw();
        assertEq(bob.balance - bobBefore, 0.5 ether);
        assertEq(address(marketplace).balance, 0);
        // A cancelled offer cannot be accepted.
        vm.prank(alice);
        vm.expectRevert(Marketplace.NoOffer.selector);
        marketplace.acceptOffer(tokenId, bob);
    }

    /// @notice MKT-02: the offerer is a contract that rejects ETH.
    ///         Before the pull-pattern fix, cancelOffer reverted
    ///         ("offer refund failed") and the escrow was locked
    ///         forever. After the fix, cancelOffer succeeds and the
    ///         refund sits as a pending withdrawal.
    function test_cancelOfferSucceedsWhenOffererRejectsEth() public {
        Rejector offerer = new Rejector();
        vm.deal(address(offerer), 10 ether);
        _listToken();
        vm.prank(address(offerer));
        marketplace.makeOffer{value: 0.5 ether}(tokenId, 1 days);
        vm.prank(address(offerer));
        marketplace.cancelOffer(tokenId);
        assertEq(marketplace.pendingWithdrawals(address(offerer)), 0.5 ether);
        (, , , bool active) = marketplace.offers(tokenId, address(offerer));
        assertFalse(active);
    }

    /// @notice MKT-04: the NFT reports a 99% royalty. Fee (2.5%) +
    ///         royalty (99%) = 101.5% of the price. Before the guard,
    ///         buy panicked with an arithmetic underflow. After the
    ///         guard, it reverts cleanly with RoyaltyExceedsPrice.
    function test_buyRevertsWhenFeePlusRoyaltyExceedsPrice() public {
        HighRoyaltyNFT highNft = new HighRoyaltyNFT(9900);
        Marketplace fresh = new Marketplace(highNft, feeRecipient);
        fresh.setMintClosed();
        fresh.setPresaleClosed();
        fresh.activate();
        highNft.mint(alice, 1);
        vm.prank(alice);
        highNft.approve(address(fresh), 1);
        vm.prank(alice);
        fresh.list(1, 1 ether);
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        vm.expectRevert(Marketplace.RoyaltyExceedsPrice.selector);
        fresh.buy{value: 1 ether}(1);
    }

    /// @notice MKT-04 boundary: fee (10%, max) + royalty (10%, the
    ///         Genesis cap) = 20% of the price. The sale must succeed.
    function test_buySucceedsAtMaxFeePlusRoyalty() public {
        marketplace.setFeeBps(1000);
        nft.setDefaultRoyalty(royaltyReceiver, 1000);
        vm.prank(alice);
        nft.approve(address(marketplace), tokenId);
        vm.prank(alice);
        marketplace.list(tokenId, 1 ether);
        vm.deal(bob, 10 ether);
        vm.prank(bob);
        marketplace.buy{value: 1 ether}(tokenId);
        assertEq(nft.ownerOf(tokenId), bob);
        assertEq(marketplace.pendingWithdrawals(alice), 0.8 ether);
        assertEq(marketplace.pendingWithdrawals(royaltyReceiver), 0.1 ether);
        assertEq(marketplace.pendingWithdrawals(feeRecipient), 0.1 ether);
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
