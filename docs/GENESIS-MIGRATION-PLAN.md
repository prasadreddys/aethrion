# AETHRION Genesis — Migration Plan (audit fixes, 26 Nov 2026)

> **HISTORICAL.** Superseded by the v5 fresh deployment on 28 November 2026. Do not execute any step in this plan. The multisig-first ordering in section 5 is superseded by D3 (owner wallet only, no multisig).

Date: 26 Nov 2026. Status: PLAN ONLY. Nothing in this document has been
executed, and no step in it executes without the user's explicit word.

## 0. What this plan is, and what it is not

The 26 Nov 2026 full functional audit found five contract issues and the
source fixes for them are in the repo (uncommitted at the time of writing).
The deployed contracts are IMMUTABLE: there is no proxy and no upgrade
path, so no source fix changes anything on-chain. Every fix below requires
a NEW deployment of the affected contract. This plan says which contracts,
in what order, what live state must be preserved, and what cannot be fixed
by redeploying at all.

Scope of this plan: the Genesis v3 deployment on BSC Testnet (chain 97),
recorded in `contracts/deployments/testnet-97.json`. Mainnet has no live
AETHRION contracts; a mainnet deployment must include these fixes from the
start and needs its own separate approval.

All addresses and balances below are copied from that deployment record
(post-smoke-test state, re-read by cast on 26 Nov 2026). Nothing here is
invented. Re-read the record and the chain before executing any step.

## 1. Live state that a migration must deal with

Deployer / owner of all 5 Genesis contracts:
`0x91E02A06659BC8512180A741D55e471cC0b66CdD` (single key, placeholder).

