# AETHRION Audit Report — 30 November 2026

Branch: `muse-audit-2026-11-30` (local only, never pushed, never merged).
HEAD: `65d950d` — fix(docs): vesting doc sections 5/6/7 reordered [DOC-01] …
Base: local `master` `870a84b` (the Marketplace launch-date commit).
Baseline: `audit/BASELINE.txt` (forge 222/222, tsc 0 errors, build exit 0 with a
523.58 kB chunk warning, npm audit 0 vulns, lint 0 errors, e2e 4/4).
After: `audit/AFTER.txt` (forge 251/251, tsc 0 errors, build exit 0, largest
chunk 403.70 kB, npm audit 0 vulns, lint 0 errors, e2e 4/4).

Rules followed: nothing deployed, no transaction broadcast, no funds spent.
`DeployGenesis.s.sol` still refuses chain 56. No private key, seed, API key
or keystore was requested, printed, stored or committed. No file deleted.
`contracts/deployments/` untouched. No economics changed.

## Counts

| Severity | Bucket A (frontend/docs/tooling/tests/script) | Bucket B (contract source) | Total |
|---|---|---|---|
| High | 0 | 0 | 0 |
| Medium | 1 (SCR-01) | 2 (NFT-01, F6*) | 3 |
| Low | 1 (SCR-02) | 7 (NFT-03, PS-01, PS-02, REF-01, VEST-01a, MKT-02*, MKT-03*) | 8 |
| Info | 7 (DOC-01, DOC-02, VEST-02, VEST-03, SCR-03, F1*, F2*) | 4 (NFT-02, PS-03, REF-02, MKT-04/05/06/07*) | 11 |
| Total fixed | 9 | 13 | 22 |

\* F6, MKT-02..MKT-07, F1, F2, F5, STALE-01..06, GATE-01, FMT-01 and the
chunk fix were fixed in earlier commits on this branch (see git log); their
severities are as recorded in those commits. This session added 7 commits
fixing NFT-01/02/03, PS-01/02/03, REF-01/02, VEST-01a, SCR-01/02/03, DOC-01/02,
VEST-02/03 — 29 new tests (222 → 251).

Every Bucket B fix is labelled `REQUIRES REDEPLOY — OWNER DECISION`. The
live testnet contracts are the old code; none of the Bucket B fixes is live
until the owner approves a redeploy.

## Findings fixed in this session

### NFT-01 — Medium, Bucket B — controller Genesis mint did not consume the free allowance

- File: `contracts/src/AethrionGenesisNFT.sol`, `mint()` (removed).
- What was wrong: `mint(to, qty, genesis=true)` (the controller/minter path)
  did not set `freeClaimed[to] = 1`. A wallet given a Genesis Pass through
  this path could then also call `freeMint()` and hold two Genesis Passes,
  violating "1 free per wallet" (combined cap 25/wallet still held).
- Evidence: test `test_controllerGenesisMintConsumesFreeAllowance` failed
  on the unfixed code (`assertion failed: 0 != 1`) and passes after.
- Fix: the controller mint path was removed entirely (audit follow-up,
  30 Nov 2026): `mint()`, `setMinter()`, the `minter` state variable,
  the `onlyMinter` modifier, the `NotMinter` error, the `MinterSet` and
  `ControllerMint` events, the `GenesisMintSingle` error, and the
  `_consumeFreeClaim` helper (its check is inlined back into
  `freeMint()`) are all gone. The earlier intermediate fix
  (`freeClaimed[to] = 1;` in the genesis branch of `mint()`, commit
  `3b4cf0e`) is superseded. NFT-01 is now resolved by REMOVAL, not by a
  check: a second Genesis Pass for the same wallet is impossible by
  construction, because the only mint paths are `freeMint()` (1 per
  wallet, enforced by `freeClaimed`) and `paidMint()` (Standard only).
  The tests that exercised `mint()` were deleted as moot; the 333
  supply cap is now proven by `test_genesisSupplyExhaustedAt333ViaFreeMint`
  (freeMint from 333 distinct wallets, the 334th reverts).
- Test: `contracts/test/GenesisNFT.t.sol` (2 new tests). Commit `3b4cf0e` (intermediate fix); removal commit (see below).

### NFT-02 — Info, Bucket B — setDefaultRoyalty zero-receiver error was a generic library error

