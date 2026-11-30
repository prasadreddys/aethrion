// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {GenesisTestBase} from "./GenesisTestBase.sol";
import {GenesisPresale} from "../src/GenesisPresale.sol";
import {PublicSale} from "../src/PublicSale.sol";
import {ReferralManager} from "../src/ReferralManager.sol";

/// @notice Handler for the ReferralManager invariant test. The fuzzer
///         calls these functions with random inputs; each one acts as a
///         random actor. Reverts are swallowed (try/catch) so the fuzzer
///         keeps exploring. Actors start with 10,000 BNB each. The
///         public sale is opened WITHOUT a priority window, so any actor
///         can claim with tokenId 0; the presale claims use each actor's
///         own Genesis Pass. The sale contracts are stored as state
///         (not read through a getter at call time) so vm.prank applies
///         to the claim call itself.
contract ReferralManagerHandler is Test {
    GenesisPresale public presale;
    PublicSale public publicSale;
    ReferralManager public referrals;
    address public owner;
    address[] public actors;
    uint256[] public passIds;

    constructor(
        GenesisPresale _presale,
        PublicSale _publicSale,
        ReferralManager _referrals,
        address _owner,
        address[] memory _actors,
        uint256[] memory _passIds
    ) {
        presale = _presale;
        publicSale = _publicSale;
        referrals = _referrals;
        owner = _owner;
        actors = _actors;
        passIds = _passIds;
    }

    function _actor(uint256 seed) internal view returns (address) {
        return actors[seed % actors.length];
    }

    function claimPresale(uint256 actorSeed, uint256 referrerSeed) public {
        address actor = _actor(actorSeed);
        address referrer = _actor(referrerSeed);
        uint256 tokenId = passIds[actorSeed % passIds.length];
        vm.prank(actor);
        try presale.claim{value: 0.01 ether}(tokenId, referrer) {} catch {}
    }

    function claimPublic(uint256 actorSeed, uint256 referrerSeed) public {
        address actor = _actor(actorSeed);
        address referrer = _actor(referrerSeed);
        vm.prank(actor);
        try publicSale.claim{value: 0.015 ether}(0, referrer) {} catch {}
    }

    function withdrawReferral(uint256 referrerSeed) public {
        address referrer = _actor(referrerSeed);
        vm.prank(referrer);
        try referrals.withdraw() {} catch {}
    }

    function rescueExcess() public {
        vm.prank(owner);
        try referrals.rescueExcess() {} catch {}
    }
}

/// @notice ReferralManager invariant test (audit follow-up, 30 Nov 2026).
contract ReferralManagerInvariantTest is GenesisTestBase {
    ReferralManagerHandler public handler;

    // The test contract is the ReferralManager owner, so it must be
    // able to receive ETH for rescueExcess tests.
    receive() external payable {}

    function setUp() public {
        deployGenesisStack();
        // Public sale open with NO priority window: anyone may claim
        // with tokenId 0.
        publicSale.openClaims();

        // Four actors; each holds one Genesis Pass (for presale claims)
        // and 10,000 BNB.
        address[] memory actors = new address[](4);
        actors[0] = alice;
        actors[1] = bob;
        actors[2] = carol;
        actors[3] = dave;
        uint256[] memory ids = new uint256[](4);
        ids[0] = mintFreeAs(alice);
        ids[1] = mintFreeAs(bob);
        ids[2] = mintFreeAs(carol);
        ids[3] = mintFreeAs(dave);
        for (uint256 i = 0; i < actors.length; i++) {
            vm.deal(actors[i], 10_000 ether);
        }
        handler = new ReferralManagerHandler(presale, publicSale, referrals, address(this), actors, ids);
        targetContract(address(handler));
    }

    /// @notice (iii) The ReferralManager always holds enough BNB to
    ///         cover all owed referral commissions. recordClaim adds the
    ///         commission to both the balance and totalOwed; withdraw
    ///         removes the same amount from both; rescueExcess only
    ///         removes the excess above totalOwed; force-sent BNB only
    ///         increases the balance.
    function invariant_balanceCoversOwed() public view {
        assertGe(address(referrals).balance, referrals.totalOwed());
    }
}
