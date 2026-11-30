# AETHRION 2.0 — Vesting Schedule Definitions

AETHRION 2.0, written 27 Nov 2026 (Phase 1). This document defines the
vesting schedule for each of the seven vested buckets. All 7 schedules
were created on chain on 30 November 2026 (decision D4). Beneficiaries
are named in `docs/AETHRION-2.0-Allocation-Ledger.md` (D4 table) and in
`contracts/deployments/testnet-97.json` (`d4.schedules`). Start for every
schedule: 30 December 2026 00:00 UTC (unix 1798588800). The owner created
each schedule with `VestingTreasury.createVesting(beneficiary,
totalAmount, start, cliff, duration)` on the deployed VestingTreasury
contract (`0x6C0ce0f848855642d97B3D2a62895Be274a2315b`), funded with
850,000,000 $AETHR (funding tx `0x964f19fcd0b25410c04882f9423eaef0c22cb08eb3b734ce8bca95d54bed52bd`).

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
treasury withdrawal. VEST-03: the linear curve is the engine's maximum
release envelope. For program-based buckets (Community, section 5) the
actual distributions follow the program rules and caps, and never
exceed the vested amount — the schedule does not drip linearly to
recipients on its own.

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
- Beneficiary: 0xFB92c7612444d69f9C03d1a2bE937D64B21035E8 (admin wallet).
- Status: schedule created on chain, 30 November 2026 (tx 0x3f2d2b1a63d37414523838f9abd66b0059eba2a0644f31ef40ac1f9cc86c4254).

### 2. Ecosystem and builder grants — 200,000,000 AETHR

- Cliff: 6 months (182 days) from `start`.
- Duration: 42 months (1,277 days) of controlled release after the cliff.
- Mechanism: vesting schedule as the maximum release envelope; actual
  grants follow program rules and owner approval (D3, owner wallet
  only, no multisig), and are released only up to the vested amount.
  The engine pays the schedule beneficiary (the program operator,
  0x423C959374639621d2810848bBeE34E113570Fd6); the operator's
  distributions are governed off-chain by the grant program, not by
  the contract.
- Beneficiary (program operator): 0x423C959374639621d2810848bBeE34E113570Fd6.
- Status: schedule created on chain, 30 November 2026 (tx 0xf0d3fe3a22a98db6e00f244ebce200ddbc9f226567c86341179b3246752ae364).

### 3. Treasury and operations — 120,000,000 AETHR

- Cliff: 6 months (182 days) from `start`.
- Duration: 48 months (1,460 days) of controlled release after the cliff.
- Mechanism: vesting schedule as the maximum release envelope;
  withdrawals follow treasury policy and owner approval (D3, owner
  wallet only, no multisig), capped by the vested amount.
- Beneficiary: 0x1205924b25eFAaC77e160D9f7ce62eaCcFe42496.
- Status: schedule created on chain, 30 November 2026 (tx 0xa9050abef8535d0023ea9aa18eef8ff2f6a8a8db33606a098d9886388e820aa1).

### 4. Marketing and partnerships — 50,000,000 AETHR

- Cliff: 3 months (91 days) from `start`.
- Duration: 36 months (1,095 days) of controlled release after the cliff.
- Mechanism: vesting schedule as the maximum release envelope;
  releases follow the marketing plan and owner approval (D3, owner
  wallet only, no multisig).
- Beneficiary: 0x00dcfC7FD716fb9D2079F41c2dc1eCd42F942Bc0.
- Status: schedule created on chain, 30 November 2026 (tx 0x3e48387d396a5ddc13a0e87991df7fd5e77a2a5d9f3d94f20cd5ae6b9d24ce9a).

### 5. Community and Genesis rewards — 150,000,000 AETHR

- Cliff: none (0 days).
- Duration: 48 months (1,460 days) of program-based distribution.
- Mechanism: NOT a linear schedule. The 48-month window is the program
  horizon; distributions follow the community rewards design
  (`AETHRION-2.0-Community-Rewards-Design.md`): published eligibility
  criteria, snapshot or verifiable activity checks, claim tracking and
  distribution limits. If a vesting schedule is created for this bucket,
  it is the maximum release envelope only (cliff 0, duration 1,460
  days), and the program operator (0x0CBcb381806D60772145bdb120Bf1BFD07437e8A) distributes within it.
- Beneficiary (program operator): 0x0CBcb381806D60772145bdb120Bf1BFD07437e8A.
- Status: schedule created on chain, 30 November 2026 (tx 0xbc29b753d285fce13d16f161a895989e913b6a9c6d0febc201f4429be208d0ad).

### 6. Protocol utility and adoption — 150,000,000 AETHR

- Cliff: none (0 days).
- Duration: 48 months (1,460 days) of controlled release.
- Mechanism: vesting schedule as the maximum release envelope;
  releases follow the protocol adoption plan and owner approval (D3,
  owner wallet only, no multisig).
- Beneficiary: 0xC0185B5cA87b3EAD7DA808347983058052Bed5A0.
- Status: schedule created on chain, 30 November 2026 (tx 0x12a19c8ae8b06daaaf57fe0d0779aa592dd7c9d55c7bcdcae6ec9641b1666e74).

### 7. Strategic reserve — 80,000,000 AETHR

- Cliff: 12 months (365 days) from `start`.
- Duration: 48 months (1,460 days) of linear release after the cliff.
- Mechanism: linear vesting schedule on VestingTreasury.
- Beneficiary: 0xd19e0021D58c8C10bd8c54134629289a1804e740.
- Status: schedule created on chain, 30 November 2026 (tx 0x63b334d420bfd3d9be0b1b13157a2f759f2122221cd4ee5f6be96484d15bfb66).

## Totals

Vested buckets: 100 + 200 + 120 + 50 + 80 + 150 + 150 = 850,000,000
AETHR. Not vested: public sale 50,000,000 (released 100% at launch
per claim) and liquidity 100,000,000 (controlled deployment, not
vesting). 850,000,000 + 50,000,000 + 100,000,000 = 1,000,000,000.

## What is NOT decided here

- `start` for each schedule: DECIDED (D4) — 30 December 2026 00:00 UTC (unix 1798588800) for all 7 schedules.
- Beneficiary address for each schedule: DECIDED (D4) — see the schedule sections above.
- Ownership: DECIDED (D3, 28 November 2026) — the owner wallet is the sole owner of VestingTreasury; no multisig is planned. Mainnet stays blocked until the user's explicit approval and a fresh audit, not until a multisig exists.
- Grant, treasury and marketing release policy inside each envelope (owner decision, D3).