- File: `contracts/src/AethrionGenesisNFT.sol`, `setDefaultRoyalty()` (~line 147).
- What was wrong: the function had no explicit zero-receiver check. Note:
  OpenZeppelin's `_setDefaultRoyalty` already reverts on `address(0)` with
  `ERC2981InvalidDefaultRoyaltyReceiver`, so a zero receiver was already
  blocked — the fix is a clearer contract-specific error, not a new
  protection. Severity downgraded from the initial assessment for this reason.
- Evidence: on unfixed code the test fails with
  `ERC2981InvalidDefaultRoyaltyReceiver(0x0000…) != AethrionGenesisNFT: zero royalty receiver`.
- Fix: `require(receiver != address(0), "AethrionGenesisNFT: zero royalty receiver");`
  before `_setDefaultRoyalty`.
- Test: `test_setDefaultRoyaltyRejectsZeroReceiver`. Commit `3b4cf0e`.

### NFT-03 — Low, Bucket B — withdrawProceeds was not nonReentrant (NFT, Presale, PublicSale)

- File: `contracts/src/AethrionGenesisNFT.sol`, `contracts/src/GenesisPresale.sol`,
  `contracts/src/PublicSale.sol`, `withdrawProceeds()` in each.
- What was wrong: none of the three `withdrawProceeds` functions had the
  `nonReentrant` modifier, although the contracts import `ReentrancyGuard`
  and other functions use it. Defence in depth: the balance is drained by
  the outbound call and `onlyOwner` also guards the entry, so a reentrancy
  could not drain twice even before this fix — but the guard should be there.
- Evidence: test `test_withdrawProceedsReentrancyBlocked` uses a
  `ReenteringTreasury` that re-enters from `receive()` (try/catch so the
  outer payment completes). After the fix the treasury receives exactly
  0.004 ether once and the NFT balance is 0. (First version of the test
  failed because a reverting `receive()` rolls back the `reentered` flag;
  the try/catch version is the correct form.)
- Fix: added `nonReentrant` to all three `withdrawProceeds()`.
- Test: `contracts/test/GenesisNFT.t.sol`. Commit `3b4cf0e`.

### PS-02 — Low, Bucket B — setPriorityEnd accepted a past timestamp

- File: `contracts/src/PublicSale.sol`, `setPriorityEnd()` (~line 154).
- What was wrong: the owner could set a non-zero past `priorityEnd`, which
  silently ends the priority window. The NatSpec already documents that the
  window is mutable while claims are open, so this is a guard against an
  accidental past value, not a behaviour change.
- Evidence: test `test_setPriorityEndRejectsPastTimestamp` failed on unfixed
  code (`next call did not revert as expected`) and passes after.
- Fix: `if (_priorityEnd != 0 && _priorityEnd <= block.timestamp) revert InvalidPriorityEnd();`
  (0 still means "public from the start", so the admin can end the window
  early deliberately). New error `InvalidPriorityEnd`; the now-unused
  `NothingToRelease` error was removed.
- Test: `contracts/test/PublicSale.t.sol` (2 new tests). Commit `c62b6b1`.

### PS-03 — Info, Bucket B — releaseAll used a different error than release() for a double release

- File: `contracts/src/PublicSale.sol`, `releaseAll()` (~line 276).
- What was wrong: `release()` reverts `AlreadyReleased` on a double release
  but `releaseAll()` reverted `NothingToRelease` for the identical condition.
  (GenesisPresale is consistent: its `releaseAll` uses `NothingToRelease`
  only for a genuinely zero amount.)
- Evidence: test failed on unfixed code with
  `NothingToRelease() != AlreadyReleased()`.
- Fix: `releaseAll()` now reverts `AlreadyReleased()`.
- Test: updated `test_releaseAllReleasesSingleClaim`. Commit `c62b6b1`.

### REF-01 — Low, Bucket B — ReferralManager sale pointers were freely re-pointable

- File: `contracts/src/ReferralManager.sol`, `setPresale()` / `setPublicSale()`.
- What was wrong: either pointer could be re-pointed at any time to any
  contract. Re-pointing to a wrong contract would brick referred claims
  (commissions would be credited against a contract that is not the real sale).
- Evidence: tests `test_setPresaleIsSetOnce` / `test_setPublicSaleIsSetOnce`
  failed on unfixed code (`next call did not revert as expected`).
- Fix: both setters are now set-once — `if (presale != address(0)) revert AlreadySet();`
  (same for `publicSale`). New error `AlreadySet`. Note: this changed an
  existing test's expectation — `test_audit_setPresaleZeroReverts` in
  `AuditScratch-2026-11-26.t.sol` previously assumed a valid address could
  still re-point; it now asserts re-pointing reverts `AlreadySet`.
