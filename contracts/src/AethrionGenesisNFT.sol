// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC2981} from "@openzeppelin/contracts/token/common/ERC2981.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @title AETHRION Genesis NFT (Genesis collection)
/// @notice ERC-721 collection, maximum supply 50,000: exactly 333 Genesis
///         Pass NFTs (free, 1 per wallet) and 49,667 Standard NFTs
///         (0.002 BNB each). Maximum 25 NFTs per wallet COMBINED across
///         free and paid mints: one counter counts every mint, so the
///         v2 bug (separate free/paid counters allowing 26) cannot recur.
/// @dev Genesis status is permanent on-chain storage, not metadata: the
///      `_isGenesis` mapping is set at mint time and never changes, so a
///      token's Genesis status survives transfers and metadata edits.
///      Genesis token IDs are 1..333; Standard token IDs are 334..50,000.
///      The two supply sub-caps (333 + 49,667) sum exactly to MAX_SUPPLY,
///      so the total cap is enforced by construction; there is no separate
///      total-supply check.
///      Storage layout note: this OpenZeppelin version uses traditional
///      (non-namespaced) storage, and small variables pack: ERC721 slots
///      0-5, ERC2981 slots 6-7, Ownable `_owner` and Pausable `_paused`
///      share slot 8, ReentrancyGuard `_status` is slot 9, so
///      genesisMinted is storage slot 10 and standardMinted is slot 11.
///      The supply-cap test (GenesisNFT.t.sol) pins those two slots; do
///      not reorder the first two state variables without updating it.
contract AethrionGenesisNFT is ERC721, ERC2981, Ownable, Pausable, ReentrancyGuard {
    using Strings for uint256;

    uint256 public constant MAX_SUPPLY = 50_000;
    uint256 public constant GENESIS_SUPPLY = 333;
    uint256 public constant STANDARD_SUPPLY = 49_667;
    uint256 public constant MAX_PER_WALLET = 25;
    uint256 public constant FREE_PER_WALLET = 1;
    uint256 public constant PAID_PRICE = 0.002 ether;
    uint96 public constant DEFAULT_ROYALTY_BPS = 500; // 5%
    uint96 public constant MAX_ROYALTY_BPS = 1000; // 10%

    // NOTE: slot order pinned for tests (see contract doc above):
    // genesisMinted is slot 10, standardMinted is slot 11.
    uint256 public genesisMinted;
    uint256 public standardMinted;
    mapping(address => uint256) public mintedPerWallet; // free + paid combined
    mapping(address => uint256) public freeClaimed; // 0 or 1
    mapping(uint256 => bool) private _isGenesis;

    bool public mintingEnabled;
    bool public mintClosed;
    address public treasury;
    address public minter;
    string private _baseTokenURI;

    event MintingEnabled();
    event MintingClosed();
    event FreeMint(address indexed minter, uint256 indexed tokenId);
    event PaidMint(address indexed minter, uint256 quantity, uint256 indexed firstTokenId);
    event ControllerMint(address indexed to, uint256 quantity, bool genesis, uint256 indexed firstTokenId);
    event MinterSet(address indexed minter);
    event TreasurySet(address indexed treasury);
    event BaseURISet(string baseURI);
    event RoyaltySet(address indexed receiver, uint96 feeBps);
    event ProceedsWithdrawn(address indexed to, uint256 amount);

    error MintingNotEnabled();
    error MintingAlreadyClosed();
    error FreeAlreadyClaimed();
    error GenesisSupplyExhausted();
    error StandardSupplyExhausted();
    error WalletLimitExceeded();
    error IncorrectPayment();
    error InvalidQuantity();
    error NotMinter();

    modifier onlyMinter() {
        if (msg.sender != minter) revert NotMinter();
        _;
    }

    constructor(address royaltyReceiver, address _treasury)
        ERC721("AETHRION Genesis", "AETHRION")
        Ownable(msg.sender)
    {
        require(royaltyReceiver != address(0), "AethrionGenesisNFT: zero royalty receiver");
        require(_treasury != address(0), "AethrionGenesisNFT: zero treasury");
        _setDefaultRoyalty(royaltyReceiver, DEFAULT_ROYALTY_BPS);
        treasury = _treasury;
    }

    /// @notice True when `tokenId` is a Genesis Pass. Genesis status is
    ///         recorded in storage at mint time and never changes. Returns
    ///         false for unminted token IDs.
    function isGenesis(uint256 tokenId) public view returns (bool) {
        return _isGenesis[tokenId];
    }

    function totalMinted() public view returns (uint256) {
        return genesisMinted + standardMinted;
    }

    function remainingGenesis() public view returns (uint256) {
        return GENESIS_SUPPLY - genesisMinted;
    }

    function remainingStandard() public view returns (uint256) {
        return STANDARD_SUPPLY - standardMinted;
    }

    function remainingSupply() public view returns (uint256) {
        return MAX_SUPPLY - totalMinted();
    }

    function enableMinting() external onlyOwner {
        if (mintClosed) revert MintingAlreadyClosed();
        mintingEnabled = true;
        emit MintingEnabled();
    }

    /// @notice Close minting permanently. Terminal: minting cannot be
    ///         re-enabled after this.
    function closeMinting() external onlyOwner {
        if (mintClosed) revert MintingAlreadyClosed();
        mintingEnabled = false;
        mintClosed = true;
        emit MintingClosed();
    }

    function setMinter(address _minter) external onlyOwner {
        require(_minter != address(0), "AethrionGenesisNFT: zero minter");
        minter = _minter;
        emit MinterSet(_minter);
    }

    function setTreasury(address _treasury) external onlyOwner {
        require(_treasury != address(0), "AethrionGenesisNFT: zero treasury");
        treasury = _treasury;
        emit TreasurySet(_treasury);
    }

    function setBaseURI(string calldata baseURI) external onlyOwner {
        _baseTokenURI = baseURI;
        emit BaseURISet(baseURI);
    }

    function setDefaultRoyalty(address receiver, uint96 feeBps) external onlyOwner {
        require(feeBps <= MAX_ROYALTY_BPS, "AethrionGenesisNFT: royalty too high");
        _setDefaultRoyalty(receiver, feeBps);
        emit RoyaltySet(receiver, feeBps);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    /// @notice Claim the single free Genesis Pass (0 BNB). One per wallet.
    ///         Also counts toward the combined 25-per-wallet cap: a wallet
    ///         that already paid-minted 25 cannot free-mint.
    function freeMint() external nonReentrant whenNotPaused returns (uint256 tokenId) {
        if (!mintingEnabled) revert MintingNotEnabled();
        if (freeClaimed[msg.sender] >= FREE_PER_WALLET) revert FreeAlreadyClaimed();
        if (mintedPerWallet[msg.sender] >= MAX_PER_WALLET) revert WalletLimitExceeded();
        if (genesisMinted >= GENESIS_SUPPLY) revert GenesisSupplyExhausted();

        freeClaimed[msg.sender] = 1;
        tokenId = _mintOne(msg.sender, true);
        emit FreeMint(msg.sender, tokenId);
    }

    /// @notice Mint `quantity` Standard NFTs at exactly 0.002 BNB each.
    function paidMint(uint256 quantity)
        external
        payable
        nonReentrant
        whenNotPaused
        returns (uint256 firstTokenId)
    {
        if (!mintingEnabled) revert MintingNotEnabled();
        if (quantity == 0) revert InvalidQuantity();
        if (msg.value != PAID_PRICE * quantity) revert IncorrectPayment();
        if (mintedPerWallet[msg.sender] + quantity > MAX_PER_WALLET) revert WalletLimitExceeded();
        if (standardMinted + quantity > STANDARD_SUPPLY) revert StandardSupplyExhausted();

        firstTokenId = _mintMany(msg.sender, quantity, false)[0];
        emit PaidMint(msg.sender, quantity, firstTokenId);
    }

    /// @notice Mint `quantity` tokens to `to` as Genesis (`genesis` true)
    ///         or Standard. Authorised minter only (a controller contract
    ///         or an owner-approved minter). Enforces the same supply caps
    ///         and the combined per-wallet cap as the public mint
    ///         functions; it does not touch the free-mint allowance, which
    ///         is a user-facing rule only.
    function mint(address to, uint256 quantity, bool genesis)
        external
        onlyMinter
        nonReentrant
        whenNotPaused
        returns (uint256[] memory tokenIds)
    {
        if (!mintingEnabled) revert MintingNotEnabled();
        if (quantity == 0) revert InvalidQuantity();
        if (mintedPerWallet[to] + quantity > MAX_PER_WALLET) revert WalletLimitExceeded();
        if (genesis) {
            if (genesisMinted + quantity > GENESIS_SUPPLY) revert GenesisSupplyExhausted();
        } else {
            if (standardMinted + quantity > STANDARD_SUPPLY) revert StandardSupplyExhausted();
        }
        tokenIds = _mintMany(to, quantity, genesis);
        emit ControllerMint(to, quantity, genesis, tokenIds[0]);
    }

    /// @notice Send accumulated BNB proceeds to the treasury. Owner only.
    function withdrawProceeds() external onlyOwner {
        uint256 amount = address(this).balance;
        require(amount > 0, "AethrionGenesisNFT: nothing to withdraw");
        (bool ok,) = treasury.call{value: amount}("");
        require(ok, "AethrionGenesisNFT: withdraw failed");
        emit ProceedsWithdrawn(treasury, amount);
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return string.concat(_baseTokenURI, tokenId.toString(), ".json");
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC2981) returns (bool) {
        return super.supportsInterface(interfaceId);
    }

    function _mintOne(address to, bool genesis) internal returns (uint256 tokenId) {
        if (genesis) {
            tokenId = ++genesisMinted; // Genesis IDs: 1..333
        } else {
            tokenId = GENESIS_SUPPLY + (++standardMinted); // Standard IDs: 334..50,000
        }
        mintedPerWallet[to] += 1;
        _isGenesis[tokenId] = genesis;
        _safeMint(to, tokenId);
    }

    function _mintMany(address to, uint256 quantity, bool genesis) internal returns (uint256[] memory tokenIds) {
        tokenIds = new uint256[](quantity);
        for (uint256 i = 0; i < quantity; i++) {
            tokenIds[i] = _mintOne(to, genesis);
        }
    }
}
