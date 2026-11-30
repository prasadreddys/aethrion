// SPDX-License-Identifier: MIT
// RETIRED v1 contract. The live minting path is AethrionGenesisNFT plus
// the frontend, not this controller. Not deployed in v5. Kept for the v1
// test suite only. Do not change the constants below: the v1 tests assert them.
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {AethrionNFT} from "./AethrionNFT.sol";
import {RewardDistributor} from "./RewardDistributor.sol";

/// @title NFT Mint Controller (Contract C)
/// @notice Free mint: 222 total, 1 per wallet, 0 BNB. Paid mint: 7,555 total,
///         0.002 BNB each, max 25 per wallet. Free and paid counters are
///         tracked independently. Every mint, free or paid, earns the same
///         25,000 token reward, distributed atomically via the Reward
///         Distributor: a failed reward reverts the mint.
/// @dev Minting can only be enabled once the Reward Distributor holds the full
///      200M token reserve. BNB proceeds go to the treasury address.
contract MintController is Ownable, Pausable, ReentrancyGuard {
    uint256 public constant FREE_SUPPLY = 222;
    uint256 public constant PAID_SUPPLY = 7555;
    uint256 public constant FREE_PER_WALLET = 1;
    uint256 public constant PAID_PER_WALLET = 25;
    uint256 public constant PAID_PRICE = 0.002 ether;
    uint256 public constant FREE_REWARD = 25_000 ether;
    uint256 public constant PAID_REWARD = 25_000 ether;

    AethrionNFT public immutable nft;
    RewardDistributor public immutable distributor;
    IERC20 public immutable token;
    address public treasury;

    uint256 public freeMinted;
    uint256 public paidMinted;
    bool public mintingEnabled;
    /// @notice True once the owner closes minting. Terminal: enableMinting
    ///         reverts after this is set, and the Reward Distributor only
    ///         allows reserve recovery once this is true.
    bool public mintClosed;

    mapping(address => uint256) public freeClaimed; // 0 or 1
    mapping(address => uint256) public paidClaimed;

    event MintingEnabled();
    event MintingClosed();
    event FreeMint(address indexed minter, uint256 indexed tokenId);
    event PaidMint(address indexed minter, uint256 quantity, uint256 indexed firstTokenId);
    event TreasurySet(address indexed treasury);
    event ProceedsWithdrawn(address indexed to, uint256 amount);

    error MintingNotEnabled();
    error FreeAlreadyClaimed();
    error FreeSupplyExhausted();
    error PaidSupplyExhausted();
    error PaidLimitExceeded();
    error IncorrectPayment();
    error InvalidQuantity();

    constructor(AethrionNFT _nft, RewardDistributor _distributor, IERC20 _token, address _treasury)
        Ownable(msg.sender)
    {
        require(address(_nft) != address(0), "MintController: zero NFT");
        require(address(_distributor) != address(0), "MintController: zero distributor");
        require(address(_token) != address(0), "MintController: zero token");
        require(_treasury != address(0), "MintController: zero treasury");
        nft = _nft;
        distributor = _distributor;
        token = _token;
        treasury = _treasury;
    }

    /// @notice Enable minting. Only possible once the distributor holds the
    ///         full 200M reward reserve. One-way gate for the launch check.
    ///         Reverts once minting has been closed.
    function enableMinting() external onlyOwner {
        require(!mintClosed, "MintController: minting closed");
        require(distributor.isFunded(), "MintController: reward reserve not funded");
        mintingEnabled = true;
        emit MintingEnabled();
    }

    /// @notice Close minting permanently. Owner only, callable once.
    ///         Disables both free and paid mints and is the signal the
    ///         Reward Distributor reads before any reserve recovery is
    ///         allowed. Closing is the decision that ends the mint; it
    ///         cannot be undone, and minting cannot be re-enabled after it.
    function closeMinting() external onlyOwner {
        require(!mintClosed, "MintController: already closed");
        mintingEnabled = false;
        mintClosed = true;
        emit MintingClosed();
    }

    function setTreasury(address _treasury) external onlyOwner {
        require(_treasury != address(0), "MintController: zero treasury");
        treasury = _treasury;
        emit TreasurySet(_treasury);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    /// @notice Claim the single free NFT (0 BNB) and receive 25,000 tokens.
    function freeMint() external nonReentrant whenNotPaused returns (uint256 tokenId) {
        if (!mintingEnabled) revert MintingNotEnabled();
        if (freeClaimed[msg.sender] >= FREE_PER_WALLET) revert FreeAlreadyClaimed();
        if (freeMinted >= FREE_SUPPLY) revert FreeSupplyExhausted();

        freeClaimed[msg.sender] = 1;
        freeMinted += 1;

        uint256[] memory ids = nft.mint(msg.sender, 1);
        tokenId = ids[0];
        // Atomic reward: a failed transfer reverts the whole mint.
        distributor.distribute(msg.sender, FREE_REWARD);

        emit FreeMint(msg.sender, tokenId);
    }

    /// @notice Mint `quantity` paid NFTs at exactly 0.002 BNB each.
    function paidMint(uint256 quantity) external payable nonReentrant whenNotPaused returns (uint256 firstTokenId) {
        if (!mintingEnabled) revert MintingNotEnabled();
        if (quantity == 0) revert InvalidQuantity();
        if (msg.value != PAID_PRICE * quantity) revert IncorrectPayment();
        if (paidClaimed[msg.sender] + quantity > PAID_PER_WALLET) revert PaidLimitExceeded();
        if (paidMinted + quantity > PAID_SUPPLY) revert PaidSupplyExhausted();

        paidClaimed[msg.sender] += quantity;
        paidMinted += quantity;

        uint256[] memory ids = nft.mint(msg.sender, quantity);
        firstTokenId = ids[0];
        distributor.distribute(msg.sender, PAID_REWARD * quantity);

        emit PaidMint(msg.sender, quantity, firstTokenId);
    }

    /// @notice Send accumulated BNB proceeds to the treasury. Owner only.
    function withdrawProceeds() external onlyOwner {
        uint256 amount = address(this).balance;
        require(amount > 0, "MintController: nothing to withdraw");
        (bool ok,) = treasury.call{value: amount}("");
        require(ok, "MintController: withdraw failed");
        emit ProceedsWithdrawn(treasury, amount);
    }

    function remainingFree() external view returns (uint256) {
        return FREE_SUPPLY - freeMinted;
    }

    function remainingPaid() external view returns (uint256) {
        return PAID_SUPPLY - paidMinted;
    }
}
