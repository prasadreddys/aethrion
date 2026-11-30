// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC2981} from "@openzeppelin/contracts/interfaces/IERC2981.sol";

/// @title AETHRION Marketplace (Contract F)
/// @notice BNB-only marketplace for AETHRION Genesis NFTs.
///         Activation gate: the marketplace can only be activated after the
///         owner confirms BOTH the NFT mint and the token presale have closed.
///         Trading is never activated early.
/// @dev Fees: marketplace fee 2.5% (250 bps, capped at 10%), plus the
///      EIP-2981 royalty reported by the NFT contract (5% by default).
///      Seller proceeds = price - fee - royalty. All three legs are shown
///      separately in the Purchase event for transparent accounting.
///      Pull pattern (F6): proceeds are credited to pendingWithdrawals
///      and each payee withdraws with withdraw(). A recipient that
///      rejects ETH can never brick a sale.
contract Marketplace is Ownable, Pausable, ReentrancyGuard {
    uint256 public constant MAX_FEE_BPS = 1000; // 10%
    uint256 public constant BPS_DENOMINATOR = 10_000;

    IERC721 public immutable nft;
    address public feeRecipient;

    uint256 public feeBps = 250; // 2.5%
    bool public mintClosed;
    bool public presaleClosed;
    bool public activated;

    struct Listing {
        address seller;
        uint256 price;
        bool active;
    }

    /// @notice An offer escrows its full BNB amount in this contract at
    ///         make time. Escrow (not a recorded promise) is the sound
    ///         pattern: an accepted offer is always payable, and a
    ///         cancelled or expired offer is always refundable from funds
    ///         the contract actually holds. One active offer per offerer
    ///         per token. A live offer must be cancelled first to replace
    ///         it; an expired offer is refunded into pendingWithdrawals
    ///         when a new offer is made (see makeOffer).
    struct Offer {
        address offerer;
        uint256 amount;
        uint256 expiresAt;
        bool active;
    }

    mapping(uint256 => Listing) public listings;
    mapping(uint256 => mapping(address => Offer)) public offers;

    /// @notice Withdrawable BNB balances (pull pattern, F6 fix). Sale
    ///         proceeds (fee, royalty, seller) and offer refunds are
    ///         credited here instead of pushed, so a recipient that
    ///         rejects ETH can never brick a sale or lock a refund.
    ///         Each payee withdraws their own balance with withdraw().
    mapping(address => uint256) public pendingWithdrawals;

    /// @notice Sum of all pendingWithdrawals. Used by rescueStuckBNB
    ///         so the owner can only withdraw BNB above what is owed.
    uint256 public totalPendingWithdrawals;

    /// @notice Sum of all active offer escrows. Used by rescueStuckBNB
    ///         so the owner can only withdraw BNB above what is owed.
    uint256 public totalEscrowed;

    event MintClosed();
    event PresaleClosed();
    event MarketplaceActivated();
    event FeeSet(uint256 feeBps);
    event FeeRecipientSet(address indexed recipient);
    event Listed(address indexed seller, uint256 indexed tokenId, uint256 price);
    event PriceUpdated(uint256 indexed tokenId, uint256 newPrice);
    event Cancelled(address indexed seller, uint256 indexed tokenId);
    event Purchased(
        address indexed buyer,
        address indexed seller,
        uint256 indexed tokenId,
        uint256 price,
        uint256 fee,
        uint256 royalty
    );
    event OfferMade(address indexed offerer, uint256 indexed tokenId, uint256 amount, uint256 expiresAt);
    event OfferCancelled(address indexed offerer, uint256 indexed tokenId);
    event OfferAccepted(
        address indexed offerer,
        address indexed seller,
        uint256 indexed tokenId,
        uint256 price,
        uint256 fee,
        uint256 royalty
    );
    event Withdrawn(address indexed payee, uint256 amount);
    event StuckBNBRescued(address indexed to, uint256 amount);

    error NotActivated();
    error NotTokenOwner();
    error AlreadyListed();
    error NotListed();
    error NotSeller();
    error NotApproved();
    error IncorrectPayment();
    error InvalidPrice();
    error ActivationGateOpen();
    error InvalidOfferAmount();
    error AlreadyOffered();
    error NoOffer();
    error NotOfferer();
    error OfferExpired();
    error NothingToWithdraw();
    error RoyaltyExceedsPrice();
    error StaleListing();
    error NothingToRescue();
    error SelfDealing();

    constructor(IERC721 _nft, address _feeRecipient) Ownable(msg.sender) {
        require(address(_nft) != address(0), "Marketplace: zero NFT");
        require(_feeRecipient != address(0), "Marketplace: zero fee recipient");
        nft = _nft;
        feeRecipient = _feeRecipient;
    }

    // ---- Activation gate (spec section 4) ----

    /// @notice Confirm the NFT mint has closed. Owner only.
    function setMintClosed() external onlyOwner {
        mintClosed = true;
        emit MintClosed();
    }

    /// @notice Confirm the token presale has closed. Owner only.
    function setPresaleClosed() external onlyOwner {
        presaleClosed = true;
        emit PresaleClosed();
    }

    /// @notice Activate trading. Reverts unless mint AND presale are closed.
    function activate() external onlyOwner {
        if (!mintClosed || !presaleClosed) revert ActivationGateOpen();
        activated = true;
        emit MarketplaceActivated();
    }

    function setFeeBps(uint256 _feeBps) external onlyOwner {
        require(_feeBps <= MAX_FEE_BPS, "Marketplace: fee too high");
        feeBps = _feeBps;
        emit FeeSet(_feeBps);
    }

    function setFeeRecipient(address _feeRecipient) external onlyOwner {
        require(_feeRecipient != address(0), "Marketplace: zero fee recipient");
        feeRecipient = _feeRecipient;
        emit FeeRecipientSet(_feeRecipient);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    modifier onlyActivated() {
        if (!activated) revert NotActivated();
        _;
    }

    // ---- Listings ----

    /// @notice List a token for sale. An active listing blocks a new
    ///         one only if its seller still owns the token. The
    ///         NotTokenOwner check above already proved msg.sender is
    ///         the current owner, so the listing is live exactly when
    ///         its seller is msg.sender; otherwise it is stale (the
    ///         seller transferred the token away) and the new listing
    ///         overwrites it, instead of the stale listing blocking
    ///         the token forever.
    function list(uint256 tokenId, uint256 price) external onlyActivated whenNotPaused {
        if (nft.ownerOf(tokenId) != msg.sender) revert NotTokenOwner();
        if (listings[tokenId].active && listings[tokenId].seller == msg.sender) revert AlreadyListed();
        if (price == 0) revert InvalidPrice();
        if (nft.getApproved(tokenId) != address(this) && !nft.isApprovedForAll(msg.sender, address(this))) {
            revert NotApproved(); // listing requires marketplace approval
        }
        listings[tokenId] = Listing({seller: msg.sender, price: price, active: true});
        emit Listed(msg.sender, tokenId, price);
    }

    function updatePrice(uint256 tokenId, uint256 newPrice) external onlyActivated whenNotPaused {
        Listing storage listing = listings[tokenId];
        if (!listing.active) revert NotListed();
        if (listing.seller != msg.sender) revert NotSeller();
        if (newPrice == 0) revert InvalidPrice();
        // MKT-03: a seller who no longer owns the token cannot
        // reprice a stale listing.
        if (nft.ownerOf(tokenId) != msg.sender) revert StaleListing();
        listing.price = newPrice;
        emit PriceUpdated(tokenId, newPrice);
    }

    /// @notice Delist a token. Delisting moves no funds, so it is NOT
    ///         gated by pause (MKT-06): during a pause, sellers must
    ///         still be able to remove stale or mispriced listings.
    ///         Only the activation gate applies.
    function cancel(uint256 tokenId) external onlyActivated nonReentrant {
        Listing storage listing = listings[tokenId];
        if (!listing.active) revert NotListed();
        if (listing.seller != msg.sender) revert NotSeller();
        delete listings[tokenId];
        emit Cancelled(msg.sender, tokenId);
    }

    /// @notice Buy a listed NFT at its exact price. Reentrancy-guarded and
    ///         checks-effects-interactions: the listing is cleared before
    ///         any BNB or NFT moves, so a double purchase is impossible.
    ///         Pull pattern (F6): the fee, royalty and seller proceeds
    ///         are credited to pendingWithdrawals instead of pushed, so
    ///         a recipient that rejects ETH can never brick the sale.
    ///         Each payee withdraws with withdraw().
    function buy(uint256 tokenId) external payable nonReentrant onlyActivated whenNotPaused {
        Listing memory listing = listings[tokenId];
        if (!listing.active) revert NotListed();
        if (msg.value != listing.price) revert IncorrectPayment();
        // MKT-07: the seller cannot buy their own listing (wash
        // trade that wastes gas and fees and pollutes volume).
        if (msg.sender == listing.seller) revert SelfDealing();

        // MKT-03: the listing is stale if the seller no longer owns
        // the token or revoked marketplace approval. Revert with a
        // named error instead of letting safeTransferFrom fail
        // opaquely on every buy attempt. (A revert rolls back state,
        // so the listing cannot be deleted here; the seller removes
        // it with cancel, which needs only the seller address.)
        if (nft.ownerOf(tokenId) != listing.seller) revert StaleListing();
        if (nft.getApproved(tokenId) != address(this)
            && !nft.isApprovedForAll(listing.seller, address(this))) {
            revert StaleListing();
        }

        delete listings[tokenId];

        (address royaltyReceiver, uint256 royaltyAmount) =
            IERC2981(address(nft)).royaltyInfo(tokenId, listing.price);
        uint256 fee = (listing.price * feeBps) / BPS_DENOMINATOR;
        // MKT-04: the marketplace takes a generic IERC721 and trusts
        // royaltyInfo blindly. If fee + royalty ever exceeded the
        // price, the subtraction below would panic (underflow) instead
        // of reverting cleanly. Guard it explicitly.
        if (fee + royaltyAmount > listing.price) revert RoyaltyExceedsPrice();
        uint256 sellerProceeds = listing.price - fee - royaltyAmount;

        nft.safeTransferFrom(listing.seller, msg.sender, tokenId);

        if (royaltyAmount > 0) {
            pendingWithdrawals[royaltyReceiver] += royaltyAmount;
            totalPendingWithdrawals += royaltyAmount;
        }
        if (fee > 0) {
            pendingWithdrawals[feeRecipient] += fee;
            totalPendingWithdrawals += fee;
        }
        pendingWithdrawals[listing.seller] += sellerProceeds;
        totalPendingWithdrawals += sellerProceeds;

        emit Purchased(msg.sender, listing.seller, tokenId, listing.price, fee, royaltyAmount);
    }

    /// @notice Withdraw your credited sale proceeds or offer refunds.
    ///         Pull pattern (F6): a recipient that rejects ETH only
    ///         blocks its own withdrawal, never anyone else's sale
    ///         or refund. Reverts if you have nothing pending.
    function withdraw() external nonReentrant {
        uint256 amount = pendingWithdrawals[msg.sender];
        if (amount == 0) revert NothingToWithdraw();
        pendingWithdrawals[msg.sender] = 0;
        totalPendingWithdrawals -= amount;
        (bool ok,) = msg.sender.call{value: amount}("");
        require(ok, "Marketplace: withdrawal failed");
        emit Withdrawn(msg.sender, amount);
    }

    /// @notice Rescue BNB force-sent to this contract (e.g. via
    ///         selfdestruct or coinbase). Plain BNB transfers revert
    ///         (no receive), but force-sent BNB would otherwise be
    ///         stranded forever (MKT-05). Only the excess above active
    ///         offer escrows and pending withdrawals can be rescued,
    ///         so user funds are never touched.
    function rescueStuckBNB() external onlyOwner nonReentrant {
        uint256 rescueable = address(this).balance - totalEscrowed - totalPendingWithdrawals;
        if (rescueable == 0) revert NothingToRescue();
        (bool ok,) = msg.sender.call{value: rescueable}("");
        require(ok, "Marketplace: rescue failed");
        emit StuckBNBRescued(msg.sender, rescueable);
    }

    // ---- Offers (BNB escrow) ----

    /// @notice Make an offer on a listed token. The full offer amount is
    ///         escrowed in this contract: an accepted offer always pays,
    ///         and a cancelled or expired offer is always refundable.
    ///         `duration` is the offer lifetime in seconds from now.
    ///         Offers are only possible on actively listed tokens, and
    ///         only while the marketplace is activated and unpaused.
    ///         A live offer blocks a new one (AlreadyOffered). An
    ///         EXPIRED offer is refunded into pendingWithdrawals and
    ///         replaced: the offerer need not cancel first to make a
    ///         fresh offer.
    function makeOffer(uint256 tokenId, uint256 duration)
        external
        payable
        nonReentrant
        onlyActivated
        whenNotPaused
    {
        if (!listings[tokenId].active) revert NotListed();
        if (msg.value == 0) revert InvalidOfferAmount();
        if (duration == 0) revert InvalidOfferAmount();
        // A live offer blocks a new one. An expired offer (now at or
        // past its expiry) is refunded into pendingWithdrawals — the
        // pull pattern, never pushed — and then replaced.
        Offer storage existing = offers[tokenId][msg.sender];
        if (existing.active) {
            if (block.timestamp < existing.expiresAt) revert AlreadyOffered();
            uint256 oldAmount = existing.amount;
            totalEscrowed -= oldAmount;
            pendingWithdrawals[msg.sender] += oldAmount;
            totalPendingWithdrawals += oldAmount;
        }
        // MKT-07: the seller cannot make an offer on their own listing.
        if (msg.sender == listings[tokenId].seller) revert SelfDealing();
        offers[tokenId][msg.sender] = Offer({
            offerer: msg.sender,
            amount: msg.value,
            expiresAt: block.timestamp + duration,
            active: true
        });
        totalEscrowed += msg.value;
        emit OfferMade(msg.sender, tokenId, msg.value, block.timestamp + duration);
    }

    /// @notice Accept an offer. Only the listing owner (the seller) can
    ///         accept. The escrowed offer amount is split exactly like a
    ///         sale at that price: marketplace fee (2.5%), EIP-2981 royalty
    ///         (5% by default), remainder to the seller. The NFT moves to
    ///         the offerer and the listing is cleared. Expired or cancelled
    ///         offers cannot be accepted. Other outstanding offers on the
    ///         same token stay escrowed; their offerers reclaim them with
    ///         cancelOffer. Pull pattern (F6): proceeds are credited to
    ///         pendingWithdrawals, never pushed.
    function acceptOffer(uint256 tokenId, address offerer)
        external
        nonReentrant
        onlyActivated
        whenNotPaused
    {
        Listing memory listing = listings[tokenId];
        if (!listing.active) revert NotListed();
        if (listing.seller != msg.sender) revert NotSeller();
        Offer memory offer = offers[tokenId][offerer];
        if (!offer.active) revert NoOffer();
        if (block.timestamp > offer.expiresAt) revert OfferExpired();
        if (nft.getApproved(tokenId) != address(this) && !nft.isApprovedForAll(msg.sender, address(this))) {
            revert NotApproved(); // accepting requires marketplace approval
        }

        delete listings[tokenId];
        delete offers[tokenId][offerer];

        (address royaltyReceiver, uint256 royaltyAmount) =
            IERC2981(address(nft)).royaltyInfo(tokenId, offer.amount);
        uint256 fee = (offer.amount * feeBps) / BPS_DENOMINATOR;
        // MKT-04: same fee + royalty guard as buy().
        if (fee + royaltyAmount > offer.amount) revert RoyaltyExceedsPrice();
        uint256 sellerProceeds = offer.amount - fee - royaltyAmount;

        nft.safeTransferFrom(listing.seller, offerer, tokenId);

        // The escrowed offer amount moves to pending withdrawals,
        // split among royalty, fee and seller.
        totalEscrowed -= offer.amount;
        if (royaltyAmount > 0) {
            pendingWithdrawals[royaltyReceiver] += royaltyAmount;
            totalPendingWithdrawals += royaltyAmount;
        }
        if (fee > 0) {
            pendingWithdrawals[feeRecipient] += fee;
            totalPendingWithdrawals += fee;
        }
        pendingWithdrawals[listing.seller] += sellerProceeds;
        totalPendingWithdrawals += sellerProceeds;

        emit OfferAccepted(offerer, listing.seller, tokenId, offer.amount, fee, royaltyAmount);
    }

    /// @notice Cancel your own offer and reclaim the escrowed BNB.
    ///         Deliberately NOT gated by activation or pause: escrowed
    ///         funds must always be reclaimable, even if trading is
    ///         paused or the marketplace is deactivated. Pull pattern
    ///         (MKT-02): the refund is credited to pendingWithdrawals
    ///         instead of pushed, so an offerer that rejects ETH can
    ///         no longer lock their escrow. Withdraw with withdraw().
    function cancelOffer(uint256 tokenId) external nonReentrant {
        Offer memory offer = offers[tokenId][msg.sender];
        if (!offer.active) revert NoOffer();
        if (offer.offerer != msg.sender) revert NotOfferer();
        delete offers[tokenId][msg.sender];
        // The escrowed amount moves to a pending refund withdrawal.
        totalEscrowed -= offer.amount;
        pendingWithdrawals[msg.sender] += offer.amount;
        totalPendingWithdrawals += offer.amount;
        emit OfferCancelled(msg.sender, tokenId);
    }
}
