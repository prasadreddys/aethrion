// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AethrionTestBase} from "./AethrionTestBase.sol";
import {VestingTreasury} from "../src/VestingTreasury.sol";

/// @notice Contract G acceptance tests (spec section 9, vesting tests).
contract VestingTreasuryTest is AethrionTestBase {
    uint256 internal constant TEAM_TOTAL = 50_000_000 ether;
    uint256 internal constant CLIFF = 365 days;
    uint256 internal constant DURATION = 1095 days; // 36 months linear after cliff

    uint256 internal scheduleId;

    function setUp() public {
        deployStack();
        // Fund the vesting contract with the team allocation.
        token.transfer(address(vesting), TEAM_TOTAL);
        scheduleId = vesting.createVesting(bob, TEAM_TOTAL, block.timestamp, CLIFF, DURATION);
    }

    function test_nothingVestedBeforeCliff() public view {
        assertEq(vesting.claimable(scheduleId), 0);
        assertEq(vesting.vestedAmount(scheduleId, block.timestamp + CLIFF - 1), 0);
    }

    function test_releaseBeforeCliffReverts() public {
        vm.expectRevert(VestingTreasury.NothingClaimable.selector);
        vesting.release(scheduleId);
    }

    function test_halfReleasedAtMidpointAfterCliff() public {
        vm.warp(block.timestamp + CLIFF + DURATION / 2);
        assertEq(vesting.claimable(scheduleId), TEAM_TOTAL / 2);
        vesting.release(scheduleId);
        assertEq(token.balanceOf(bob), TEAM_TOTAL / 2);
        assertEq(vesting.claimable(scheduleId), 0);
    }

    function test_fullReleaseAfterDuration() public {
        vm.warp(block.timestamp + CLIFF + DURATION + 1 days);
        assertEq(vesting.claimable(scheduleId), TEAM_TOTAL);
        vesting.release(scheduleId);
        assertEq(token.balanceOf(bob), TEAM_TOTAL);
        vm.expectRevert(VestingTreasury.NothingClaimable.selector);
        vesting.release(scheduleId);
    }

    function test_treasuryWithdrawOnlyOwner() public {
        vm.prank(alice);
        vm.expectRevert();
        vesting.withdrawTreasury(alice, 1 ether);
        // The 50M schedule fully reserves the funded balance, so the
        // free balance is 0: fund 1,000 extra tokens, which are the
        // only tokens the owner may withdraw (MEDIUM-2 cap).
        token.transfer(address(vesting), 1_000 ether);
        uint256 before = treasury.balance;
        vesting.withdrawTreasury(treasury, 1_000 ether);
        assertEq(token.balanceOf(treasury), 1_000 ether);
        assertEq(before, 0); // treasury holds tokens, not BNB; balance check is on tokens
    }

    function test_onlyOwnerCanCreateSchedule() public {
        vm.prank(alice);
        vm.expectRevert();
        vesting.createVesting(alice, 1 ether, block.timestamp, CLIFF, DURATION);
    }

    /// @notice AETHRION 2.0 vesting parameters (docs/AETHRION-2.0-
    ///         Vesting-Schedules.md): the engine accepts and computes
    ///         all seven schedule parameter sets. Month-to-days uses the
    ///         existing convention of 12 months = 365 days (36 months =
    ///         1,095 days): 3 months = 91 days, 6 months = 182 days,
    ///         42 months = 1,277 days, 48 months = 1,460 days.
    ///         Community and protocol utility have no cliff: their
    ///         schedule is the maximum release envelope over 48 months,
    ///         and actual distributions within it follow the program
    ///         rules (see the community rewards design doc).
    function test_twoPointZeroScheduleParameters() public {
        uint256[7] memory amounts = [
            uint256(100_000_000 ether), // team
            uint256(200_000_000 ether), // ecosystem
            uint256(120_000_000 ether), // treasury
            uint256(50_000_000 ether), // marketing
            uint256(80_000_000 ether), // strategic reserve
            uint256(150_000_000 ether), // community
            uint256(150_000_000 ether) // protocol utility
        ];
        uint256[7] memory cliffs = [
            uint256(365 days), // team: 12-month cliff
            uint256(182 days), // ecosystem: 6-month cliff
            uint256(182 days), // treasury: 6-month cliff
            uint256(91 days), // marketing: 3-month cliff
            uint256(365 days), // strategic reserve: 12-month cliff
            uint256(0), // community: no cliff (program-based)
            uint256(0) // protocol utility: no cliff (controlled release)
        ];
        uint256[7] memory durations = [
            uint256(1095 days), // team: 36-month linear
            uint256(1277 days), // ecosystem: 42-month controlled release
            uint256(1460 days), // treasury: 48-month controlled release
            uint256(1095 days), // marketing: 36-month controlled release
            uint256(1460 days), // strategic reserve: 48-month linear
            uint256(1460 days), // community: 48-month program-based
            uint256(1460 days) // protocol utility: 48-month controlled release
        ];
        uint256 start = block.timestamp;
        string[7] memory names = ["team", "ecosystem", "treasury", "marketing", "strategic", "community", "protocol"];
        for (uint256 i = 0; i < 7; i++) {
            address beneficiary = makeAddr(names[i]);
            uint256 id = vesting.createVesting(beneficiary, amounts[i], start, cliffs[i], durations[i]);
            // Nothing vested before the cliff ends (when a cliff exists).
            if (cliffs[i] > 0) {
                assertEq(vesting.vestedAmount(id, start + cliffs[i] - 1), 0);
            }
            assertEq(vesting.vestedAmount(id, start + cliffs[i]), 0);
            // Half vested at the midpoint of the linear release.
            assertEq(vesting.vestedAmount(id, start + cliffs[i] + durations[i] / 2), amounts[i] / 2);
            // Fully vested at the end of the release period, and after.
            assertEq(vesting.vestedAmount(id, start + cliffs[i] + durations[i]), amounts[i]);
            assertEq(vesting.vestedAmount(id, start + cliffs[i] + durations[i] + 30 days), amounts[i]);
        }
        // The seven schedules together account for 850M tokens: every
        // 2.0 bucket except the 50M public sale and the 100M liquidity
        // allocation, which are not vested.
        assertEq(vesting.scheduleCount(), 8); // 1 pre-existing + 7 new
        assertEq(
            vesting.totalUnreleased(),
            50_000_000 ether + 100_000_000 ether + 200_000_000 ether + 120_000_000 ether + 50_000_000 ether
                + 80_000_000 ether + 150_000_000 ether + 150_000_000 ether
        );
    }

    /// @notice VEST-01: createVesting is capped at MAX_SCHEDULES.
    ///         setUp already created 1 schedule; create 19 more to
    ///         reach the cap, then the 21st reverts.
    function test_createVestingCappedAtMaxSchedules() public {
        for (uint256 i = 0; i < 19; i++) {
            vesting.createVesting(alice, 1 ether, block.timestamp, CLIFF, DURATION);
        }
        assertEq(vesting.scheduleCount(), 20);
        vm.expectRevert(VestingTreasury.MaxSchedulesReached.selector);
        vesting.createVesting(alice, 1 ether, block.timestamp, CLIFF, DURATION);
    }

    /// @notice VEST-01: revokeSchedule was REMOVED (audit follow-up,
    ///         30 Nov 2026). There is no revoke function: a schedule
    ///         cannot be cancelled, so a wrongly-created schedule is
    ///         permanent and the cap (MAX_SCHEDULES = 20) is the only
    ///         bound. The tests that exercised revokeSchedule were
    ///         deleted with it.
}
