# AETHRION 2.0 — Allocation Ledger

AETHRION 2.0, written 27 Nov 2026 (Phase 1). The on-chain ledger is the
nine allocation constants in `contracts/src/AethrionToken.sol`
(`ALLOCATION_PUBLIC_SALE` … `ALLOCATION_STRATEGIC_RESERVE`), which sum to
exactly `MAX_SUPPLY` = 1,000,000,000 AETHR (proven by
`test_allocationConstantsSumToOneBillion` in `AethrionToken.t.sol`).
This document is the human-readable ledger: one row per bucket with its
destination, release schedule, and the live-read formula for released /
locked / remaining. No destination below is invented: every contract
destination is the 2.0 deployment (address TBD until Phase 3 deploys it)
and every wallet destination is TBD until the multisig and beneficiaries
are named. The v4 deployment (addresses in
`contracts/deployments/testnet-97.json`) remains the live deployment
until Phase 3 replaces it; it records the superseded 7-way split.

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
keeps 66,750,000 AETHR (the liquidity remainder; the 33.35M fronted to
the public sale returns via `GenesisPresale.recoverRemainder` after
launch). The Marketplace was also redeployed for the Genesis NFT on
30 Nov (MED-3 fix): `0x50374cdFd6f8F71A521F493259E13DFaf9B8Fa61`,
Sourcify exact_match, activation gate closed.

## Reconciliation

| # | Allocation | % | Tokens | Destination |
|---|---|---|---|---|
| 1 | Public sale | 5% | 50,000,000 | GenesisPresale + PublicSale contracts (2.0 deployment, TBD) |
| 2 | Liquidity | 10% | 100,000,000 | Liquidity wallet (multisig, TBD) |
| 3 | Ecosystem and builder grants | 20% | 200,000,000 | Deployer placeholder (TBD), then multisig |
| 4 | Treasury and operations | 12% | 120,000,000 | Deployer placeholder (TBD), then multisig |
| 5 | Team and contributors | 10% | 100,000,000 | VestingTreasury contract (2.0 deployment, TBD) |
| 6 | Marketing and partnerships | 5% | 50,000,000 | Marketing wallet (multisig, TBD) |
| 7 | Community and Genesis rewards | 15% | 150,000,000 | Deployer placeholder (TBD), then community program operator |
| 8 | Protocol utility and adoption | 15% | 150,000,000 | Deployer placeholder (TBD), then multisig |
| 9 | Strategic reserve | 8% | 80,000,000 | Deployer placeholder (TBD), then multisig |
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

Destination: liquidity wallet (multisig, TBD). Release schedule:
controlled deployment; initial planning budget up to 20,000,000, the
remaining 80,000,000 held as reserve. No pool is created without the
available BNB capital figure and a documented market-depth analysis;
further releases need multisig approval, and LP positions are locked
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

Destination: deployer placeholder until the multisig exists, then the
multisig. Release schedule: 6-month cliff, 42-month controlled release
(see `AETHRION-2.0-Vesting-Schedules.md`). The vesting schedule is the
maximum release envelope; actual grants follow program rules and
multisig approval. Live read: token balance of the holding wallet +
VestingTreasury schedule state once a schedule is created (none exists
in Phase 1; beneficiary TBD).

### 4. Treasury and operations — 120,000,000 (12%)

Destination: deployer placeholder until the multisig exists, then the
multisig. Release schedule: 6-month cliff, 48-month controlled release
(vesting doc). Live read: token balance of the holding wallet +
VestingTreasury schedule state once created (beneficiary TBD).

### 5. Team and contributors — 100,000,000 (10%)

Destination: VestingTreasury contract (2.0 deployment, TBD). Release
schedule: 12-month cliff, 36-month linear vesting (vesting doc).
Beneficiary TBD; no schedule exists in Phase 1. Live read:
`VestingTreasury.totalUnreleased()` (tokens still owed) and
`vesting.schedules(id)` per schedule; `token.balanceOf(vesting)`
is the funded amount.

### 6. Marketing and partnerships — 50,000,000 (5%)

Destination: marketing wallet (multisig, TBD). Release schedule:
3-month cliff, 36-month controlled release (vesting doc). Live read:
token balance of the holding wallet + VestingTreasury schedule state
once created (beneficiary TBD).

### 7. Community and Genesis rewards — 150,000,000 (15%)

Destination: deployer placeholder until the community program operator
is named, then the operator (multisig-controlled). Release schedule:
48-month program-based distribution (see
`AETHRION-2.0-Community-Rewards-Design.md`). Sub-budgets: Standard
holder rewards 50,000,000; community missions 40,000,000; builder and
contributor rewards 35,000,000; community engagement programs
25,000,000. No guaranteed individual rewards; no automatic
distribution on NFT mint. Live read: token balance of the holding
wallet + the community program's published distribution records
(no program contract exists in Phase 1).

### 8. Protocol utility and adoption — 150,000,000 (15%)

Destination: deployer placeholder until the multisig exists, then the
multisig. Release schedule: 48-month controlled release (vesting doc;
no cliff). Live read: token balance of the holding wallet +
VestingTreasury schedule state once created (beneficiary TBD).

### 9. Strategic reserve — 80,000,000 (8%)

Destination: deployer placeholder until the multisig exists, then the
multisig. Release schedule: 12-month cliff, 48-month linear release
(vesting doc). Live read: token balance of the holding wallet +
VestingTreasury schedule state once created (beneficiary TBD).

## Fresh 2.0 deployment funding (variant A)

At deploy time the fresh token mints 1B to the deployer, which funds
every bucket from that balance (`contracts/script/DeployGenesis.s.sol`):

| Destination | Amount |
|---|---|
| GenesisPresale contract | 50,000,000 |
| PublicSale contract | 33,350,000 |
| VestingTreasury contract (team) | 100,000,000 |
| Marketing wallet | 50,000,000 |
| Liquidity wallet | 100,000,000 |
| Deployer placeholder pool (ecosystem 200M + treasury 120M + community 150M + protocol utility 150M + strategic reserve 80M = 700M, minus the 33.35M fronted to the public sale) | 666,650,000 |
| **TOTAL** | **1,000,000,000** |

Funding float, read carefully: the presale contract is funded with
50,000,000 although its max allocation is only 16,650,000. The extra
33,350,000 is an unallocated funding float. The public sale's 33,350,000
is fronted from the placeholder pool at deploy time, so the two sale
contracts together hold the 50,000,000 public-sale bucket of allocated
tokens. After the presale launches, the owner recovers the never-allocated
remainder via `GenesisPresale.recoverRemainder` (33,350,000 when all 333
claims are used; more if fewer claims were made), which restores the
fronted amount to the deployer/treasury. The alternative — funding the
presale with only 16,650,000 — was rejected: `GenesisPresale.launch()`
requires the full 50,000,000 reserve, so a 16,650,000 funding would
brick the presale. The presale contract itself is unchanged in 2.0.

Transaction history: every funding transfer is a deployment
transaction recorded in the deployment record
(`contracts/deployments/testnet-97.json` for v4; the 2.0 record will be
written by Phase 3). Every later movement is an on-chain event:
`Transfer` (token), `Claim` / `Release` / `RemainderRecovered`
(sale contracts), `VestingCreated` / `VestingReleased` /
`TreasuryWithdrawn` (vesting), `ReferralRecorded` /
`CommissionWithdrawn` (referral manager).
