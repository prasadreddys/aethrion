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
    ///         per token; cancel first to replace it.
    struct Offer {
        address offerer;
        uint256 amount;
        uint256 expiresAt;
        bool active;
    }

    mapping(uint256 => Listing) public listings;
    mapping(uint256 => mapping(address => Offer)) public offers;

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

    function list(uint256 tokenId, uint256 price) external onlyActivated whenNotPaused {
        if (nft.ownerOf(tokenId) != msg.sender) revert NotTokenOwner();
        if (listings[tokenId].active) revert AlreadyListed();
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
        listing.price = newPrice;
        emit PriceUpdated(tokenId, newPrice);
    }

    function cancel(uint256 tokenId) external onlyActivated whenNotPaused nonReentrant {
        Listing storage listing = listings[tokenId];
        if (!listing.active) revert NotListed();
        if (listing.seller != msg.sender) revert NotSeller();
        delete listings[tokenId];
        emit Cancelled(msg.sender, tokenId);
    }

    /// @notice Buy a listed NFT at its exact price. Reentrancy-guarded and
    ///         checks-effects-interactions: the listing is cleared before
    ///         any BNB or NFT moves, so a double purchase is impossible.
    function buy(uint256 tokenId) external payable nonReentrant onlyActivated whenNotPaused {
        Listing memory listing = listings[tokenId];
        if (!listing.active) revert NotListed();
        if (msg.value != listing.price) revert IncorrectPayment();

        delete listings[tokenId];

        (address royaltyReceiver, uint256 royaltyAmount) =
            IERC2981(address(nft)).royaltyInfo(tokenId, listing.price);
        uint256 fee = (listing.price * feeBps) / BPS_DENOMINATOR;
        uint256 sellerProceeds = listing.price - fee - royaltyAmount;

        nft.safeTransferFrom(listing.seller, msg.sender, tokenId);

        if (royaltyAmount > 0) {
            (bool okR,) = royaltyReceiver.call{value: royaltyAmount}("");
            require(okR, "Marketplace: royalty payment failed");
        }
        if (fee > 0) {
            (bool okF,) = feeRecipient.call{value: fee}("");
            require(okF, "Marketplace: fee payment failed");
        }
        (bool okS,) = listing.seller.call{value: sellerProceeds}("");
        require(okS, "Marketplace: seller payment failed");

        emit Purchased(msg.sender, listing.seller, tokenId, listing.price, fee, royaltyAmount);
    }

    // ---- Offers (BNB escrow) ----

    /// @notice Make an offer on a listed token. The full offer amount is
    ///         escrowed in this contract: an accepted offer always pays,
    ///         and a cancelled or expired offer is always refundable.
    ///         `duration` is the offer lifetime in seconds from now.
    ///         Offers are only possible on actively listed tokens, and
    ///         only while the marketplace is activated and unpaused.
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
        if (offers[tokenId][msg.sender].active) revert AlreadyOffered();
        offers[tokenId][msg.sender] = Offer({
            offerer: msg.sender,
            amount: msg.value,
            expiresAt: block.timestamp + duration,
            active: true
        });
        emit OfferMade(msg.sender, tokenId, msg.value, block.timestamp + duration);
    }

    /// @notice Accept an offer. Only the listing owner (the seller) can
    ///         accept. The escrowed offer amount is split exactly like a
    ///         sale at that price: marketplace fee (2.5%), EIP-2981 royalty
    ///         (5% by default), remainder to the seller. The NFT moves to
    ///         the offerer and the listing is cleared. Expired or cancelled
    ///         offers cannot be accepted. Other outstanding offers on the
    ///         same token stay escrowed; their offerers reclaim them with
    ///         cancelOffer.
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
        uint256 sellerProceeds = offer.amount - fee - royaltyAmount;

        nft.safeTransferFrom(listing.seller, offerer, tokenId);

        if (royaltyAmount > 0) {
            (bool okR,) = royaltyReceiver.call{value: royaltyAmount}("");
            require(okR, "Marketplace: royalty payment failed");
        }
        if (fee > 0) {
            (bool okF,) = feeRecipient.call{value: fee}("");
            require(okF, "Marketplace: fee payment failed");
        }
        (bool okS,) = listing.seller.call{value: sellerProceeds}("");
        require(okS, "Marketplace: seller payment failed");

        emit OfferAccepted(offerer, listing.seller, tokenId, offer.amount, fee, royaltyAmount);
    }

    /// @notice Cancel your own offer and reclaim the escrowed BNB.
    ///         Deliberately NOT gated by activation or pause: escrowed
    ///         funds must always be reclaimable, even if trading is
    ///         paused or the marketplace is deactivated.
    function cancelOffer(uint256 tokenId) external nonReentrant {
        Offer memory offer = offers[tokenId][msg.sender];
        if (!offer.active) revert NoOffer();
        if (offer.offerer != msg.sender) revert NotOfferer();
        delete offers[tokenId][msg.sender];
        (bool ok,) = msg.sender.call{value: offer.amount}("");
        require(ok, "Marketplace: offer refund failed");
        emit OfferCancelled(msg.sender, tokenId);
    }
}