- Test: `contracts/test/ReferralManager.t.sol` (2 new tests, fresh manager
  because setUp already points the test manager at the deployed sales).
  Commit `84ae114`.

### REF-02 — Info, Bucket B — force-sent BNB in ReferralManager had no rescue

- File: `contracts/src/ReferralManager.sol`.
- What was wrong: the contract has no `receive`/`fallback`, so BNB can only
  arrive via `recordClaim` (counted) or be forced in (selfdestruct /
  coinbase). Forced-in BNB would sit there with no way out.
- Fix: added `totalOwed` (sum of all withdrawable commissions, incremented
  in `recordClaim`, decremented on successful `withdraw`) and an owner-only
  `rescueExcess()` that sends `address(this).balance - totalOwed` to the
  owner. New errors `NothingToRescue`, `RescueFailed`, event `ExcessRescued`.
  Fail-before is structural: the function did not exist on the old code.
- Test: `test_rescueExcessRecoversForceSentBNB` (uses `vm.deal` to simulate
  force-sent BNB) and `test_rescueExcessRevertsWhenNothingExcess`.
  Commit `b5ea4f7`.

### VEST-01a — Low, Bucket B — createVesting had no cap

- File: `contracts/src/VestingTreasury.sol`, `createVesting()`.
- What was wrong: no cap on the number of schedules. An owner mistake
  (or a compromised key) could create unbounded schedules.
- Fix: `MAX_SCHEDULES = 20` (spec has 7, D4; 20 leaves headroom) enforced
  in `createVesting` (`MaxSchedulesReached`).
  Fail-before is structural: the cap did not exist.
- Test: `test_createVestingCappedAtMaxSchedules`.
  Commit `99174c0`.

### VEST-01b — Low, Bucket B — revokeSchedule removed

- File: `contracts/src/VestingTreasury.sol`.
- What happened: the audit added an owner-only `revokeSchedule(id)`
  (the beneficiary keeps what was already released, the unreleased
  tokens return to the owner, and the schedule's `totalAmount` is set
  to `released` so nothing more vests), with a new `revoked` field on
  the schedule struct, errors `ScheduleNotFound` / `AlreadyRevoked`,
  and event `VestingRevoked`. In the follow-up (30 Nov 2026) the owner
  chose REMOVAL over the keep-it alternative (which would have required
  paying the beneficiary's vested-unreleased amount first, returning
  only the unvested remainder, making it opt-in per schedule, and
  testing at 50% vested). `revokeSchedule`, its event, its error, and
  the `revoked` struct field are deleted. There is no revoke function:
  a wrongly-created schedule is permanent, and the cap (VEST-01a) is
  the only bound. Not counted as an additional fix: it removes the
  audit's own addition.
- Test: the two revoke tests (`test_revokeScheduleReturnsUnreleased`,
  `test_revokeMissingScheduleReverts`) were deleted with the function.
  Commit `9c446a3`.

### SCR-01 — Medium, Bucket A — deploy script omitted the Marketplace

- File: `contracts/script/DeployGenesis.s.sol`.
- What was wrong: `_deployAll()` deployed NFT, ReferralManager, Presale and
  PublicSale but not the Marketplace, so a fresh deploy from this script had
  no Marketplace at all (the live one was deployed separately).
- Fix: import `Marketplace`, deploy it in `_deployAll()` with the treasury
  as fee recipient, transfer its ownership in `_transferOwnership()`, print
  it in `_printSummary()`. No test (script change); `forge build` passes.
- Commit `4b2940a`.

### SCR-02 — Low, Bucket A — deploy script funds only 100M of the 850M vesting total

- File: `contracts/script/DeployGenesis.s.sol`.
- What was wrong: variant A funds the vesting treasury with only
  `TEAM_ALLOCATION` (100M), but the D4 total across the 7 schedules is
  850M. The remaining 750M was not mentioned anywhere in the script.
- Fix: added `VESTING_D4_TOTAL = 850_000_000 ether` and a console NOTE
  that the remaining 750M must be transferred to the vesting treasury
  (from the treasury-wallet allocation) before the other 6 schedules are
  created, or their releases revert for insufficient balance. Funding
  amounts were NOT changed (that would change economics).
- Commit `4b2940a`.

### SCR-03 — Info, Bucket A — deploy script still said "multisig" everywhere

