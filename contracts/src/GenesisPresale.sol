// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {AethrionGenesisNFT} from "./AethrionGenesisNFT.sol";
import {ReferralManager} from "./ReferralManager.sol";

/// @title Genesis Presale
/// @notice Exclusive presale for the 333 Genesis Pass NFTs. One eligible
///         Genesis NFT = one claim: exactly 0.01 BNB for exactly 50,000
///         AETHRION (0.0000002 BNB per token). No variable amount, no
///         multiple claims per NFT. Maximum 333 claims, maximum
///         16,650,000 tokens allocated. The presale allocation reserve is
///         50,000,000 tokens; the remaining 33,350,000 opens as a public
///         round (667 claims at 0.015 BNB per 50,000 $AETHR).
/// @dev The claim identifier is the Genesis NFT token ID itself, stored
///      permanently in `consumed`: a redeemed NFT can never claim again,
///      even after transfer, because eligibility is a property of the
///      token ID, not of the wallet. Unused eligibility follows the NFT
///      on transfer (the new owner can claim it). Purchased tokens stay
///      reserved in this contract until `launch()` releases 100% of
///      confirmed purchases; release is per token ID, tracked so nothing
///      can be withdrawn twice. The launch is an owner-only action.
///      Decision D3 (28 Nov 2026): owner wallet only, no multisig.
///      Referral wiring: `claim(tokenId, referrer)` passes the referrer
///      address (from the referral link's `?ref=` code) to the
///      ReferralManager, which resolves the buyer's permanent referrer
///      and credits 0.001 BNB per successful claim as a withdrawable
///      balance; the remaining 0.009 BNB stays here as project proceeds.
///      Pause stops new claims only: it never blocks releases or
///      referral withdrawals, so purchased tokens and earned commissions
///      can never be trapped by an emergency pause.
contract GenesisPresale is Ownable, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant CLAIM_PRICE = 0.01 ether; // BNB per claim
    uint256 public constant TOKENS_PER_CLAIM = 50_000 ether;
    uint256 public constant MAX_CLAIMS = 333;
    uint256 public constant MAX_ALLOCATION = 16_650_000 ether; // 333 x 50,000
    uint256 public constant PRESALE_RESERVE = 50_000_000 ether;
    uint256 public constant UNALLOCATED_RESERVE = 33_350_000 ether; // 50M - 16.65M
    uint256 public constant REFERRAL_COMMISSION = 0.001 ether;
    uint256 public constant PROJECT_SHARE = 0.009 ether;

    IERC20 public immutable token;
    AethrionGenesisNFT public immutable nft;
    address public treasury;
    ReferralManager public referralManager; // address(0) until wired

    bool public claimsEnabled;
    bool public launched;

    uint256 public totalClaims;
    uint256 public totalAllocated; // tokens reserved by claims
    uint256 public totalReleased; // tokens actually released
    uint256 public totalRaised; // BNB received (claims x 0.01)
    uint256 public totalRecovered; // tokens recovered via recoverRemainder (cumulative)

    mapping(uint256 => bool) public consumed; // tokenId => claimed
    mapping(uint256 => address) public claimedBy; // tokenId => claimer
    mapping(uint256 => bool) public releasedForToken; // tokenId => released
    mapping(address => uint256) public reservedTokens; // buyer => reserved
    mapping(address => uint256) public releasedTokens; // buyer => released
    mapping(address => uint256[]) public claimedTokenIds; // buyer => tokenIds

    event ClaimsOpened();
    event ClaimsClosed();
    event Claim(address indexed buyer, uint256 indexed tokenId, address indexed referrer, uint256 tokens);
    event Launched(uint256 timestamp);
    event Release(address indexed buyer, uint256 indexed tokenId, uint256 tokens);
    event ReferralManagerSet(address indexed referralManager);
    event TreasurySet(address indexed treasury);
    event ProceedsWithdrawn(address indexed to, uint256 amount);
    event RemainderRecovered(address indexed to, uint256 amount);

    error ClaimsNotOpen();
    error NotGenesis();
    error NotNFTOwner();
    error AlreadyClaimed();
    error IncorrectPayment();
    error AllocationExceeded();
    error InsufficientReserve();
    error NotLaunched();
    error AlreadyLaunched();
    error ClaimsStillOpen();
    error AlreadyReleased();
    error NotClaimer();
    error NothingToRelease();
    error ReferralNotConfigured();
    error NotFunded();

    constructor(IERC20 _token, AethrionGenesisNFT _nft, address _treasury, address _referralManager)
        Ownable(msg.sender)
    {
        require(address(_token) != address(0), "GenesisPresale: zero token");
        require(address(_nft) != address(0), "GenesisPresale: zero NFT");
        require(_treasury != address(0), "GenesisPresale: zero treasury");
        token = _token;
        nft = _nft;
        treasury = _treasury;
        referralManager = ReferralManager(_referralManager);
    }

    /// @notice True once this contract holds the full 50M reserve.
    function isFunded() public view returns (bool) {
        return token.balanceOf(address(this)) >= PRESALE_RESERVE;
    }

    function remainingClaims() public view returns (uint256) {
        return MAX_CLAIMS - totalClaims;
    }

    function unallocatedReserve() public view returns (uint256) {
        return PRESALE_RESERVE - totalAllocated;
    }

    function isClaimed(uint256 tokenId) public view returns (bool) {
        return consumed[tokenId];
    }

    function setReferralManager(address _referralManager) external onlyOwner {
        require(_referralManager != address(0), "GenesisPresale: zero referral manager");
        referralManager = ReferralManager(_referralManager);
        emit ReferralManagerSet(_referralManager);
    }

    function setTreasury(address _treasury) external onlyOwner {
        require(_treasury != address(0), "GenesisPresale: zero treasury");
        treasury = _treasury;
        emit TreasurySet(_treasury);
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

    /// @notice Claim 50,000 tokens with one Genesis Pass NFT. The caller
    ///         must own the NFT; the NFT must be Genesis and unclaimed.
    ///         Exactly 0.01 BNB, no more, no less. Tokens are reserved,
    ///         not transferred: they release at launch.
    function claim(uint256 tokenId, address referrer)
        external
        payable
        nonReentrant
        whenNotPaused
        returns (address effectiveReferrer)
    {
        if (!claimsEnabled) revert ClaimsNotOpen();
        if (!nft.isGenesis(tokenId)) revert NotGenesis();
        if (nft.ownerOf(tokenId) != msg.sender) revert NotNFTOwner();
        if (consumed[tokenId]) revert AlreadyClaimed();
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
        consumed[tokenId] = true;
        claimedBy[tokenId] = msg.sender;
        claimedTokenIds[msg.sender].push(tokenId);
        totalClaims += 1;
        totalAllocated += TOKENS_PER_CLAIM;
        totalRaised += msg.value;
        reservedTokens[msg.sender] += TOKENS_PER_CLAIM;

        // Forward the commission to the referral manager, if any. The
        // remaining 0.009 BNB stays here as project proceeds.
        if (effectiveReferrer != address(0)) {
            referralManager.recordClaim{value: REFERRAL_COMMISSION}(msg.sender, effectiveReferrer);
        }

        emit Claim(msg.sender, tokenId, effectiveReferrer, TOKENS_PER_CLAIM);
    }

    /// @notice Authorise the official launch: 100% of confirmed
    ///         purchases become releasable. Owner only, once. Requires
    ///         the full 50M reserve to be funded first, and requires
    ///         claims to be closed: the intended order is open claims,
    ///         close claims, then launch, so no claim can land after
    ///         launch has been authorised. Launch still works when
    ///         claims were never opened (claimsEnabled starts false).
    ///         Decision D3 (28 Nov 2026): owner wallet only, no multisig;
    ///         launch activation is owner-authorised.
    function launch() external onlyOwner {
        if (launched) revert AlreadyLaunched();
        if (claimsEnabled) revert ClaimsStillOpen();
        if (!isFunded()) revert NotFunded();
        launched = true;
        emit Launched(block.timestamp);
    }

    /// @notice Release the 50,000 tokens for one claimed Genesis NFT.
    ///         Only the original claimer can release; the NFT may have
    ///         been transferred since, which does not move the release
    ///         right. Callable only after launch, once per token ID.
    ///         Not pausable by design: a pause must never trap purchased
    ///         tokens.
    function release(uint256 tokenId) external nonReentrant {
        if (!launched) revert NotLaunched();
        if (claimedBy[tokenId] != msg.sender) revert NotClaimer();
        if (releasedForToken[tokenId]) revert AlreadyReleased();

        releasedForToken[tokenId] = true;
        releasedTokens[msg.sender] += TOKENS_PER_CLAIM;
        totalReleased += TOKENS_PER_CLAIM;
        token.safeTransfer(msg.sender, TOKENS_PER_CLAIM);
        emit Release(msg.sender, tokenId, TOKENS_PER_CLAIM);
    }

    /// @notice Release every unreleased claim belonging to the caller.
    ///         Not pausable by design (see release()).
    function releaseAll() external nonReentrant {
        if (!launched) revert NotLaunched();
        uint256[] storage ids = claimedTokenIds[msg.sender];
        uint256 amount;
        for (uint256 i = 0; i < ids.length; i++) {
            uint256 tokenId = ids[i];
            if (!releasedForToken[tokenId]) {
                releasedForToken[tokenId] = true;
                amount += TOKENS_PER_CLAIM;
                emit Release(msg.sender, tokenId, TOKENS_PER_CLAIM);
            }
        }
        if (amount == 0) revert NothingToRelease();
        releasedTokens[msg.sender] += amount;
        totalReleased += amount;
        token.safeTransfer(msg.sender, amount);
    }

    /// @notice Send accumulated BNB project proceeds to the treasury.
    ///         Only the 0.009-per-claim project shares ever sit here:
    ///         referral commissions are forwarded to the ReferralManager
    ///         at claim time. Owner only. Non-reentrant (NFT-03).
    function withdrawProceeds() external onlyOwner nonReentrant {
        uint256 amount = address(this).balance;
        require(amount > 0, "GenesisPresale: nothing to withdraw");
        (bool ok,) = treasury.call{value: amount}("");
        require(ok, "GenesisPresale: withdraw failed");
        emit ProceedsWithdrawn(treasury, amount);
    }

    /// @notice Recover the never-allocated part of the reserve (at most
    ///         33,350,000 tokens, when all 333 claims are used) after
    ///         launch, for the separately authorised allocation decision.
    ///         Capped CUMULATIVELY at
    ///         PRESALE_RESERVE - totalAllocated: `totalRecovered`
    ///         tracks every recovery, so repeated calls can never drain
    ///         tokens already allocated to claims. Owner only.
    function recoverRemainder(address to, uint256 amount) external onlyOwner {
        if (!launched) revert NotLaunched();
        require(to != address(0), "GenesisPresale: zero recipient");
        uint256 remainder = PRESALE_RESERVE - totalAllocated - totalRecovered;
        if (amount > remainder) revert AllocationExceeded();
        if (amount > token.balanceOf(address(this))) revert InsufficientReserve();
        totalRecovered += amount;
        token.safeTransfer(to, amount);
        emit RemainderRecovered(to, amount);
    }
}
