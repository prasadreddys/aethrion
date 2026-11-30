// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {AethrionGenesisNFT} from "./AethrionGenesisNFT.sol";
import {ReferralManager} from "./ReferralManager.sol";

/// @title AETHRION Public Sale
/// @notice Public token sale for the 33,350,000 AETHR of the public sale
///         allocation not sold in the Genesis presale. Maximum 667
///         claims, one per wallet, exactly 0.015 BNB for exactly 50,000
///         AETHR (0.0000003 BNB per token). Standard NFT holders get a
///         priority window: while the window is open a claim must prove
///         Standard holding by passing a Standard token ID the caller
///         owns; after the window ends anyone may claim with no token.
///         A Genesis Pass token ID does NOT qualify as Standard holding.
/// @dev The claim identifier is the buyer wallet itself, stored
///      permanently in `hasClaimed`: one claim per wallet across BOTH
///      windows, so a priority-window claim can never be followed by a
///      second public-window claim. Purchased tokens stay reserved in
///      this contract until `launch()` releases 100% of confirmed
///      purchases; release is per wallet, tracked so nothing can be
///      withdrawn twice. The launch is an owner-only action.
///      Decision D3 (28 Nov 2026): owner wallet only, no multisig;
///      launch activation is owner-authorised.
///      Referral wiring: `claim(tokenId, referrer)` passes the referrer
///      address (from the referral link's `?ref=` code) to the
///      ReferralManager, which resolves the buyer's permanent referrer
///      (shared with the presale: a buyer referred on the presale keeps
///      that referrer here) and credits 0.0015 BNB per successful claim
///      as a withdrawable balance; the remaining 0.0135 BNB stays here
///      as project proceeds. Pause stops new claims only: it never
///      blocks releases or referral withdrawals, so purchased tokens
///      and earned commissions can never be trapped by an emergency pause.
///      Storage layout note: this OpenZeppelin version uses traditional
///      (non-namespaced) storage, and small variables pack: Ownable
///      `_owner` (20 bytes) and Pausable `_paused` (1 byte) share slot 0,
///      ReentrancyGuard `_status` is slot 1, `treasury` is slot 2,
///      `referralManager`, `claimsEnabled` and `launched` share slot 3,
///      `priorityEnd` is slot 4, so `totalClaims` is storage slot 5. The
///      allocation-cap test (PublicSale.t.sol) pins that slot; do not
///      reorder the state variables above totalClaims without updating it.
contract PublicSale is Ownable, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant CLAIM_PRICE = 0.015 ether; // BNB per claim
    uint256 public constant TOKENS_PER_CLAIM = 50_000 ether;
    uint256 public constant MAX_CLAIMS = 667;
    uint256 public constant MAX_ALLOCATION = 33_350_000 ether; // 667 x 50,000
    uint256 public constant SALE_RESERVE = 33_350_000 ether; // == MAX_ALLOCATION
    uint256 public constant REFERRAL_COMMISSION = 0.0015 ether;
    uint256 public constant PROJECT_SHARE = 0.0135 ether;

    IERC20 public immutable token;
    AethrionGenesisNFT public immutable nft;
    address public treasury;
    ReferralManager public referralManager; // address(0) until wired

    bool public claimsEnabled;
    bool public launched;
    uint256 public priorityEnd; // 0 = no priority window; public from the start

    uint256 public totalClaims;
    uint256 public totalAllocated; // tokens reserved by claims
    uint256 public totalReleased; // tokens actually released
    uint256 public totalRaised; // BNB received (claims x 0.015)
    uint256 public totalRecovered; // tokens recovered via recoverRemainder (cumulative)

    mapping(address => bool) public hasClaimed; // buyer => claimed
    mapping(address => bool) public releasedForBuyer; // buyer => released
    mapping(address => uint256) public reservedTokens; // buyer => reserved
    mapping(address => uint256) public releasedTokens; // buyer => released
    // PS-01: token IDs already used for a priority-window claim.
    // Added AFTER the existing mappings so no earlier storage slot
    // moves (totalClaims stays slot 5; see the layout note above).
    mapping(uint256 => bool) public priorityUsed; // tokenId => used in priority window

    event ClaimsOpened();
    event ClaimsClosed();
    event PriorityWindowSet(uint256 priorityEnd);
    event Claim(address indexed buyer, uint256 indexed tokenId, address indexed referrer, uint256 tokens);
    event Launched(uint256 timestamp);
    event Release(address indexed buyer, uint256 tokens);
    event ReferralManagerSet(address indexed referralManager);
    event TreasurySet(address indexed treasury);
    event ProceedsWithdrawn(address indexed to, uint256 amount);
    event RemainderRecovered(address indexed to, uint256 amount);

    error ClaimsNotOpen();
    error NotStandardHolder();
    error AlreadyClaimed();
    error PriorityAlreadyUsed();
    error IncorrectPayment();
    error AllocationExceeded();
    error InsufficientReserve();
    error NotLaunched();
    error AlreadyLaunched();
    error ClaimsStillOpen();
    error AlreadyReleased();
    error NotClaimer();
    error InvalidPriorityEnd();
    error ReferralNotConfigured();
    error NotFunded();

    constructor(IERC20 _token, AethrionGenesisNFT _nft, address _treasury, address _referralManager)
        Ownable(msg.sender)
    {
        require(address(_token) != address(0), "PublicSale: zero token");
        require(address(_nft) != address(0), "PublicSale: zero NFT");
        require(_treasury != address(0), "PublicSale: zero treasury");
        token = _token;
        nft = _nft;
        treasury = _treasury;
        referralManager = ReferralManager(_referralManager);
    }

    /// @notice True once this contract holds the full 33.35M reserve.
    function isFunded() public view returns (bool) {
        return token.balanceOf(address(this)) >= SALE_RESERVE;
    }

    function remainingClaims() public view returns (uint256) {
        return MAX_CLAIMS - totalClaims;
    }

    function isClaimed(address buyer) public view returns (bool) {
        return hasClaimed[buyer];
    }

    /// @notice True while the Standard-holder priority window is open.
    ///         A priorityEnd of 0 means no window was ever set: the sale
    ///         is public from the start.
    function priorityWindowOpen() public view returns (bool) {
        return priorityEnd != 0 && block.timestamp < priorityEnd;
    }

    function setReferralManager(address _referralManager) external onlyOwner {
        require(_referralManager != address(0), "PublicSale: zero referral manager");
        referralManager = ReferralManager(_referralManager);
        emit ReferralManagerSet(_referralManager);
    }

    function setTreasury(address _treasury) external onlyOwner {
        require(_treasury != address(0), "PublicSale: zero treasury");
        treasury = _treasury;
        emit TreasurySet(_treasury);
    }

    /// @notice Set the end of the Standard-holder priority window. The
    ///         intended order is to set it before opening claims. It can
    ///         be changed while claims are open, but never after launch.
    ///         PS-02: a non-zero end must be in the future. Setting a
    ///         past timestamp would silently end the window; the admin
    ///         ends it early by setting 0 (public from the start).
    function setPriorityEnd(uint256 _priorityEnd) external onlyOwner {
        if (launched) revert AlreadyLaunched();
        if (_priorityEnd != 0 && _priorityEnd <= block.timestamp) {
            revert InvalidPriorityEnd();
        }
        priorityEnd = _priorityEnd;
        emit PriorityWindowSet(_priorityEnd);
    }

    function openClaims() external onlyOwner {
        // P7-01 fix (audit 30 Nov 2026): launch is terminal for claims.
        // launch() already requires claims closed; without this guard
        // the owner could reopen claims after launch and sell new
        // claims against a reserve whose remainder accounting assumed
        // the sale was settled. Reopening now reverts AlreadyLaunched.
        if (launched) revert AlreadyLaunched();
        claimsEnabled = true;
        emit ClaimsOpened();
    }

    function closeClaims() external onlyOwner {
        claimsEnabled = false;
        emit ClaimsClosed();
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    /// @notice Claim 50,000 tokens. One claim per wallet, across both
    ///         windows. During the priority window `tokenId` must be a
    ///         Standard NFT the caller owns; after the window any value
    ///         (0 conventionally) is accepted and ignored. Exactly
    ///         0.015 BNB, no more, no less. Tokens are reserved, not
    ///         transferred: they release at launch.
    ///         PS-01 (fixed, audit follow-up 30 Nov 2026): in the
    ///         priority window each tokenId can be used for at most
    ///         one claim (`priorityUsed`). Without this, wallet A could
    ///         claim with NFT X, transfer X to wallet B, and B could
    ///         claim again with the same X — one NFT yielding two
    ///         claims. The check applies only in the priority window;
    ///         the general-public path (after the window) is unaffected.
    function claim(uint256 tokenId, address referrer)
        external
        payable
        nonReentrant
        whenNotPaused
        returns (address effectiveReferrer)
    {
        if (!claimsEnabled) revert ClaimsNotOpen();
        if (hasClaimed[msg.sender]) revert AlreadyClaimed();
        bool inPriorityWindow = priorityWindowOpen();
        if (inPriorityWindow) {
            // Prove Standard holding. ownerOf reverts for unminted
            // token IDs; convert that into the uniform error so the
            // caller always sees NotStandardHolder.
            address holder;
            try nft.ownerOf(tokenId) returns (address owner) {
                holder = owner;
            } catch {
                revert NotStandardHolder();
            }
            if (holder != msg.sender || nft.isGenesis(tokenId)) revert NotStandardHolder();
            // PS-01: this tokenId must not have admitted a claim
            // already. Without this, the NFT could be transferred
            // mid-window and admit a second wallet's claim.
            if (priorityUsed[tokenId]) revert PriorityAlreadyUsed();
        }
        if (msg.value != CLAIM_PRICE) revert IncorrectPayment();
        if (totalClaims >= MAX_CLAIMS) revert AllocationExceeded();
        if (totalAllocated + TOKENS_PER_CLAIM > MAX_ALLOCATION) revert AllocationExceeded();
        if (token.balanceOf(address(this)) < totalAllocated + TOKENS_PER_CLAIM) revert InsufficientReserve();

        // Resolve the referral first: a self-referral reverts here, before
        // any state changes.
        effectiveReferrer = address(0);
        if (address(referralManager) != address(0)) {
            effectiveReferrer = referralManager.resolveReferrer(msg.sender, referrer);
        } else if (referrer != address(0)) {
            revert ReferralNotConfigured();
        }

        // Effects before any external call.
        hasClaimed[msg.sender] = true;
        if (inPriorityWindow) {
            priorityUsed[tokenId] = true; // PS-01: this tokenId is spent
        }
        totalClaims += 1;
        totalAllocated += TOKENS_PER_CLAIM;
        totalRaised += msg.value;
        reservedTokens[msg.sender] += TOKENS_PER_CLAIM;

        // Forward the commission to the referral manager, if any. The
        // remaining 0.0135 BNB stays here as project proceeds.
        if (effectiveReferrer != address(0)) {
            referralManager.recordClaim{value: REFERRAL_COMMISSION}(msg.sender, effectiveReferrer);
        }

        emit Claim(msg.sender, tokenId, effectiveReferrer, TOKENS_PER_CLAIM);
    }

    /// @notice Authorise the official launch: 100% of confirmed
    ///         purchases become releasable. Owner only, once. Requires
    ///         the full 33.35M reserve to be funded first and claims
    ///         to be closed. Launch works even if claims were never
    ///         opened (claimsEnabled starts false).
    ///         Decision D3 (28 Nov 2026): owner wallet only, no multisig.
    function launch() external onlyOwner {
        if (launched) revert AlreadyLaunched();
        if (claimsEnabled) revert ClaimsStillOpen();
        if (!isFunded()) revert NotFunded();
        launched = true;
        emit Launched(block.timestamp);
    }

    /// @notice Release the 50,000 tokens for the caller's claim. Only
    ///         the original claimer can release, once. Callable only
    ///         after launch. Not pausable by design: a pause must never
    ///         trap purchased tokens.
    function release() external nonReentrant {
        if (!launched) revert NotLaunched();
        if (!hasClaimed[msg.sender]) revert NotClaimer();
        if (releasedForBuyer[msg.sender]) revert AlreadyReleased();

        releasedForBuyer[msg.sender] = true;
        releasedTokens[msg.sender] += TOKENS_PER_CLAIM;
        totalReleased += TOKENS_PER_CLAIM;
        token.safeTransfer(msg.sender, TOKENS_PER_CLAIM);
        emit Release(msg.sender, TOKENS_PER_CLAIM);
    }

    /// @notice Release the caller's claim. Kept for API symmetry with
    ///         the presale's releaseAll: a public sale wallet holds at
    ///         most one claim, so this is identical to release().
    ///         Not pausable by design (see release()). PS-03: uses
    ///         AlreadyReleased (same as release()) for a double
    ///         release, not NothingToRelease.
    function releaseAll() external nonReentrant {
        if (!launched) revert NotLaunched();
        if (!hasClaimed[msg.sender]) revert NotClaimer();
        if (releasedForBuyer[msg.sender]) revert AlreadyReleased();

        releasedForBuyer[msg.sender] = true;
        releasedTokens[msg.sender] += TOKENS_PER_CLAIM;
        totalReleased += TOKENS_PER_CLAIM;
        token.safeTransfer(msg.sender, TOKENS_PER_CLAIM);
        emit Release(msg.sender, TOKENS_PER_CLAIM);
    }

    /// @notice Send accumulated BNB project proceeds to the treasury.
    ///         Only the 0.0135-per-claim project shares ever sit here:
    ///         referral commissions are forwarded to the ReferralManager
    ///         at claim time. Owner only. Non-reentrant (NFT-03).
    function withdrawProceeds() external onlyOwner nonReentrant {
        uint256 amount = address(this).balance;
        require(amount > 0, "PublicSale: nothing to withdraw");
        (bool ok,) = treasury.call{value: amount}("");
        require(ok, "PublicSale: withdraw failed");
        emit ProceedsWithdrawn(treasury, amount);
    }

    /// @notice Recover the never-allocated part of the reserve after
    ///         launch, for the separately authorised allocation decision.
    ///         Capped CUMULATIVELY at SALE_RESERVE - totalAllocated:
    ///         `totalRecovered` tracks every recovery, so repeated calls
    ///         can never drain tokens already allocated to claims. Owner
    ///         only. Without this, tokens for claims that never happened
    ///         would be locked in this contract forever.
    function recoverRemainder(address to, uint256 amount) external onlyOwner {
        if (!launched) revert NotLaunched();
        require(to != address(0), "PublicSale: zero recipient");
        uint256 remainder = SALE_RESERVE - totalAllocated - totalRecovered;
        if (amount > remainder) revert AllocationExceeded();
        if (amount > token.balanceOf(address(this))) revert InsufficientReserve();
        totalRecovered += amount;
        token.safeTransfer(to, amount);
        emit RemainderRecovered(to, amount);
    }
}
