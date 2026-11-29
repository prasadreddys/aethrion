// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AethrionTestBase} from "./AethrionTestBase.sol";
import {AethrionToken} from "../src/AethrionToken.sol";

/// @notice Contract A acceptance tests (spec section 9, token tests).
contract AethrionTokenTest is AethrionTestBase {
    function setUp() public {
        token = new AethrionToken(address(this));
    }

    function test_totalSupplyIsOneBillion() public view {
        assertEq(token.totalSupply(), 1_000_000_000 ether);
        assertEq(token.balanceOf(address(this)), 1_000_000_000 ether);
    }

    function test_allocationConstantsSumToOneBillion() public view {
        uint256 sum = token.ALLOCATION_PUBLIC_SALE() + token.ALLOCATION_LIQUIDITY() + token.ALLOCATION_ECOSYSTEM()
            + token.ALLOCATION_TREASURY() + token.ALLOCATION_TEAM() + token.ALLOCATION_MARKETING()
            + token.ALLOCATION_COMMUNITY() + token.ALLOCATION_PROTOCOL_UTILITY() + token.ALLOCATION_STRATEGIC_RESERVE();
        assertEq(sum, token.MAX_SUPPLY());
    }

    /// @notice The constants record the AETHRION 2.0 9-way split:
    ///         public sale 50M, liquidity 100M, ecosystem and builder
    ///         grants 200M, treasury and operations 120M, team and
    ///         contributors 100M, marketing and partnerships 50M,
    ///         community and Genesis rewards 150M, protocol utility and
    ///         adoption 150M, strategic reserve 80M. This supersedes the
    ///         Genesis 7-way split (commit 2da30b4).
    function test_allocationConstantsAreNineWaySplit() public view {
        assertEq(token.ALLOCATION_PUBLIC_SALE(), 50_000_000 ether);
        assertEq(token.ALLOCATION_LIQUIDITY(), 100_000_000 ether);
        assertEq(token.ALLOCATION_ECOSYSTEM(), 200_000_000 ether);
        assertEq(token.ALLOCATION_TREASURY(), 120_000_000 ether);
        assertEq(token.ALLOCATION_TEAM(), 100_000_000 ether);
        assertEq(token.ALLOCATION_MARKETING(), 50_000_000 ether);
        assertEq(token.ALLOCATION_COMMUNITY(), 150_000_000 ether);
        assertEq(token.ALLOCATION_PROTOCOL_UTILITY(), 150_000_000 ether);
        assertEq(token.ALLOCATION_STRATEGIC_RESERVE(), 80_000_000 ether);
    }

    function test_transfersWork() public {
        token.transfer(alice, 1_000 ether);
        assertEq(token.balanceOf(alice), 1_000 ether);
        vm.prank(alice);
        token.transfer(bob, 400 ether);
        assertEq(token.balanceOf(bob), 400 ether);
        assertEq(token.balanceOf(alice), 600 ether);
    }

    function test_decimalsAreEighteen() public view {
        assertEq(token.decimals(), 18);
    }
}
