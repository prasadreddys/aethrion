// SPDX-License-Identifier: MIT
// RETIRED v1 contract. Superseded by AethrionGenesisNFT.sol (50,000 NFTs).
// Not deployed in v5. Kept for the v1 test suite only. Do not change the
// constants below: the v1 tests assert them.
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC2981} from "@openzeppelin/contracts/token/common/ERC2981.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @title AETHRION Genesis NFT (Contract B)
/// @notice ERC-721 collection, maximum supply 7,777. Only the authorised
///         Mint Controller can mint. EIP-2981 royalty, 5% by default.
///         Token URIs are baseURI + tokenId + ".json"; metadata is pinned
///         to content-addressed storage (IPFS) at reveal time.
contract AethrionNFT is ERC721, ERC2981, Ownable {
    using Strings for uint256;

    uint256 public constant MAX_SUPPLY = 7777;
    uint96 public constant DEFAULT_ROYALTY_BPS = 500; // 5%
    uint96 public constant MAX_ROYALTY_BPS = 1000; // 10%

    uint256 public totalMinted;
    string private _baseTokenURI;
    address public mintController;

    event MintControllerSet(address indexed controller);
    event BaseURISet(string baseURI);
    event RoyaltySet(address indexed receiver, uint96 feeBps);

    error MaxSupplyReached();
    error NotMintController();

    modifier onlyMintController() {
        if (msg.sender != mintController) revert NotMintController();
        _;
    }

    constructor(address royaltyReceiver) ERC721("AETHRION Genesis", "AETHRION") Ownable(msg.sender) {
        require(royaltyReceiver != address(0), "AethrionNFT: zero royalty receiver");
        _setDefaultRoyalty(royaltyReceiver, DEFAULT_ROYALTY_BPS);
    }

    /// @notice Authorise (or replace) the Mint Controller. Owner only.
    function setMintController(address controller) external onlyOwner {
        require(controller != address(0), "AethrionNFT: zero controller");
        mintController = controller;
        emit MintControllerSet(controller);
    }

    /// @notice Mint `quantity` consecutive token IDs to `to`. Mint Controller only.
    function mint(address to, uint256 quantity) external onlyMintController returns (uint256[] memory tokenIds) {
        if (totalMinted + quantity > MAX_SUPPLY) revert MaxSupplyReached();
        tokenIds = new uint256[](quantity);
        for (uint256 i = 0; i < quantity; i++) {
            uint256 tokenId = ++totalMinted;
            _safeMint(to, tokenId);
            tokenIds[i] = tokenId;
        }
    }

    function setBaseURI(string calldata baseURI) external onlyOwner {
        _baseTokenURI = baseURI;
        emit BaseURISet(baseURI);
    }

    function setDefaultRoyalty(address receiver, uint96 feeBps) external onlyOwner {
        require(feeBps <= MAX_ROYALTY_BPS, "AethrionNFT: royalty too high");
        _setDefaultRoyalty(receiver, feeBps);
        emit RoyaltySet(receiver, feeBps);
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return string.concat(_baseTokenURI, tokenId.toString(), ".json");
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC2981)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
