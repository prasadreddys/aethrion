// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {GenesisTestBase} from "./GenesisTestBase.sol";
import {GenesisPresale} from "../src/GenesisPresale.sol";
import {PublicSale} from "../src/PublicSale.sol";

/// @notice Phase 13 (audit 30 Nov 2026) regression tests.
///         P7-01: openClaims() must refuse to reopen claims after launch
///         on both sales. Before this fix, launch() required claims to
///         be closed but openClaims() had no launched guard, so the
///         owner could reopen claims after launch and sell new claims
///         against a reserve whose remainder accounting assumed the
///         sale was settled. The live testnet sales were launched AND
///         claims-open at audit time, which corroborated the gap.
contract AuditFixes20261130Test is GenesisTestBase {
    function setUp() public {
        deployGenesisStack();
    }

    // ---- P7-01: GenesisPresale ----

    function test_p13_presaleOpenClaimsAfterLaunchReverts() public {
        presale.closeClaims();
        presale.launch();
        assertTrue(presale.launched());
        vm.expectRevert(GenesisPresale.AlreadyLaunched.selector);
        presale.openClaims();
    }

    function test_p13_presaleOpenClaimsBeforeLaunchWorks() public {
        // Closing and reopening before launch is still allowed: the
        // guard only bites once launch has happened.
        presale.closeClaims();
        assertFalse(presale.claimsEnabled());
        presale.openClaims();
        assertTrue(presale.claimsEnabled());
    }

    function test_p13_presaleClaimAfterLaunchStillBlocked() public {
        uint256 tokenId = mintFreeAs(alice);
        claimAs(alice, tokenId);
        presale.closeClaims();
        presale.launch();
        // The owner cannot reopen claims, so a second wallet's claim
        // still fails at the claims-open gate.
        vm.expectRevert(GenesisPresale.AlreadyLaunched.selector);
        presale.openClaims();
        uint256 tokenId2 = mintFreeAs(bob);
        vm.deal(bob, 100 ether);
        vm.prank(bob);
        vm.expectRevert(GenesisPresale.ClaimsNotOpen.selector);
        presale.claim{value: 0.01 ether}(tokenId2, address(0));
    }

    // ---- P7-01: PublicSale ----

    function test_p13_publicOpenClaimsAfterLaunchReverts() public {
        publicSale.openClaims();
        publicSale.closeClaims();
        publicSale.launch();
        assertTrue(publicSale.launched());
        vm.expectRevert(PublicSale.AlreadyLaunched.selector);
        publicSale.openClaims();
    }

    function test_p13_publicOpenClaimsBeforeLaunchWorks() public {
        publicSale.openClaims();
        assertTrue(publicSale.claimsEnabled());
        publicSale.closeClaims();
        publicSale.openClaims();
        assertTrue(publicSale.claimsEnabled());
    }

    function test_p13_publicClaimAfterLaunchStillBlocked() public {
        publicSale.openClaims();
        uint256 tokenId = mintPaidAs(alice, 1);
        claimPublicAs(alice, tokenId);
        publicSale.closeClaims();
        publicSale.launch();
        vm.expectRevert(PublicSale.AlreadyLaunched.selector);
        publicSale.openClaims();
        vm.deal(bob, 100 ether);
        vm.prank(bob);
        vm.expectRevert(PublicSale.ClaimsNotOpen.selector);
        publicSale.claim{value: 0.015 ether}(0, address(0));
    }
}
