// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AethrionTestBase} from "./AethrionTestBase.sol";
import {Presale} from "../src/Presale.sol";

/// @notice Contract E acceptance tests (spec section 9, token/presale tests).
contract PresaleTest is AethrionTestBase {
    function setUp() public {
        deployStack();
        vm.warp(PRESALE_START + 1);
    }

    function test_optionOneUnitEconomics() public view {
        // Option 1: presale is the early-bird rate, 30,000 per 0.002 BNB.
        // 150M allocation / 30,000 per unit = 5,000 units, 10 BNB max.
        assertEq(presale.UNIT_TOKENS(), 30_000 ether);
        assertEq(presale.UNIT_PRICE(), 0.002 ether);
        assertEq(presale.MAX_PROCEEDS(), 10 ether);
        assertEq(presale.ALLOCATION() / presale.UNIT_TOKENS(), 5_000);
    }

    function test_buyOneUnitAtFixedPrice() public {
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        presale.buy{value: 0.002 ether}();
        assertEq(token.balanceOf(alice), 30_000 ether);
        assertEq(presale.totalSold(), 30_000 ether);
        assertEq(presale.totalRaised(), 0.002 ether);
        assertEq(presale.purchased(alice), 30_000 ether);
    }

    function test_buyMultipleUnits() public {
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        presale.buy{value: 0.02 ether}(); // 10 units
        assertEq(token.balanceOf(alice), 300_000 ether);
    }

    function test_buyNonMultipleReverts() public {
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        vm.expectRevert(Presale.InvalidAmount.selector);
        presale.buy{value: 0.001 ether}();
        vm.prank(alice);
        vm.expectRevert(Presale.InvalidAmount.selector);
        presale.buy{value: 0.003 ether}();
        assertEq(token.balanceOf(alice), 0);
    }

    function test_buyBeforeWindowReverts() public {
        vm.warp(PRESALE_START - 1);
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        vm.expectRevert(Presale.PresaleNotOpen.selector);
        presale.buy{value: 0.002 ether}();
    }

    function test_buyAfterWindowReverts() public {
        vm.warp(PRESALE_END + 1);
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        vm.expectRevert(Presale.PresaleNotOpen.selector);
        presale.buy{value: 0.002 ether}();
    }

    function test_buyWhilePausedReverts() public {
        presale.pause();
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        vm.expectRevert();
        presale.buy{value: 0.002 ether}();
    }

    function test_allocationCapCannotBeExceeded() public {
        // Full allocation: 150M tokens = 10 BNB in one purchase.
        vm.deal(alice, 20 ether);
        vm.prank(alice);
        presale.buy{value: 10 ether}();
        assertEq(presale.totalSold(), 150_000_000 ether);
        assertEq(presale.remainingAllocation(), 0);
        assertEq(presale.totalRaised(), 10 ether);

        vm.deal(bob, 10 ether);
        vm.prank(bob);
        vm.expectRevert(Presale.AllocationExceeded.selector);
        presale.buy{value: 0.002 ether}();
    }

    function test_withdrawProceedsGoesToTreasury() public {
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        presale.buy{value: 0.01 ether}();
        uint256 before = treasury.balance;
        presale.withdrawProceeds();
        assertEq(treasury.balance - before, 0.01 ether);
        assertEq(address(presale).balance, 0);
    }

    function test_onlyOwnerCanSetWindow() public {
        vm.prank(alice);
        vm.expectRevert();
        presale.setWindow(3_000_000, 4_000_000);
    }
}
