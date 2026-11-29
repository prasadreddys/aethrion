// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {AethrionToken} from "../src/AethrionToken.sol";
import {AethrionGenesisNFT} from "../src/AethrionGenesisNFT.sol";
import {GenesisPresale} from "../src/GenesisPresale.sol";
import {PublicSale} from "../src/PublicSale.sol";
import {ReferralManager} from "../src/ReferralManager.sol";

/// @notice Shared deployment for the Genesis test files (spec §10).
///         The test contract is the deployer and starts holding the full
///         1B token supply, which it then allocates to the Genesis
///         modules. Existing v2 contracts are NOT deployed here.
contract GenesisTestBase is Test {
    AethrionToken public token;
    AethrionGenesisNFT public nft;
    GenesisPresale public presale;
    PublicSale public publicSale;
    ReferralManager public referrals;

    address public royaltyReceiver = makeAddr("royalty");
    address public treasury = makeAddr("treasury");
    address public alice = makeAddr("alice");
    address public bob = makeAddr("bob");
    address public carol = makeAddr("carol");
    address public dave = makeAddr("dave");

    function deployGenesisStack() internal {
        token = new AethrionToken(address(this));
        nft = new AethrionGenesisNFT(royaltyReceiver, treasury);
        referrals = new ReferralManager();
        presale = new GenesisPresale(token, nft, treasury, address(referrals));
        publicSale = new PublicSale(token, nft, treasury, address(referrals));
        referrals.setPresale(address(presale));
        referrals.setPublicSale(address(publicSale));

        // Fund the presale with the full 50M reserve and the public
        // sale with its full 33.35M reserve.
        token.transfer(address(presale), 50_000_000 ether);
        token.transfer(address(publicSale), 33_350_000 ether);

        nft.enableMinting();
        presale.openClaims();
        // Public sale claims stay closed by default: each test opens
        // them (and sets a priority window) explicitly.
    }

    function mintFreeAs(address user) internal returns (uint256 tokenId) {
        vm.prank(user);
        tokenId = nft.freeMint();
    }

    function mintPaidAs(address user, uint256 qty) internal returns (uint256 firstTokenId) {
        vm.deal(user, 100 ether);
        vm.prank(user);
        firstTokenId = nft.paidMint{value: 0.002 ether * qty}(qty);
    }

    /// @notice Mint `qty` Genesis Passes to `user` via the authorised
    ///         minter path (the test contract is set as minter). Used
    ///         where a single wallet must hold several Genesis NFTs,
    ///         which the 1-free-per-wallet rule forbids via freeMint.
    function mintGenesisAsMinter(address user, uint256 qty) internal returns (uint256[] memory tokenIds) {
        nft.setMinter(address(this));
        tokenIds = nft.mint(user, qty, true);
    }

    function claimAs(address user, uint256 tokenId) internal returns (address effectiveReferrer) {
        vm.deal(user, 100 ether);
        vm.prank(user);
        effectiveReferrer = presale.claim{value: 0.01 ether}(tokenId, address(0));
    }

    function claimWithReferrerAs(address user, uint256 tokenId, address referrer) internal {
        vm.deal(user, 100 ether);
        vm.prank(user);
        presale.claim{value: 0.01 ether}(tokenId, referrer);
    }

    function claimPublicAs(address user, uint256 tokenId) internal returns (address effectiveReferrer) {
        vm.deal(user, 100 ether);
        vm.prank(user);
        effectiveReferrer = publicSale.claim{value: 0.015 ether}(tokenId, address(0));
    }

    function claimPublicWithReferrerAs(address user, uint256 tokenId, address referrer) internal {
        vm.deal(user, 100 ether);
        vm.prank(user);
        publicSale.claim{value: 0.015 ether}(tokenId, referrer);
    }
}
