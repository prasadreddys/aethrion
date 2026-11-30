# AETHRION Genesis — Allocation Plan

> **HISTORICAL.** Superseded by the 2.0 9-way allocation (docs/AETHRION-2.0-Allocation-Ledger.md) and D3 (owner wallet only, no multisig). Do not use for funding or deployment.

Date: 26 Nov 2026. Phase 3 (local development). No deployment has happened
from this plan; every funding step below is a deploy-time action that needs
its own approval at the Phase 5 gate.

## 1. The 7-way split (spec §3)

Fixed total supply: 1,000,000,000 AETHRION, 18 decimals. No additional
minting: the full supply is minted once, at token deployment, to the
deployer. The split is enforced by where tokens are sent at deploy time,
not by the token contract: the allocation constants in `AethrionToken.sol`
are informational only, and they record the Genesis 7-way split below.
They recorded the previous split before the LOW-5 fix; deployed tokens
keep their deployment-time constants on-chain, and this change affects
only a future deployment.

| # | Bucket | Tokens | Share | Custody (where the tokens sit) |
|---|---|---|---|---|
| 1 | Public presale | 50,000,000 | 5% | `GenesisPresale` contract (funded at deploy) |
| 2 | Liquidity | 150,000,000 | 15% | Multisig treasury wallet until DEX liquidity is added (no liquidity contract in scope) |
| 3 | Ecosystem rewards | 250,000,000 | 25% | Multisig treasury wallet; released via `VestingTreasury` schedules when programs are defined (parameters open) |
| 4 | Treasury and development | 150,000,000 | 15% | Multisig treasury wallet |
| 5 | Team and contributors | 100,000,000 | 10% | `VestingTreasury` contract, one schedule per beneficiary: 12-month cliff, 36-month linear release |
| 6 | Marketing and partnerships | 50,000,000 | 5% | Multisig marketing wallet |
| 7 | Community and NFT rewards | 250,000,000 | 25% | Multisig treasury wallet; released via `VestingTreasury` schedules when programs are defined (parameters open) |
| | **Total** | **1,000,000,000** | **100%** | |

## 2. How the presale bucket works (spec §4, §5)

The 50,000,000 presale reserve is the ONLY bucket the `GenesisPresale`
contract ever holds. Inside it:

- Maximum allocation: 16,650,000 tokens (333 claims x 50,000).
- Unallocated remainder: 33,350,000 tokens. It opens as a public round
  (667 claims at 0.015 BNB per 50,000 $AETHR, Standard holders first).
  Until the round exists it stays in the presale
  contract, tracked as `UNALLOCATED_RESERVE`, and can only leave via
  `recoverRemainder`, which is capped CUMULATIVELY at
  `PRESALE_RESERVE - totalAllocated` (`totalRecovered` tracks every
  recovery, so repeated calls can never drain tokens allocated to
  claims) and callable only after launch. It is never silently
  redistributed: tokens already allocated to claims can never be
  recovered.
- Claim price: 0.01 BNB per claim (50,000 tokens = 0.0000002 BNB/token).
- Referral split per claim: 0.001 BNB to the referrer (via
  `ReferralManager` as a withdrawable balance), 0.009 BNB to the project
  (stays in the presale contract; owner withdraws to treasury).
- Maximum referral liability: 333 claims x 0.001 BNB = 0.333 BNB, and
  only ever from BNB actually received for the claim it relates to.
  Commissions are never minted, never borrowed, never owed beyond what
  the presale collected.
- Release: 100% at launch. Before launch, purchased tokens stay reserved
  in the presale contract. `launch()` is owner-only, once, requires
  the full 50M reserve to be funded, and requires claims to be closed
  first (open claims, close claims, then launch). Release is per Genesis
  token ID and tracked, so nothing can be withdrawn twice.

The 250,000,000 community/NFT bucket is SEPARATE from the presale: it
does not fund presale claims and is not drawn on by the presale contract.
It funds future community reward programs (parameters open).

## 3. Which contract holds what

| Contract | Holds | Amount | Notes |
|---|---|---|---|
| `AethrionToken` | Nothing (it is the token) | — | Fixed 1B, minted once to the deployer |
| `GenesisPresale` | AETHRION | 50,000,000 | Presale reserve; releases at launch; remainder recoverable only after launch |
| `VestingTreasury` | AETHRION | 100,000,000 (team) | Team schedules only, created after deploy; 12-month cliff + 36-month linear. No schedules exist yet (scheduleCount 0 on the Genesis deployment) and none are created by any deploy script |
| `AethrionGenesisNFT` | BNB (paid-mint proceeds) | 0.002 BNB per standard mint | Owner withdraws to treasury; max 49,223 x 0.002 = 98.446 BNB at full sell-out |
| `ReferralManager` | BNB (commissions) | 0.001 BNB per referred claim | Accrues as withdrawable balances; referrers pull their own funds |
| Multisig treasury wallet | AETHRION | 150,000,000 + 250,000,000 + 250,000,000 = 650,000,000 | Treasury/dev + ecosystem + community buckets until their programs are defined |
| Multisig marketing wallet | AETHRION | 50,000,000 | Marketing and partnerships |
| Multisig / deployer | AETHRION | 150,000,000 | Liquidity, until DEX liquidity is added |

