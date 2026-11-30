// SPDX-License-Identifier: MIT
// RETIRED v1 contract. Minting pays no token rewards in the Genesis spec.
// The live community rewards design is in
// docs/AETHRION-2.0-Community-Rewards-Design.md; its distributor contract is
// Phase 2, not shipped. Not deployed in v5. Kept for the v1 test suite only.
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @notice Minimal read of the Mint Controller's close flag. Defined at
///         file level so this contract never imports MintController
///         (MintController imports this contract).
interface IMintClosed {
    function mintClosed() external view returns (bool);
}

/// @title Reward Distributor (Contract D)
/// @notice Holds the 200,000,000 token reward reserve and distributes
///         25,000 tokens per mint, free or paid.
///         Only the authorised Mint Controller can trigger a distribution.
///         Total distributions can never exceed the 200M reserve, and the
///         reserve must be funded before minting is enabled (enforced by
///         the Mint Controller's enableMinting gate).
/// @dev Reserve recovery (audit fix, 25 Nov 2026): recoverReserve is capped
///      at the genuinely unused remainder (REWARD_RESERVE - totalDistributed)
///      and is only callable after the Mint Controller has closed minting
///      (MintController.mintClosed). The distributor reads that flag from
///      the controller it is wired to, so recovery can never drain rewards
///      that are still owed to live minters, and closing minting is the
///      single irreversible decision that ends the mint.
contract RewardDistributor is Ownable {
    using SafeERC20 for IERC20;

    uint256 public constant REWARD_RESERVE = 200_000_000 ether;

    IERC20 public immutable token;
    address public mintController;
    uint256 public totalDistributed;

    event MintControllerSet(address indexed controller);
    event RewardDistributed(address indexed to, uint256 amount, uint256 totalDistributed);
    event ReserveRecovered(address indexed to, uint256 amount);

    error NotMintController();
    error ReserveExceeded();
    error InsufficientReserve();
    error MintNotClosed();
    error RecoveryExceedsRemainder();

    modifier onlyMintController() {
        if (msg.sender != mintController) revert NotMintController();
        _;
    }

    constructor(IERC20 _token) Ownable(msg.sender) {
        require(address(_token) != address(0), "RewardDistributor: zero token");
        token = _token;
    }

    function setMintController(address controller) external onlyOwner {
        require(controller != address(0), "RewardDistributor: zero controller");
        mintController = controller;
        emit MintControllerSet(controller);
    }

    /// @notice True once this contract holds the full 200M reserve.
    function isFunded() external view returns (bool) {
        return token.balanceOf(address(this)) >= REWARD_RESERVE;
    }

    /// @notice Distribute `amount` tokens to `to`. Mint Controller only.
    ///         Reverts if the reserve cap or the held balance is exceeded,
    ///         which reverts the calling mint atomically.
    function distribute(address to, uint256 amount) external onlyMintController {
        if (totalDistributed + amount > REWARD_RESERVE) revert ReserveExceeded();
        if (token.balanceOf(address(this)) < amount) revert InsufficientReserve();
        totalDistributed += amount;
        token.safeTransfer(to, amount);
        emit RewardDistributed(to, amount, totalDistributed);
    }

    /// @notice Owner-only recovery of the genuinely unused reserve
    ///         remainder, and only after minting has closed.
    ///         Cap: amount may never exceed REWARD_RESERVE - totalDistributed,
    ///         so tokens already owed to minters (or already distributed)
    ///         can never be recovered. Timing: the Mint Controller must
    ///         report mintClosed() == true; closing minting is the single
    ///         irreversible decision that ends the mint, and recovery is
    ///         impossible while minting is live or before it ever started.
    ///         The expected remainder at full sell-out is 5,575,000 tokens.
    function recoverReserve(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "RewardDistributor: zero recipient");
        if (mintController == address(0) || !IMintClosed(mintController).mintClosed()) {
            revert MintNotClosed();
        }
        uint256 remainder = REWARD_RESERVE - totalDistributed;
        if (amount > remainder) revert RecoveryExceedsRemainder();
        if (amount > token.balanceOf(address(this))) revert InsufficientReserve();
        token.safeTransfer(to, amount);
        emit ReserveRecovered(to, amount);
    }
}
