# AETHRION 2.0 — Allocation Ledger

AETHRION 2.0, written 27 Nov 2026 (Phase 1). The on-chain ledger is the
nine allocation constants in `contracts/src/AethrionToken.sol`
(`ALLOCATION_PUBLIC_SALE` … `ALLOCATION_STRATEGIC_RESERVE`), which sum to
exactly `MAX_SUPPLY` = 1,000,000,000 AETHR (proven by
`test_allocationConstantsSumToOneBillion` in `AethrionToken.t.sol`).
This document is the human-readable ledger: one row per bucket with its
destination, release schedule, and the live-read formula for released /
locked / remaining. No destination below is invented: every contract destination is the
v5 deployment (28 November 2026, addresses in
`contracts/deployments/testnet-97.json`). D3 decided owner wallet
only, no multisig. D4 named all 7 vesting beneficiaries and created
the schedules on 30 November 2026 (see the D4 table above). The v4
deployment stays on chain as history only; it records the superseded
7-way split.

## D4 COMPLETE (30 Nov 2026)

D4 decided and executed on BSC Testnet: the VestingTreasury
(`0x6C0ce0f848855642d97B3D2a62895Be274a2315b`) holds exactly 850,000,000
AETHR (100M funded at deploy + 750M transferred 30 Nov, tx
`0x964f19fcd0b25410c04882f9423eaef0c22cb08eb3b734ce8bca95d54bed52bd`),
and all seven vesting schedules are created on-chain, each starting
30 Dec 2026 00:00 UTC (unix 1798588800). The "beneficiary TBD" lines
below are superseded by these schedules (verified live, `scheduleCount`
7, `totalUnreleased` 850,000,000):

| ID | Bucket | Tokens | Beneficiary |
|---|---|---|---|
| 1 | Team and contributors | 100,000,000 | `0xFB92c7612444d69f9C03d1a2bE937D64B21035E8` (main wallet) |
| 2 | Ecosystem and builder grants | 200,000,000 | `0x423C959374639621d2810848bBeE34E113570Fd6` |
| 3 | Treasury and operations | 120,000,000 | `0x1205924b25eFAaC77e160D9f7ce62eaCcFe42496` |
| 4 | Marketing and partnerships | 50,000,000 | `0x00dcfC7FD716fb9D2079F41c2dc1eCd42F942Bc0` |
| 5 | Community and Genesis rewards | 150,000,000 | `0x0CBcb381806D60772145bdb120Bf1BFD07437e8A` |
| 6 | Protocol utility and adoption | 150,000,000 | `0xC0185B5cA87b3EAD7DA808347983058052Bed5A0` |
| 7 | Strategic reserve | 80,000,000 | `0xd19e0021D58c8C10bd8c54134629289a1804e740` |

Cliffs/durations per `AETHRION-2.0-Vesting-Schedules.md`. The deployer
keeps 66,650,000 AETHR under the funding plan. Liquidity is seeded at
launch from that 66.65M plus the 33.35M presale remainder, which returns
to the deployer via `GenesisPresale.recoverRemainder` after launch
(66.65M + 33.35M = 100M, the D6 liquidity allocation). Note: the
deployer's CURRENT balance is 66,750,000 — the 66.65M funding remainder
plus 100,000 from the smoke-test releases (the deployer was the claimer
in the two test claims). The Marketplace was also redeployed for the
Genesis NFT on 30 Nov (MED-3 fix):
`0x50374cdFd6f8F71A521F493259E13DFaf9B8Fa61`, Sourcify exact_match,
activation gate closed.

## Reconciliation

| # | Allocation | % | Tokens | Destination |
|---|---|---|---|---|
| 1 | Public sale | 5% | 50,000,000 | GenesisPresale + PublicSale contracts (v5 deployment, 28 Nov 2026) |
| 2 | Liquidity | 10% | 100,000,000 | Seeded at launch from the deployer's 66.65M remainder plus the 33.35M presale remainder recovery (D6) |
| 3 | Ecosystem and builder grants | 20% | 200,000,000 | VestingTreasury schedule 2 — 0x423C959374639621d2810848bBeE34E113570Fd6 |
| 4 | Treasury and operations | 12% | 120,000,000 | VestingTreasury schedule 3 — 0x1205924b25eFAaC77e160D9f7ce62eaCcFe42496 |
| 5 | Team and contributors | 10% | 100,000,000 | VestingTreasury schedule 1 — 0xFB92c7612444d69f9C03d1a2bE937D64B21035E8 |
| 6 | Marketing and partnerships | 5% | 50,000,000 | VestingTreasury schedule 4 — 0x00dcfC7FD716fb9D2079F41c2dc1eCd42F942Bc0 |
| 7 | Community and Genesis rewards | 15% | 150,000,000 | VestingTreasury schedule 5 — 0x0CBcb381806D60772145bdb120Bf1BFD07437e8A |
| 8 | Protocol utility and adoption | 15% | 150,000,000 | VestingTreasury schedule 6 — 0xC0185B5cA87b3EAD7DA808347983058052Bed5A0 |
| 9 | Strategic reserve | 8% | 80,000,000 | VestingTreasury schedule 7 — 0xd19e0021D58c8C10bd8c54134629289a1804e740 |
| | **TOTAL** | **100%** | **1,000,000,000** | |

