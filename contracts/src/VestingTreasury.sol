// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title Vesting and Treasury (Contract G)
/// @notice Team vesting: 12-month cliff, then 36-month linear release.
///         Ecosystem and community allocations use the same schedule engine
///         with their own cliff/duration parameters. The treasury holds
///         tokens and releases them only via owner-controlled withdrawals;
///         Decision D3 (28 Nov 2026): owner wallet only, no multisig.
/// @dev Every schedule exposes its claimable amount and release schedule.
///      Released amounts are tracked per schedule so nothing is paid twice.
contract VestingTreasury is Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;

    struct VestingSchedule {
        address beneficiary;
        uint256 totalAmount;
        uint256 released;
        uint256 start; // vesting start timestamp
        uint256 cliff; // seconds from start before any release
        uint256 duration; // seconds of linear release after the cliff
        bool exists;
    }

    uint256 public scheduleCount;
    mapping(uint256 => VestingSchedule) public schedules;

    /// @notice Maximum number of vesting schedules (VEST-01). The
    ///         spec has 7 (D4); 20 leaves headroom for future grants
    ///         while bounding an owner mistake or a compromised key
    ///         from creating unbounded schedules.
    uint256 public constant MAX_SCHEDULES = 20;

    event VestingCreated(
        uint256 indexed scheduleId, address indexed beneficiary, uint256 totalAmount, uint256 start, uint256 cliff, uint256 duration
    );
    event VestingReleased(uint256 indexed scheduleId, address indexed beneficiary, uint256 amount);
    event TreasuryWithdrawn(address indexed to, uint256 amount);

    error InvalidSchedule();
    error NothingClaimable();
    error ZeroAddress();
    error InsufficientReserve();
    error MaxSchedulesReached();
    error ScheduleNotFound();

    constructor(IERC20 _token) Ownable(msg.sender) {
        require(address(_token) != address(0), "VestingTreasury: zero token");
        token = _token;
    }

    /// @notice Create a vesting schedule. Team default: cliff 365 days,
    ///         duration 36 months (1,095 days) of linear release after cliff.
    ///         VEST-01: capped at MAX_SCHEDULES (20) so an owner mistake
    ///         cannot create unbounded schedules.
    function createVesting(
        address beneficiary,
        uint256 totalAmount,
        uint256 start,
        uint256 cliff,
        uint256 duration
    ) external onlyOwner returns (uint256 scheduleId) {
        if (beneficiary == address(0)) revert ZeroAddress();
        if (totalAmount == 0 || duration == 0) revert InvalidSchedule();
        if (scheduleCount >= MAX_SCHEDULES) revert MaxSchedulesReached();
        scheduleId = ++scheduleCount;
        schedules[scheduleId] = VestingSchedule({
            beneficiary: beneficiary,
            totalAmount: totalAmount,
            released: 0,
            start: start,
            cliff: cliff,
            duration: duration,
            exists: true
        });
        emit VestingCreated(scheduleId, beneficiary, totalAmount, start, cliff, duration);
    }

    /// @notice Total vested (releasable in full) at `timestamp` for a schedule.
    function vestedAmount(uint256 scheduleId, uint256 timestamp) public view returns (uint256) {
        VestingSchedule storage s = schedules[scheduleId];
        if (!s.exists) return 0;
        if (timestamp < s.start + s.cliff) return 0;
        if (timestamp >= s.start + s.cliff + s.duration) return s.totalAmount;
        uint256 elapsed = timestamp - (s.start + s.cliff);
        return (s.totalAmount * elapsed) / s.duration;
    }

    /// @notice Amount currently claimable for a schedule.
    function claimable(uint256 scheduleId) public view returns (uint256) {
        VestingSchedule storage s = schedules[scheduleId];
        if (!s.exists) return 0;
        uint256 vested = vestedAmount(scheduleId, block.timestamp);
        return vested > s.released ? vested - s.released : 0;
    }

    /// @notice Release the claimable amount to the schedule beneficiary.
    ///         Anyone may call it (VEST-02): the tokens always go to
    ///         the schedule's beneficiary, never to the caller, so an
    ///         open release cannot be abused — it only ever pays the
    ///         beneficiary what has vested.
    function release(uint256 scheduleId) external {
        VestingSchedule storage s = schedules[scheduleId];
        if (!s.exists) revert InvalidSchedule();
        uint256 amount = claimable(scheduleId);
        if (amount == 0) revert NothingClaimable();
        s.released += amount;
        token.safeTransfer(s.beneficiary, amount);
        emit VestingReleased(scheduleId, s.beneficiary, amount);
    }

    /// @notice Total tokens still owed to beneficiaries across all live
    ///         schedules: totalAmount minus released, per schedule.
    ///         Treasury withdrawals can never touch this amount, so a
    ///         schedule can never be starved by a withdrawal. Note a
    ///         schedule can be created before its tokens are funded
    ///         (createVesting does not check the balance); until the
    ///         contract is funded for it, the withdrawable free balance
    ///         is simply 0.
    function totalUnreleased() public view returns (uint256 total) {
        for (uint256 i = 1; i <= scheduleCount; i++) {
            VestingSchedule storage s = schedules[i];
            total += s.totalAmount - s.released;
        }
    }

    /// @notice Treasury withdrawal. Owner only; Decision D3 (28 Nov 2026):
    ///         owner wallet only, no multisig. Every withdrawal is emitted
    ///         for transparency.
    ///         Capped at the contract balance minus the tokens still owed
    ///         to vesting beneficiaries (see totalUnreleased), so funds
    ///         backing a live schedule can never be withdrawn.
    function withdrawTreasury(address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        uint256 balance = token.balanceOf(address(this));
        uint256 reserved = totalUnreleased();
        uint256 free = balance > reserved ? balance - reserved : 0;
        if (amount > free) revert InsufficientReserve();
        token.safeTransfer(to, amount);
        emit TreasuryWithdrawn(to, amount);
    }
}
