// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {GenesisTestBase} from "./GenesisTestBase.sol";
import {Marketplace} from "../src/Marketplace.sol";
import {AethrionGenesisNFT} from "../src/AethrionGenesisNFT.sol";

/// @notice Handler for the Marketplace invariant tests. The fuzzer calls
///         these functions with random inputs; each one acts as a random
///         actor on a random token. Reverts are swallowed (try/catch) so
///         the fuzzer keeps exploring instead of treating a revert as a
///         failure. Actors start with 10,000 BNB each, so they effectively
///         never run out (prices and offers are bounded to 5 BNB).
contract MarketplaceHandler is Test {
    Marketplace public marketplace;
    AethrionGenesisNFT public nft;
    address public owner;
    address[] public actors;
    uint256[] public tokenIds;

    constructor(
        Marketplace _marketplace,
        AethrionGenesisNFT _nft,
        address _owner,
        address[] memory _actors,
        uint256[] memory _tokenIds
    ) {
        marketplace = _marketplace;
        nft = _nft;
        owner = _owner;
        actors = _actors;
        tokenIds = _tokenIds;
    }

    function _actor(uint256 seed) internal view returns (address) {
        return actors[seed % actors.length];
    }

    function _token(uint256 seed) internal view returns (uint256) {
        return tokenIds[seed % tokenIds.length];
    }

    /// @notice Sum of the amounts of all ACTIVE offers across every
    ///         (tokenId, offerer) pair the handler can reach. Used by
    ///         invariant (ii). Every offer the handler can create is on
    ///         one of the fixed tokenIds by one of the fixed actors, so
    ///         this enumeration is complete.
    function sumActiveOffers() public view returns (uint256 sum) {
        for (uint256 i = 0; i < tokenIds.length; i++) {
            for (uint256 j = 0; j < actors.length; j++) {
                (, uint256 amount,, bool active) = marketplace.offers(tokenIds[i], actors[j]);
                if (active) sum += amount;
            }
        }
    }

    function list(uint256 actorSeed, uint256 tokenSeed, uint256 price) public {
        address actor = _actor(actorSeed);
        uint256 tokenId = _token(tokenSeed);
        price = bound(price, 0.01 ether, 5 ether);
        vm.prank(actor);
        try marketplace.list(tokenId, price) {} catch {}
    }

    function cancelListing(uint256 actorSeed, uint256 tokenSeed) public {
        address actor = _actor(actorSeed);
        uint256 tokenId = _token(tokenSeed);
        vm.prank(actor);
        try marketplace.cancel(tokenId) {} catch {}
    }

    function updatePrice(uint256 actorSeed, uint256 tokenSeed, uint256 newPrice) public {
        address actor = _actor(actorSeed);
        uint256 tokenId = _token(tokenSeed);
        newPrice = bound(newPrice, 0.01 ether, 5 ether);
        vm.prank(actor);
        try marketplace.updatePrice(tokenId, newPrice) {} catch {}
    }

    function buy(uint256 actorSeed, uint256 tokenSeed) public {
        address actor = _actor(actorSeed);
        uint256 tokenId = _token(tokenSeed);
        (, uint256 price, bool active) = marketplace.listings(tokenId);
        if (!active) return;
        vm.prank(actor);
        try marketplace.buy{value: price}(tokenId) {} catch {}
    }

    function makeOffer(uint256 actorSeed, uint256 tokenSeed, uint256 amount, uint256 duration) public {
        address actor = _actor(actorSeed);
        uint256 tokenId = _token(tokenSeed);
        amount = bound(amount, 0.01 ether, 5 ether);
        duration = bound(duration, 1 hours, 7 days);
        vm.prank(actor);
        try marketplace.makeOffer{value: amount}(tokenId, duration) {} catch {}
    }

    function acceptOffer(uint256 actorSeed, uint256 tokenSeed, uint256 offererSeed) public {
        address actor = _actor(actorSeed);
        uint256 tokenId = _token(tokenSeed);
        address offerer = _actor(offererSeed);
        vm.prank(actor);
        try marketplace.acceptOffer(tokenId, offerer) {} catch {}
    }

    function cancelOffer(uint256 actorSeed, uint256 tokenSeed) public {
        address actor = _actor(actorSeed);
        uint256 tokenId = _token(tokenSeed);
        vm.prank(actor);
        try marketplace.cancelOffer(tokenId) {} catch {}
    }

    function withdraw(uint256 actorSeed) public {
        address actor = _actor(actorSeed);
        vm.prank(actor);
        try marketplace.withdraw() {} catch {}
    }

    function rescueStuckBNB() public {
        vm.prank(owner);
        try marketplace.rescueStuckBNB() {} catch {}
    }

    /// @notice Advance time so offers expire and the expired-offer
    ///         replacement path is exercised.
    function warp(uint256 seconds_) public {
        seconds_ = bound(seconds_, 0, 30 days);
        vm.warp(block.timestamp + seconds_);
    }
}

/// @notice Marketplace invariant tests (audit follow-up, 30 Nov 2026).
contract MarketplaceInvariantTest is GenesisTestBase {
    Marketplace public marketplace;
    MarketplaceHandler public handler;

    // The test contract is the Marketplace owner, so it must be able
    // to receive ETH for rescueStuckBNB tests.
    receive() external payable {}

    function setUp() public {
        deployGenesisStack();
        marketplace = new Marketplace(nft, makeAddr("marketplace-fees"));
        marketplace.setMintClosed();
        marketplace.setPresaleClosed();
        marketplace.activate();

        // Four actors; three of them hold one Genesis Pass each.
        address[] memory actors = new address[](4);
        actors[0] = alice;
        actors[1] = bob;
        actors[2] = carol;
        actors[3] = dave;
        uint256[] memory ids = new uint256[](3);
        ids[0] = mintFreeAs(alice);
        ids[1] = mintFreeAs(bob);
        ids[2] = mintFreeAs(carol);
        for (uint256 i = 0; i < actors.length; i++) {
            vm.deal(actors[i], 10_000 ether);
        }
        handler = new MarketplaceHandler(marketplace, nft, address(this), actors, ids);
        targetContract(address(handler));
    }

    /// @notice (i) The Marketplace always holds enough BNB to cover all
    ///         escrowed offers plus all pending withdrawals. Force-sent
    ///         BNB only increases the balance, and rescueStuckBNB only
    ///         removes the excess above what is owed, so both preserve
    ///         this.
    function invariant_balanceCoversObligations() public view {
        assertGe(
            address(marketplace).balance,
            marketplace.totalEscrowed() + marketplace.totalPendingWithdrawals()
        );
    }

    /// @notice (ii) totalEscrowed equals the sum of the amounts of all
    ///         active offers.
    function invariant_escrowedEqualsActiveOffers() public view {
        assertEq(marketplace.totalEscrowed(), handler.sumActiveOffers());
    }
}