- File: `contracts/script/DeployGenesis.s.sol` (20 occurrences).
- What was wrong: the script said "multisig" / "multisig buckets" /
  "owner (multisig)" throughout, but D3 decided owner wallet only, no
  multisig. Stale language in a deploy script risks someone wiring a
  multisig that does not exist.
- Fix: all 20 occurrences replaced with "owner wallet" / "owner-wallet
  buckets" (verified: `grep -c multisig` = 0). No behaviour change.
- Commit `4b2940a`.

### DOC-01 — Info, Bucket A — vesting doc sections 5/6/7 were swapped vs on-chain

- File: `docs/AETHRION-2.0-Vesting-Schedules.md`.
- What was wrong: the doc listed 5 = Strategic (80M), 6 = Community (150M),
  7 = Protocol (150M), but on-chain the order is 5 = Community, 6 = Protocol,
  7 = Strategic.
- Fix: the three sections reordered (content and tx hashes unchanged, only
  the numbering moved) so the doc matches the on-chain schedule IDs.
- Commit `65d950d`.

### DOC-02 — Info, Bucket A — PublicSale.launch NatSpec was garbled

- File: `contracts/src/PublicSale.sol`, `launch()` NatSpec.
- What was wrong: "Requires the full 33.35M reserve to be funded first, and
  requires launch has been authorised" — circular and redundant.
- Fix: rewritten to "Requires the full 33.35M reserve to be funded first and
  claims to be closed. Launch works even if claims were never opened."
- Commit `65d950d`.

### VEST-02 — Info, Bucket A — release() open-call safety was undocumented

- File: `contracts/src/VestingTreasury.sol`, `release()` NatSpec.
- What was wrong: nothing — `release()` pays the schedule beneficiary only,
  never the caller, so anyone calling it is safe. This was verified, not
  assumed, and is now documented in the NatSpec so a future reader does not
  "fix" it by adding an access control that would break keeper-style calls.
- Fix: NatSpec note only, no code change. Commit `65d950d`.

### VEST-03 — Info, Bucket A — Engine section implied every schedule drips linearly

- File: `docs/AETHRION-2.0-Vesting-Schedules.md`, Engine section.
- What was wrong: the Engine section described `vestedAmount` as linear for
  all schedules, but the Community bucket (section 5) is program-based —
  its schedule is a maximum release envelope, not a linear drip.
- Fix: added a VEST-03 note to the Engine section stating the linear curve
  is the maximum release envelope and program buckets distribute by program
  rules and caps, never exceeding the vested amount.
- Commit `65d950d`.

### PS-01 — Low, Bucket B — priority window check is per tokenId, not per wallet

- File: `contracts/src/PublicSale.sol`, `claim()`.
- What was wrong: the priority check validates that the caller owns a
  Standard NFT `tokenId`, but nothing recorded that the tokenId had
  been used. Wallet A could claim with NFT X, transfer X to wallet B
  mid-window, and B could claim again with the same X — one NFT
  yielding two claims. The one-claim-per-wallet rule still bound each
  wallet, but the tokenId was reusable.
- Status: FIXED (audit follow-up, 30 Nov 2026). It is NOT moot for a
  redeploy: the live v5 contracts still have the hole. New
  `mapping(uint256 => bool) public priorityUsed`: in the priority
  window, `claim()` reverts with `PriorityAlreadyUsed` if the tokenId
  was already used, and sets `priorityUsed[tokenId] = true` on
  success. The check applies only in the priority window; the
  general-public claim path (after the window) is unaffected.
- Test: `test_priorityTokenCannotBeReusedAfterTransfer` — one NFT
  passed between two wallets; the second wallet's claim with the
  reused tokenId reverts, and it can still claim with a different
  tokenId it owns.

## Findings fixed earlier on this branch (prior commits, not re-verified here)

- F1 (README liquidity math: a 1 BNB buy moves the pool price ~36%, not ~14%),
  F2 (README missing submodule step), F5 (CHANGELOG title/entries stale),
  STALE-01..06 (frontend stale copy: admin wallet, five vs seven contracts,
  vesting 850M, pause-control copy, $AETHR unit, multisig key name),
  GATE-01 (deployed-check covered 5 contracts, not 7), FMT-01
  (formatTokenAmount float rounding), chunk fix (wagmi/viem split, largest
  chunk 523.58 kB → 403.70 kB), F6 + MKT-02..MKT-07 (Marketplace pull pattern,
  stale listings, royalty/fee overflow, rescue, delist-while-paused,
  self-dealing). See `git log` on `muse-audit-2026-11-30` for the commits.
  F3 was resolved (audit-fixes branch already merged). F7 (presale 50M +
  public 33.35M = 83.35M vs the 50M public-sale bucket; the 33.35M surplus
  is recovered by `recoverRemainder` after launch) is intentional per the
  README and is recorded here as a design observation, not a defect.

