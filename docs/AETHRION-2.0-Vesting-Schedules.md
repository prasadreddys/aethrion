# AETHRION 2.0 — Vesting Schedule Definitions

AETHRION 2.0, written 27 Nov 2026 (Phase 1). This document defines the
vesting schedule for each of the seven vested buckets. No schedule is
created on-chain in Phase 1, because no beneficiary is named for any
bucket: beneficiary addresses are a user decision and are never invented
here. When the user names a beneficiary, the owner creates the schedule
with `VestingTreasury.createVesting(beneficiary, totalAmount, start,
cliff, duration)` on the deployed 2.0 VestingTreasury contract.

## Engine

`contracts/src/VestingTreasury.sol` already implements the schedule
engine; Phase 1 changes nothing in it. The signature is:

```solidity
function createVesting(
    address beneficiary,
    uint256 totalAmount,
    uint256 start,
    uint256 cliff,    // seconds from start before any release
    uint256 duration  // seconds of linear release after the cliff
) external onlyOwner returns (uint256 scheduleId);
```

`vestedAmount(scheduleId, timestamp)` is 0 before `start + cliff`,
linear between `start + cliff` and `start + cliff + duration`, and
`totalAmount` after that. `release(scheduleId)` pays the beneficiary
only the claimable amount and tracks `released` per schedule, so nothing
is paid twice. `totalUnreleased()` is the sum of `totalAmount − released`
across all schedules, and `withdrawTreasury()` can never withdraw tokens
owed to a live schedule, so a schedule can never be starved by a
treasury withdrawal.

Month-to-days convention: the existing engine tests use 12 months =
365 days and 36 months = 1,095 days, so one month = 365/12 days,
rounded down: 3 months = 91 days, 6 months = 182 days, 42 months =
1,277 days, 48 months = 1,460 days. The test
`test_twoPointZeroScheduleParameters` in `VestingTreasury.t.sol`
proves the engine accepts and computes all seven parameter sets below
(cliff boundaries, half at midpoint, full at end).

## Schedules

### 1. Team and contributors — 100,000,000 AETHR

- Cliff: 12 months (365 days) from `start`.
- Duration: 36 months (1,095 days) of linear release after the cliff.
- Mechanism: linear vesting schedule on VestingTreasury.
- Beneficiary: TBD.
- Status: no schedule created (Phase 1).

### 2. Ecosystem and builder grants — 200,000,000 AETHR

- Cliff: 6 months (182 days) from `start`.
- Duration: 42 months (1,277 days) of controlled release after the cliff.
- Mechanism: vesting schedule as the maximum release envelope; actual
  grants follow program rules and multisig approval, and are released
  only up to the vested amount. The engine pays the schedule
  beneficiary (the program operator, TBD); the operator's distributions
  are governed off-chain by the grant program, not by the contract.
- Beneficiary (program operator): TBD.
- Status: no schedule created (Phase 1).

### 3. Treasury and operations — 120,000,000 AETHR

- Cliff: 6 months (182 days) from `start`.
- Duration: 48 months (1,460 days) of controlled release after the cliff.
- Mechanism: vesting schedule as the maximum release envelope;
  withdrawals follow treasury policy and multisig approval, capped by
  the vested amount.
- Beneficiary: TBD.
- Status: no schedule created (Phase 1).

### 4. Marketing and partnerships — 50,000,000 AETHR

- Cliff: 3 months (91 days) from `start`.
- Duration: 36 months (1,095 days) of controlled release after the cliff.
- Mechanism: vesting schedule as the maximum release envelope;
  releases follow the marketing plan and multisig approval.
- Beneficiary: TBD.
- Status: no schedule created (Phase 1).

### 5. Strategic reserve — 80,000,000 AETHR

- Cliff: 12 months (365 days) from `start`.
- Duration: 48 months (1,460 days) of linear release after the cliff.
- Mechanism: linear vesting schedule on VestingTreasury.
- Beneficiary: TBD.
- Status: no schedule created (Phase 1).

### 6. Community and Genesis rewards — 150,000,000 AETHR

- Cliff: none (0 days).
- Duration: 48 months (1,460 days) of program-based distribution.
- Mechanism: NOT a linear schedule. The 48-month window is the program
  horizon; distributions follow the community rewards design
  (`AETHRION-2.0-Community-Rewards-Design.md`): published eligibility
  criteria, snapshot or verifiable activity checks, claim tracking and
  distribution limits. If a vesting schedule is created for this bucket,
  it is the maximum release envelope only (cliff 0, duration 1,460
  days), and the program operator (TBD) distributes within it.
- Beneficiary (program operator): TBD.
- Status: no schedule created (Phase 1).

### 7. Protocol utility and adoption — 150,000,000 AETHR

- Cliff: none (0 days).
- Duration: 48 months (1,460 days) of controlled release.
- Mechanism: vesting schedule as the maximum release envelope;
  releases follow the protocol adoption plan and multisig approval.
- Beneficiary: TBD.
- Status: no schedule created (Phase 1).

## Totals

Vested buckets: 100 + 200 + 120 + 50 + 80 + 150 + 150 = 850,000,000
AETHR. Not vested: public sale 50,000,000 (released 100% at launch
per claim) and liquidity 100,000,000 (controlled deployment, not
vesting). 850,000,000 + 50,000,000 + 100,000,000 = 1,000,000,000.

## What is NOT decided here

- `start` for each schedule (normally the official launch timestamp;
  the owner sets it when creating the schedule).
- Beneficiary address for each schedule (user decision; never invented).
- The multisig that will own VestingTreasury and create the schedules
  (3-of-5 multisig, members TBD; mainnet stays blocked until it exists).
- Grant, treasury and marketing release policy inside each envelope
  (multisig decision).