Sum check: 50 + 100 + 200 + 120 + 100 + 50 + 150 + 150 + 80 = 1,000
(millions). The token contract mints the full 1B once, at deployment,
to the deployer; there is no owner mint function and no hidden minting.

## Bucket detail

### 1. Public sale — 50,000,000 (5%)

Split inside the bucket: Genesis presale 16,650,000 (333 claims ×
50,000 at 0.01 BNB) + public sale 33,350,000 (667 claims × 50,000 at
0.015 BNB). Destination: the two sale contracts. Release: 100% at
official launch, per claim, via `release()` / `releaseAll()` on each
sale contract; no vesting.

Live reads (per sale contract S, with P = GenesisPresale, U = PublicSale):
- Released = P.totalReleased() + U.totalReleased()
- Reserved, not yet released = (P.totalAllocated() − P.totalReleased()) + (U.totalAllocated() − U.totalReleased())
- Remaining, never claimed = 50,000,000 − (P.totalAllocated() + U.totalAllocated())
- BNB raised = P.totalRaised() + U.totalRaised(); referral commissions
  paid = ReferralManager.totalCommissionsPaid() (split per sale:
  totalPresaleCommissionsPaid / totalPublicSaleCommissionsPaid).

### 2. Liquidity — 100,000,000 (10%)

Destination: liquidity wallet (deployer placeholder until the D6 pool is created at launch). Release schedule:
controlled deployment; initial planning budget up to 20,000,000, the
remaining 80,000,000 held as reserve. No pool is created without the
available BNB capital figure and a documented market-depth analysis;
further releases need owner approval (D3), and LP positions are locked
with public unlock information. D6 DECIDED 28 Nov 2026: PancakeSwap V2,
AETHR/WBNB, initial pool 20,000,000 AETHR + 6 BNB at 0.0000003 BNB per
AETHR (public sale price), created at launch from the BNB actually
collected, scaling down at the same price if less was collected; LP
locked 12 months; further releases need owner approval (D3 owner-wallet
decision supersedes the multisig wording here). Full analysis in
`AETHRION-2.0-Liquidity-Design-D6.md`. Live read: token balance of the
liquidity wallet; deployed LP reserves are read from the DEX pool
contract once it exists (no pool exists in Phase 1).

### 3. Ecosystem and builder grants — 200,000,000 (20%)

Destination: VestingTreasury schedule 2, beneficiary 0x423C959374639621d2810848bBeE34E113570Fd6 (created on-chain 30 November 2026, tx 0xf0d3fe3a22a98db6e00f244ebce200ddbc9f226567c86341179b3246752ae364). Release schedule: 6-month cliff, 42-month controlled release
(see `AETHRION-2.0-Vesting-Schedules.md`). The vesting schedule is the
maximum release envelope; actual grants follow program rules and
owner approval (D3). Live read: `VestingTreasury.schedules(2)` and `totalUnreleased()`.

### 4. Treasury and operations — 120,000,000 (12%)

Destination: VestingTreasury schedule 3, beneficiary 0x1205924b25eFAaC77e160D9f7ce62eaCcFe42496 (created on-chain 30 November 2026, tx 0xa9050abef8535d0023ea9aa18eef8ff2f6a8a8db33606a098d9886388e820aa1). Release schedule: 6-month cliff, 48-month controlled release
(vesting doc). Live read: `VestingTreasury.schedules(3)` and `totalUnreleased()`.

### 5. Team and contributors — 100,000,000 (10%)

Destination: VestingTreasury schedule 1, beneficiary 0xFB92c7612444d69f9C03d1a2bE937D64B21035E8 (created on-chain 30 November 2026, tx 0x3f2d2b1a63d37414523838f9abd66b0059eba2a0644f31ef40ac1f9cc86c4254). Release
schedule: 12-month cliff, 36-month linear vesting (vesting doc).
Live read:
`VestingTreasury.totalUnreleased()` (tokens still owed) and
`VestingTreasury.schedules(1)`; `token.balanceOf(vesting)`
is the funded amount (850,000,000).