## Needs owner decision

1. **All Bucket B fixes require a redeploy.** NFT-01/02/03, PS-02/03,
   REF-01/02, VEST-01a/01b (plus the earlier F6, MKT-02..07) change contract
   source. The live testnet contracts are the old code. Redeploying is an
   owner decision; it also requires re-running the D4 vesting creation,
   re-funding, and re-transferring ownership, and updating
   `contracts/deployments/testnet-97.json` and the frontend addresses.
   Nothing in this audit deploys or moves anything.
2. **DOC-03 (suspected, not fixed):** the royalty receiver and the
   Marketplace fee recipient are still the deployer
   `0x91E02A06659BC8512180A741D55e471cC0b66CdD`, not the admin wallet
   `0xFB92c7612444d69f9C03d1a2bE937D64B21035E8`. The deploy script added
   here (SCR-01) uses the treasury as the Marketplace fee recipient for a
   fresh deploy. Whether the live royalty receiver / fee recipient should
   move to the admin wallet (or treasury) needs the owner's yes/no — do not
   change without it.
3. **SCR-02 funding gap:** the deploy script funds the vesting treasury
   with 100M at deploy; the remaining 750M for the other 6 D4 schedules
   must be transferred before those schedules are created. The owner
   should confirm the source (treasury-wallet allocation) when a redeploy
   happens.
4. **Mainnet:** out of scope for this audit. Deploying for the 30 Dec
   launch vs opening sales early is still the owner's open choice, and
   needs explicit approval plus real BNB funding of the deployer wallet.

## Verified OK

- Full suite: 251 tests pass, 0 fail (14 suites), including 8 fork tests
  against live BSC testnet state.
- `forge build` clean; `npx tsc -b` 0 errors; `npm run build` exit 0 with
  no chunk over 500 kB (largest 403.70 kB); `npm audit --omit=dev` 0
  vulnerabilities; `npm run lint` 0 errors (31 warnings, same as baseline);
  Playwright e2e 4/4.
- Frontend: all 7 addresses match `testnet-97.json`. The frontend uses
  the OLD (v5) ABIs; `contracts/out/` has functions the frontend ABIs
  lack — Marketplace +3 (`rescueStuckBNB`, `totalEscrowed`,
  `totalPendingWithdrawals`), ReferralManager +2 (`rescueExcess`,
  `totalOwed`), VestingTreasury +1 (`MAX_SCHEDULES`), PublicSale +1
  (`priorityUsed`); AethrionGenesisNFT, AethrionToken, GenesisPresale
  identical. (Counts measured live on this branch; see the Correction
  in the Addendum.)
- VEST-02 verified safe by reading `release()`: it transfers only to
  `s.beneficiary`.
- NFT-02: OpenZeppelin already blocks a zero royalty receiver; the fix is
  a clearer error, not a new protection.
- Dead assets (~5.11 MB in `frontend/public/gallery/` + `identities.json`,
  513 `artwork/bases/media-generation-*.json`) are listed, nothing deleted.

## Could not verify

- DOC-03 (above): whether the royalty receiver / Marketplace fee recipient
  should be the admin wallet — needs the owner's answer, not a code check.
- F7: the 33.35M surplus recovery via `recoverRemainder` is intentional per
  the README; whether the owner is satisfied with that design is a product
  decision, not something a test can settle.
- Live mainnet state: not checked (out of scope, no mainnet work).

## Reproduce

```bash
cd ~/workspace/goals/aethrion-nft-and-token-ecosystem/repo
git checkout muse-audit-2026-11-30   # HEAD 65d950d, local only
cd contracts && export PATH="$HOME/.foundry/bin:$PATH"
forge test        # 251 passed, 0 failed
forge build       # clean
cd ../frontend && npx tsc -b && npm run build && npm audit --omit=dev
npx playwright test   # 4 passed
```

## Commits in this session (on top of c3806ba)

- `3b4cf0e` NFT-01, NFT-02, NFT-03
- `c62b6b1` PS-02, PS-03
- `84ae114` REF-01
- `b5ea4f7` REF-02
- `99174c0` VEST-01a (cap; also added revokeSchedule, removed in follow-up — see VEST-01b)
- `4b2940a` SCR-01, SCR-02, SCR-03
- `65d950d` DOC-01, DOC-02, VEST-02, VEST-03, PS-01 note