Funding check at deploy time: 50M + 100M + 650M + 50M + 150M = 1,000M.
The deployer must hold the full 1B at the moment of distribution.

## 4. Deploy-time funding steps (to be executed only on approval)

Order matters: deploy the token first (it mints 1B to the deployer), then
the new contracts, then fund them, then wire the references.

1. Deploy `AethrionToken` (1B minted to the deployer).
2. Deploy `AethrionGenesisNFT` (royalty receiver, treasury).
3. Deploy `ReferralManager`.
4. Deploy `GenesisPresale` (token, NFT, treasury, referral manager).
5. `ReferralManager.setPresale(GenesisPresale)`.
6. Transfer 50,000,000 tokens from the deployer to `GenesisPresale`.
   Verify `isFunded()` returns true.
7. Transfer 100,000,000 tokens from the deployer to `VestingTreasury`.
   (Schedules are created later, per beneficiary, once beneficiaries are
   named. No schedule creation at deploy time.)
8. Transfer 650,000,000 tokens from the deployer to the multisig treasury
   wallet (treasury/dev 150M + ecosystem 250M + community 250M).
9. Transfer 50,000,000 tokens from the deployer to the multisig marketing
   wallet.
10. Transfer 150,000,000 tokens from the deployer to the multisig
    liquidity wallet.
11. Verify the deployer balance equals the EXPECTED REMAINDER, not
    0: the deploy script computes it as the sum of the buckets whose
    wallet IS the deployer (treasury 650M + marketing 50M + liquidity
    150M). It is 0 only when the treasury, marketing and liquidity
    wallets are three distinct addresses; while they all default to
    the deployer as placeholders (no multisig yet), the expected
    remainder is 850,000,000 and the deployer must hold exactly that,
    no more, no less. (An earlier version of this step said "verify
    the deployer balance is 0" unconditionally; the deploy script
    reverted on every placeholder run until the simulation caught it.)
    Verify every bucket above holds its exact amount. Verify
    `GenesisPresale.isFunded()`.
12. `AethrionGenesisNFT.enableMinting()` and `GenesisPresale.openClaims()`
    only when the launch sequence is approved.

NFT proceeds at full sell-out (for reference, not a funding step):
49,667 standard mints x 0.002 BNB = 99.334 BNB to the treasury via
`withdrawProceeds`. Presale proceeds at full sell-out: 333 claims x
0.01 BNB = 3.33 BNB total, of which 0.333 BNB is referral commissions
and 2.997 BNB is project proceeds. Public-round proceeds at full
sell-out: 667 claims x 0.015 BNB = 10.005 BNB.

## 5. Team vesting (spec §3)

`VestingTreasury` implements the required schedule engine: `createVesting(beneficiary, totalAmount, start, cliff,
duration)` with cliff 365 days and duration 1,095 days (36 months) of
linear release after the cliff, claimable amounts exposed on-chain, and
per-schedule released tracking so nothing is paid twice.

- Team bucket: 100,000,000 tokens. One schedule per team member /
  contributor, created only once beneficiaries and amounts are named.
- Ecosystem (250M) and community (250M) programs may use the same engine
  with their own cliff/duration parameters when those programs are
  defined. Their parameters are open decisions, not set by this plan.
- No vesting schedule has been created on any deployment. Schedule
  creation is an owner action that needs its own approval.

## 6. Multisig TODOs (open decisions)

- Multisig addresses do not exist yet: treasury wallet, marketing wallet,
  liquidity wallet, and the contract-owner multisig that should own
  `AethrionGenesisNFT`, `GenesisPresale`, `ReferralManager` and
  `VestingTreasury` before mainnet.
- `GenesisPresale.launch()` is owner-only with a TODO in the code:
  transfer ownership to the multisig before mainnet so launch activation
  is multisig-authorised.
- Until the multisig exists, the deployer key is the owner placeholder.
  Single-owner centralisation remains the highest
  known risk; see the comparison report §4.

## 7. What this plan does NOT decide

- Multisig addresses and signers.
- Team beneficiaries and per-person amounts.
- Ecosystem and community program parameters (cliff/duration/amounts).
- Liquidity venue and timing (which DEX, when the 150M is added).
- Marketing wallet operator.
- The 11,150,000 unallocated presale remainder: it stays locked in the
  presale contract until a separately authorised allocation decision is
  made and executed via `recoverRemainder` after launch.
- Mainnet deployment (chain 56): still locked behind explicit approval.
  Testnet first.