### 6. Marketing and partnerships — 50,000,000 (5%)

Destination: VestingTreasury schedule 4, beneficiary 0x00dcfC7FD716fb9D2079F41c2dc1eCd42F942Bc0 (created on-chain 30 November 2026, tx 0x3e48387d396a5ddc13a0e87991df7fd5e77a2a5d9f3d94f20cd5ae6b9d24ce9a). Release schedule:
3-month cliff, 36-month controlled release (vesting doc). Live read:
`VestingTreasury.schedules(4)` and `totalUnreleased()`.

### 7. Community and Genesis rewards — 150,000,000 (15%)

Destination: VestingTreasury schedule 5, beneficiary 0x0CBcb381806D60772145bdb120Bf1BFD07437e8A (created on-chain 30 November 2026, tx 0xbc29b753d285fce13d16f161a895989e913b6a9c6d0febc201f4429be208d0ad). Release schedule:
48-month program-based distribution (see
`AETHRION-2.0-Community-Rewards-Design.md`). Sub-budgets: Standard
holder rewards 50,000,000; community missions 40,000,000; builder and
contributor rewards 35,000,000; community engagement programs
25,000,000. No guaranteed individual rewards; no automatic
distribution on NFT mint. Live read: token balance of the holding
wallet + the community program's published distribution records
(no program contract exists in Phase 1).

### 8. Protocol utility and adoption — 150,000,000 (15%)

Destination: VestingTreasury schedule 6, beneficiary 0xC0185B5cA87b3EAD7DA808347983058052Bed5A0 (created on-chain 30 November 2026, tx 0x12a19c8ae8b06daaaf57fe0d0779aa592dd7c9d55c7bcdcae6ec9641b1666e74). Release schedule: 48-month controlled release (vesting doc;
no cliff). Live read: `VestingTreasury.schedules(6)` and `totalUnreleased()`.

### 9. Strategic reserve — 80,000,000 (8%)

Destination: VestingTreasury schedule 7, beneficiary 0xd19e0021D58c8C10bd8c54134629289a1804e740 (created on-chain 30 November 2026, tx 0x63b334d420bfd3d9be0b1b13157a2f759f2122221cd4ee5f6be96484d15bfb66). Release schedule: 12-month cliff, 48-month linear release
(vesting doc). Live read: `VestingTreasury.schedules(7)` and `totalUnreleased()`.

## Fresh 2.0 deployment funding (variant A)

At deploy time the fresh token mints 1B to the deployer, which funds
every bucket from that balance (`contracts/script/DeployGenesis.s.sol`):

| Destination | Amount |
|---|---|
| GenesisPresale contract | 50,000,000 |
| PublicSale contract | 33,350,000 |
| VestingTreasury contract (the full D4 total, 850M) | 850,000,000 |
| Deployer remainder (66.65M; liquidity is seeded at launch from this plus the 33.35M presale remainder recovery) | 66,650,000 |
| **TOTAL** | **1,000,000,000** |

No separate marketing or liquidity transfer happens at deploy:
marketing is vesting schedule 4 (inside the 850M), and liquidity is
seeded at launch from the deployer's 66.65M remainder plus the 33.35M
presale remainder recovery (66.65M + 33.35M = 100M, the D6 allocation).

Funding float, read carefully: the presale contract is funded with
50,000,000 although its max allocation is only 16,650,000. The extra
33,350,000 is an unallocated funding float. The public sale is funded
directly with 33,350,000 at deploy, so the two sale contracts together
hold the 50,000,000 public-sale bucket of allocated tokens plus the
33,350,000 float. After the presale launches, the owner recovers the
never-allocated remainder via `GenesisPresale.recoverRemainder`
(33,350,000 when all 333 claims are used; more if fewer claims were
made), which returns the float to the deployer. Together with the
deployer's 66.65M remainder, the recovered float seeds the 100M D6
liquidity pool at launch. The alternative — funding the
presale with only 16,650,000 — was rejected: `GenesisPresale.launch()`
requires the full 50,000,000 reserve, so a 16,650,000 funding would
brick the presale. The presale contract itself is unchanged in 2.0.

Transaction history: every funding transfer is a deployment
transaction recorded in the deployment record
(`contracts/deployments/testnet-97.json` for v5, 28 November 2026;
the v4 record is preserved at `contracts/deployments/testnet-97-v4.json`). Every later movement is an on-chain event:
`Transfer` (token), `Claim` / `Release` / `RemainderRecovered`
(sale contracts), `VestingCreated` / `VestingReleased` /
`TreasuryWithdrawn` (vesting), `ReferralRecorded` /
`CommissionWithdrawn` (referral manager).
