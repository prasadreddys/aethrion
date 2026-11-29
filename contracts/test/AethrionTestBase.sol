// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {AethrionToken} from "../src/AethrionToken.sol";
import {AethrionNFT} from "../src/AethrionNFT.sol";
import {MintController} from "../src/MintController.sol";
import {RewardDistributor} from "../src/RewardDistributor.sol";
import {Presale} from "../src/Presale.sol";
import {Marketplace} from "../src/Marketplace.sol";
import {VestingTreasury} from "../src/VestingTreasury.sol";

/// @notice Shared deployment for every AETHRION test file.
///         The test contract is the deployer and starts holding the full
///         1B token supply, which it then allocates to each module.
contract AethrionTestBase is Test {
    AethrionToken public token;
    AethrionNFT public nft;
    MintController public controller;
    RewardDistributor public distributor;
    Presale public presale;
    Marketplace public marketplace;
    VestingTreasury public vesting;

    address public royaltyReceiver = makeAddr("royalty");
    address public treasury = makeAddr("treasury");
    address public feeRecipient = makeAddr("fees");
    address public alice = makeAddr("alice");
    address public bob = makeAddr("bob");

    uint256 public constant PRESALE_START = 1_000_000;
    uint256 public constant PRESALE_END = 2_000_000;

    function deployStack() internal {
        token = new AethrionToken(address(this));
        nft = new AethrionNFT(royaltyReceiver);
        distributor = new RewardDistributor(token);
        controller = new MintController(nft, distributor, token, treasury);
        nft.setMintController(address(controller));
        distributor.setMintController(address(controller));
        presale = new Presale(token, treasury, PRESALE_START, PRESALE_END);
        marketplace = new Marketplace(nft, feeRecipient);
        vesting = new VestingTreasury(token);

        // Fund the modules exactly per the published allocation.
        token.transfer(address(distributor), 200_000_000 ether); // reward reserve
        token.transfer(address(presale), 150_000_000 ether); // presale allocation
    }

    function enableMinting() internal {
        controller.enableMinting();
    }

    function mintFreeAs(address user) internal returns (uint256 tokenId) {
        vm.prank(user);
        tokenId = controller.freeMint();
    }

    function mintPaidAs(address user, uint256 qty) internal returns (uint256 firstTokenId) {
        vm.deal(user, 100 ether);
        vm.prank(user);
        firstTokenId = controller.paidMint{value: 0.002 ether * qty}(qty);
    }
}
