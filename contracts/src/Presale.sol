// SPDX-License-Identifier: MIT
// RETIRED v1 contract (old presale: 150M allocation, unit sales).
// Superseded by GenesisPresale.sol + PublicSale.sol. Not deployed in v5.
// Kept for the v1 test suite only.
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title Token Presale (Contract E)
/// @notice Fixed-price presale, independent of the mint contract.
///         Price: 30,000 tokens per 0.002 BNB (early-bird rate: the mint
///         reward is 25,000 tokens per identity, so the presale is the
///         cheapest way to acquire tokens before minting opens).
///         Minimum purchase 30,000 tokens; purchases in multiples of 30,000
///         only. Allocation cap 150,000,000 tokens; maximum proceeds 10 BNB.
///         The presale allocation is separate from the 200M reward reserve:
///         the same tokens are never sold and distributed twice.
contract Presale is Ownable, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant UNIT_PRICE = 0.002 ether; // BNB per 30,000 tokens
    uint256 public constant UNIT_TOKENS = 30_000 ether; // tokens per unit
    uint256 public constant ALLOCATION = 150_000_000 ether;
    uint256 public constant MAX_PROCEEDS = 10 ether;

    IERC20 public immutable token;
    address public treasury;

    uint256 public startTime;
    uint256 public endTime;
    uint256 public totalSold;
    uint256 public totalRaised;

    mapping(address => uint256) public purchased;

    event PresaleWindowSet(uint256 startTime, uint256 endTime);
    event TokensPurchased(address indexed buyer, uint256 bnbPaid, uint256 tokensBought);
    event ProceedsWithdrawn(address indexed to, uint256 amount);
    event TreasurySet(address indexed treasury);

    error PresaleNotOpen();
    error InvalidAmount();
    error AllocationExceeded();
    error InvalidWindow();

    constructor(IERC20 _token, address _treasury, uint256 _startTime, uint256 _endTime) Ownable(msg.sender) {
        require(address(_token) != address(0), "Presale: zero token");
        require(_treasury != address(0), "Presale: zero treasury");
        if (_endTime <= _startTime) revert InvalidWindow();
        token = _token;
        treasury = _treasury;
        startTime = _startTime;
        endTime = _endTime;
    }

    function setWindow(uint256 _startTime, uint256 _endTime) external onlyOwner {
        if (_endTime <= _startTime) revert InvalidWindow();
        startTime = _startTime;
        endTime = _endTime;
        emit PresaleWindowSet(_startTime, _endTime);
    }

    function setTreasury(address _treasury) external onlyOwner {
        require(_treasury != address(0), "Presale: zero treasury");
        treasury = _treasury;
        emit TreasurySet(_treasury);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function isOpen() public view returns (bool) {
        return !paused() && block.timestamp >= startTime && block.timestamp <= endTime;
    }

    /// @notice Buy tokens at the fixed rate. msg.value must be a whole
    ///         multiple of 0.002 BNB (minimum one unit = 30,000 tokens).
    function buy() external payable nonReentrant whenNotPaused {
        if (!isOpen()) revert PresaleNotOpen();
        if (msg.value == 0 || msg.value % UNIT_PRICE != 0) revert InvalidAmount();

        uint256 units = msg.value / UNIT_PRICE;
        uint256 tokens = units * UNIT_TOKENS;
        if (totalSold + tokens > ALLOCATION) revert AllocationExceeded();

        totalSold += tokens;
        totalRaised += msg.value;
        purchased[msg.sender] += tokens;

        token.safeTransfer(msg.sender, tokens);
        emit TokensPurchased(msg.sender, msg.value, tokens);
    }

    /// @notice Send accumulated BNB proceeds to the treasury. Owner only.
    function withdrawProceeds() external onlyOwner {
        uint256 amount = address(this).balance;
        require(amount > 0, "Presale: nothing to withdraw");
        (bool ok,) = treasury.call{value: amount}("");
        require(ok, "Presale: withdraw failed");
        emit ProceedsWithdrawn(treasury, amount);
    }

    function remainingAllocation() external view returns (uint256) {
        return ALLOCATION - totalSold;
    }
}
