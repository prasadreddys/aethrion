# AETHRION 2.0 — Community Rewards Design

AETHRION 2.0, written 27 Nov 2026 (Phase 1). Design only: no reward
distributor contract is implemented in Phase 1. The community bucket is
150,000,000 AETHR (15% of supply), split into four sub-budgets. This is
a budget allocation inside the existing community bucket, not additional
supply.

## Sub-budgets

| Program | Budget |
|---|---|
| Standard NFT holder rewards | 50,000,000 |
| Community missions | 40,000,000 |
| Builder and contributor rewards | 35,000,000 |
| Community engagement programs | 25,000,000 |
| **TOTAL** | **150,000,000** |

## Hard rules (from the 2.0 brief)

- **No automatic distribution on NFT mint.** Standard NFT minting
  distributes NO tokens. This explicitly supersedes the earlier idea of
  a 5,000 $AETHR claim per Standard mint (Better Launch Plan Step 2);
  that idea existed only in frontend copy, was never in a contract, and
  is removed by the 2.0 brief.
- **No guaranteed individual rewards.** Holding a Standard NFT gives
  eligibility (premium membership, public-sale priority, community
  reward eligibility, exclusive missions, governance eligibility,
  future staking eligibility, ecosystem access, partner benefits,
  referral commission eligibility, marketplace access). It does not
  promise any individual a fixed token amount.
- **No double claims, no duplicate allocations.** Every distribution is
  claim-tracked; a reward once claimed cannot be claimed again.
- **No unfunded staking.** Staking is architecture only in 2.0 and is
  not activated; no fixed APR is promised.
- **No buybacks or dividends** without a separately approved economic
  and legal design.

## Design

### 1. Standard NFT holder rewards — 50,000,000

Periodic reward rounds for Standard NFT holders, sized by the program
operator within the 50,000,000 budget. Eligibility is proven by a
snapshot: wallets holding at least one Standard NFT at the snapshot
block. Distribution is per round, with a published per-round cap and a
published per-wallet cap, so no round can exceed its budget and no
wallet can take more than its cap. Rewards are claimed through a
distributor contract (Phase 2+) that records each claim on-chain;
unclaimed round allocations return to the program budget at the round's
close. Vesting applies where the round's rules say so (for example, a
large round may release 50% at claim and 50% after 90 days); the default
is immediate release at claim.

### 2. Community missions — 40,000,000

Missions are published tasks with a fixed reward and a fixed
participant cap (for example: "complete the onboarding quest",
"submit a verified bug report", "translate the docs"). A mission is
open only while its cap is unfilled; completion is verified by a
verifiable activity check (on-chain action, submitted evidence reviewed
by the operator, or an automated check where one exists). Each wallet
may complete each mission once. Mission rewards are claimed through the
distributor contract and recorded on-chain. The mission list, reward,
cap and verification rule are published before the mission opens.

### 3. Builder and contributor rewards — 35,000,000

Rewards for shipped work: code, integrations, content, tooling,
documentation, and other contributions the operator accepts. A
contribution is proposed, reviewed, and priced by the operator before
any tokens move; pricing is published with the acceptance. Large
rewards (operator-defined threshold) vest linearly over a published
period instead of paying out at once. Every payment is a public
on-chain transaction from the program operator with the contribution
reference in the program's public record.

### 4. Community engagement programs — 25,000,000

Recurring engagement: AMAs, community calls, content contests, referral
drives that are not the on-chain referral program, and similar programs.
Each program round publishes its rules, reward pool, participant cap
and winner selection method before it starts. Winners are selected by
the published method (judged, voted, or random from eligible entries);
selection is verifiable from the published entries. Rewards are claimed
through the distributor contract and recorded on-chain.

## Controls (apply to all four programs)

- **Published eligibility criteria.** Every round, mission and program
  publishes who qualifies, before it opens.
- **Snapshot or verifiable activity checks.** NFT holding is proven by
  snapshot at a published block; mission completion is proven by a
  verifiable on-chain action or reviewed evidence.
- **Sybil protection.** One reward per wallet per round/mission unless
  the rules state otherwise; the operator may require a minimum holding
  period, a minimum activity history, or a proof-of-personhood step for
  high-value rounds. Exact rules are set per program by the operator.
- **Claim tracking.** Every claim is recorded on-chain against the
  wallet and the round/mission ID; a second claim for the same ID
  reverts.
- **Distribution limits.** Every round and program has a hard budget cap
  enforced by the distributor contract; the contract cannot pay more
  than the funded amount for that round.
- **Vesting where appropriate.** Large or long-horizon rewards vest
  linearly over a published period instead of paying out at once.
- **Public transaction records.** Every distribution is an on-chain
  transaction; the program publishes the round rules, the snapshot
  block, the eligible list, and the distribution transactions.

## Decided rules (D5, approved by the user 28 Nov 2026)

1. Eligibility: holder rewards need 1 Standard NFT at the snapshot block; no holding period for round 1, 7 days from round 2. Missions are open to any wallet, once each.
2. Snapshot cadence: monthly, first snapshot 30 January 2027.
3. Claim process: manual distribution by the operator with published on-chain records until the distributor contract ships in Phase 2, then the contract takes over.
4. Per-round and per-wallet caps for holder rewards: 2,500,000 per round, 1,000 per wallet per round (20 rounds from the 50,000,000 budget).
5. Mission review: the operator reviews submitted evidence within 7 days and publishes acceptances in a public mission log.
6. Builder vesting threshold: rewards above 100,000 $AETHR vest linearly over 6 months; below that, paid at once.
7. Program operator: the owner wallet (deployer wallet, per D3 owner-wallet-only decision). Single wallet, no multisig.
8. Holder rounds start after launch, not before. First round is the January 2027 snapshot.