| Contract | Address | Live state |
|---|---|---|
| AethrionToken (fresh v3 token) | `0xD4596B08b67574A62696d7dc41fEff8B584cC098` | totalSupply 1,000,000,000; deployer holds 850,050,000 |
| VestingTreasury | `0xd230BCE375FdDEd0582eaB4EC5FFA12BD595da11` | holds 100,000,000; scheduleCount 0, no schedules exist |
| AethrionGenesisNFT | `0x57704F20e5367b7577F134afCDDAAD436e3c97f5` | totalMinted 2 (Genesis #1, Standard #778), mintingEnabled true |
| ReferralManager | `0xAD66b3E1eD1588B923Ae29DFF882Aab42d81eF4f` | presale wired to GenesisPresale; no referrals recorded (the single claim used referrer `address(0)`), no commissions accrued |
| GenesisPresale | `0xF8A64564Ed165BcE65E6547812A49632E0B1C9dC` | totalClaims 1, totalAllocated 50,000, totalReleased 50,000, claimsEnabled false, launched true, holds 49,950,000 tokens + 0.01 BNB |

The single presale claim is Genesis token ID 1, claimed by the deployer,
and it is ALREADY RELEASED (50,000 tokens paid out). The presale's 0.01 BNB
is project proceeds (no referrer, so no commission was forwarded).

## 2. Which contracts need redeploying, for which fix

| Fix | Contract to redeploy | Why |
|---|---|---|
| HIGH-1 recoverRemainder cumulative cap (`totalRecovered`) | GenesisPresale | The cap lives in `recoverRemainder`; the live contract has the per-call-only cap. |
| LOW-3 launch requires claims closed | GenesisPresale | The check lives in `launch()`; the live contract launches with claims open. |
| LOW-4 zero-address wiring guard (`setReferralManager`) | GenesisPresale | The guard lives in `setReferralManager`. |
| LOW-4 zero-address wiring guard (`setPresale`) | ReferralManager | The guard lives in `setPresale`. Redeploy is recommended but see §2.1. |
| MEDIUM-2 vesting withdrawal cap (`totalUnreleased`) | VestingTreasury | The cap lives in `withdrawTreasury`; the live contract lets the owner drain schedule funds. |
| LOW-5 Genesis allocation constants | AethrionToken | The constants live in the token contract. See §2.2: this forces a full redeploy. |

No fix touches `AethrionGenesisNFT`: it needs no redeploy for any of the
five findings.

### 2.1 ReferralManager redeploy is optional for a presale-only migration

The old ReferralManager behaves identically to the fixed one for every
valid (non-zero) address: the LOW-4 fix only adds a zero-address revert.
If only the presale is redeployed, the existing ReferralManager can stay,
re-wired with `setPresale(new presale)`. Redeploy it as well if the goal is
"every live Genesis contract runs the fixed code" rather than "the presale
is fixed". There is no live referral state to migrate either way
(§1: zero referrals, zero accrued commissions).

### 2.2 LOW-5 (token constants) forces a full redeploy if you want it live

The token is the root of every funding flow. A new `AethrionToken` means:
a new token address, re-funding the presale (50M), the vesting treasury
(100M) and the 850M placeholder buckets, re-wiring every contract that
holds the token address, and a frontend rewire. The old token's balances
do not migrate: the deployer would hold 850,050,000 of the OLD token and
1,000,000,000 of the NEW token. The constants are informational only
(nothing on-chain reads them), so LOW-5 is the lowest-value redeploy in
this plan. Do it only as part of a full fresh deployment (see §4, Option A),
never on its own.

## 3. Findings that CANNOT be fixed by redeploying the same code

These need a design decision first. Redeploying the current code changes
nothing for them.

- **No marketplace for Genesis NFTs (MEDIUM-3).** No marketplace
  contract is deployed for the Genesis collection, and none is part of
  this migration. A marketplace would need a new deployment for the
  Genesis NFT, with the same activation rule: only after mint and
  presale have closed.
- **Single-owner control (HIGH-2).** All 5 Genesis contracts are owned by
  one deployer key. This is not fixed by any redeploy: it needs a multisig
  to be created and ownership of every contract transferred to it. See §5:
  the multisig comes first.

## 4. Presale redeploy: re-funding, re-wiring, and the token-1 problem

### 4.1 Drain the old presale first (safe on the OLD code)

Before abandoning the live presale, move its funds out with the intended
single calls. On the live (unfixed) contract these are exact and safe:

1. `recoverRemainder(treasury, 49_950_000 ether)` — exactly the
   unallocated remainder (50,000,000 reserve minus 50,000 allocated).
   One call, exact amount: the missing cumulative cap cannot be abused
   by a single exact-amount call.
2. `withdrawProceeds()` — sends the 0.01 BNB project proceeds to the
   treasury. (The treasury is the deployer address, which accepts BNB.)

After this the old presale holds 0 tokens and 0 BNB. Do not use it again.

### 4.2 Deploy and wire the new presale

1. Deploy the new `GenesisPresale` (fixed code) with the same token,
   NFT, treasury and referral-manager addresses.
2. `ReferralManager.setPresale(new presale)` (or deploy a new
   ReferralManager first and wire both ways).
3. Fund the new presale with the full 50,000,000 reserve and verify
   `isFunded()` returns true. The new contract must hold the full
   reserve before `launch()` can ever succeed.
4. Verify the new presale on Sourcify (the working verification path
   for chain 97; BscScan verification is blocked for the free key).
5. Rewire the frontend to the new presale address (separate workstream;
   the frontend team owns `frontend/`). Do not rewire until the new
   contract is deployed, funded and verified.

### 4.3 The token-1 problem: the released claim must not be recreated

A fresh presale starts with empty state: `consumed[1]` is false,
`totalClaims` is 0, `totalAllocated` is 0. The live claim for Genesis
token ID 1 was already released in full (50,000 tokens). If the new
presale is deployed as-is, token 1 — still owned by the deployer — can
claim AGAIN and receive a second 50,000 tokens. A redeploy must not
create a second claim for token 1. There are three ways to handle it,
and the choice is a user decision, not an implementation detail:

- **Option A (recommended for testnet): full fresh redeploy.** Redeploy
  the whole Genesis set (Variant A again: fresh token, fresh NFT, fresh
  presale, fresh referral manager, fresh vesting). Token 1 on the old
  NFT is a different token from token 1 on the new NFT, so no claim
  carries over and nothing can double-claim. Cost reference only: the
  v3 5-contract deploy cost 0.00105 tBNB (10,498,138 gas); a re-run
  must be measured by simulation first, not assumed. The old
  deployment stays on-chain as a smoke-test instance and is abandoned,
  not deleted.
- **Option B: presale-only redeploy, deployer abstains.** The deployer
  (owner of token 1) simply never claims again on the new presale.
  This is a promise, not a control: anyone who later holds token 1
  could claim it. Only acceptable if the user explicitly accepts that
  window.
- **Option C: add a claim-import function to the new presale.**
  An owner-only function that marks specific token IDs consumed with
  their original claimer and counts them in `totalClaims` /
  `totalAllocated`, run once at migration. This is NEW contract
  behaviour beyond the audit fixes: it needs its own review and tests
  before it is written, and it is NOT in the repo today. Do not assume
  it exists.

Until the user picks one, the presale redeploy is BLOCKED on this
decision. The default recommendation is Option A: on testnet the v3
deployment was a smoke test (2 mints, 1 claim, all by the deployer),
so a fresh deployment loses nothing real.

### 4.4 Smoke-test order for the redeployed presale

Run the v3 smoke sequence against the new contracts, with the corrected
order the audit fixes now enforce: `enableMinting` BEFORE `freeMint`
(freeMint reverts otherwise), and `closeClaims` BEFORE `launch`
(the LOW-3 fix makes the old order revert). The recorded v3 smoke
sequence already closes claims before launch, so it is compatible.

## 5. Ordering: multisig first, then redeploys

1. **Create the multisig** (threshold and signers are a user decision;
   no addresses exist yet). This is HIGH-2 and it gates everything
   else: redeploying first and transferring ownership later leaves a
   window where one key owns the new contracts.
2. Deploy the new contracts (Option A or B/C from §4.3).
3. Fund them exactly per `contracts/docs/GENESIS-ALLOCATION-PLAN.md`
   (§3 steps, with the step-11 expected-remainder check).
4. Transfer ownership of every NEW contract to the multisig. Also
   decide the fate of the OLD Genesis contracts' ownership: transfer them too,
   or leave them deployer-owned and abandoned (they hold no funds after
   §4.1, but the old Genesis presale/NFT remain callable).
5. Verify on Sourcify, run the smoke tests (§4.4), rewire the frontend,
   live-verify in a browser.

## 6. Approval gate

No step in this plan executes without the user's explicit word, per step:
multisig creation, the §4.3 option choice, each redeploy, each funding
transfer, each ownership transfer, the frontend rewire, and (separately)
anything on mainnet. In particular: no BNB is spent, no contract is
deployed, and no ownership is transferred until the user approves that
step by name. Frontend and backend fixes are validated locally; the live
deployment at `aethrion.pages.dev` keeps serving the current contracts
until a redeploy is approved and verified.