## Addendum — 30 November 2026 (funding plan + pull-payment UI)

Commits: `d413409` (deploy script + docs), `a7be4d4` (frontend
pull-payment UI). Nothing deployed, pushed or merged. Verified after
both commits: forge test 251/251, tsc 0 errors, build exit 0 (largest
chunk 404.94 kB), lint 0 errors (31 warnings), Playwright e2e 4/4.
Anvil dry-run of the deploy script (no broadcast, distinct royalty
receiver and fee recipient, neither the deployer): script ran
successfully, deployer balance exactly 66,650,000 ether, presale
`isFunded()` true, public sale `isFunded()` true.

### Correction: the ABI claim in this report is wrong

The "Verified OK" section above says all 7 frontend ABIs are
"byte-identical to `contracts/out/`". That is WRONG. The frontend
ABIs are the OLD (v5) ABIs. `contracts/out/` has functions the
frontend lacks (counts measured live on this branch; they moved
since this note was first written — the frontend gained
`pendingWithdrawals`/`withdraw` in the pull-payment UI,
`revokeSchedule` was removed, and `priorityUsed` was added):

- Marketplace (3): `rescueStuckBNB`, `totalEscrowed`,
  `totalPendingWithdrawals`.
- ReferralManager (2): `rescueExcess`, `totalOwed`.
- VestingTreasury (1): `MAX_SCHEDULES`.
- PublicSale (1): `priorityUsed`.
- AethrionGenesisNFT, AethrionToken, GenesisPresale:
  identical, no diff.

### What breaks against the deployed v5 testnet contracts

The frontend as-is does NOT break against v5: it uses the old ABIs
and matches the deployed bytecode. The breaks come only from the new
pull-payment UI added in `a7be4d4`:

- `Marketplace.pendingWithdrawals(address)` (read) does NOT exist in
  the deployed v5 Marketplace bytecode (`0x50374cdFd6f8F71A521F493259E13DFaf9B8Fa61`),
  so the pending-balance read fails against v5 until a redeploy. The
  UI handles this: the balance renders "—" with a note that the
  deployed contract predates pull payments, and the Withdraw button
  stays disabled.
- `Marketplace.withdraw()` (write) does NOT exist in the deployed v5
  bytecode either, so a withdraw transaction would revert against v5.
  The button is disabled while the read errors, so it cannot be sent.
- The other new contract functions (`rescueStuckBNB`,
  `totalEscrowed`, `totalPendingWithdrawals`, `rescueExcess`,
  `totalOwed`, `MAX_SCHEDULES`, `priorityUsed`) are not called by
  the frontend, so they break nothing. (`revokeSchedule` was in
  this list; it no longer exists — removed in the follow-up.)
- The buy / acceptOffer flows are unchanged and work on both v5
  (push) and the new contract (pull): on the new contract the
  proceeds land in `pendingWithdrawals` instead of being pushed.

### New funding plan (replaces SCR-02)

Variant A of `contracts/script/DeployGenesis.s.sol` now funds, in
order, asserting the balance after each step: presale 50,000,000
(`isFunded()` + balance), public sale 33,350,000 (`isFunded()` +
balance), VestingTreasury 850,000,000 (the full D4 total; the owner
creates the 7 schedules after deploy), deployer remainder 66,650,000
(balance assert). 50 + 33.35 + 850 + 66.65 = 1,000M exactly. No
separate marketing or liquidity transfers: marketing is vesting
schedule 4 (inside the 850M); liquidity is seeded at launch from the
deployer's 66.65M remainder plus the 33.35M presale remainder
recovery (66.65M + 33.35M = 100M, the D6 allocation). The
`TREASURY_WALLET` / `MARKETING_WALLET` / `LIQUIDITY_WALLET` env vars
and the 666.65M placeholder pool are deleted. `FEE_RECIPIENT` is now
a required deploy parameter (like `ROYALTY_RECEIVER` already was):
neither the royalty receiver nor the fee recipient need be the
deployer. README, `docs/AETHRION-2.0-Allocation-Ledger.md` and
`docs/TESTNET-DEPLOY-CHECKLIST.md` are updated to match. The
deployer's CURRENT on-chain balance is 66,750,000 (66.65M funding
remainder + 100,000 from the smoke-test releases); the funding-plan
remainder is 66,650,000.
