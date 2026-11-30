# AETHRION: The Genesis Protocol

AETHRION is an NFT and token ecosystem on BNB Smart Chain. It has one NFT collection, one token, two claim sales, a referral program, a vesting treasury, and a marketplace. The live deployment runs on BSC Testnet (chain 97). Mainnet is not deployed.

Live site: https://aethrion.pages.dev

Launch is planned for 30 December 2026. That date is a plan, not a completed event. Minting and claims open only when the owner enables them.

## Status

- Version 6 contracts are deployed on BSC Testnet (chain 97) and verified exact_match on Sourcify (30 November 2026). They replace v5, which stays live as history.
- The Foundry suite passes 252 of 252 tests across 17 suites. This result was measured on 30 November 2026.
- The VestingTreasury holds 850,000,000 $AETHR. The 7 D4 schedules must be re-created by the admin wallet on the new VestingTreasury; they start 30 December 2026 at 00:00 UTC.
- The Marketplace activation gate is closed. It opens only after mint and presale close.
- No independent security audit exists. The project has had internal reviews (26 and 28 November 2026) and Slither static analysis. Nothing here is marketed as audited.

## The NFT collection: 50,000 Genesis NFTs

The collection has a fixed supply of 50,000 NFTs.

| Group | Count | Price | Per wallet |
| --- | --- | --- | --- |
| Genesis Pass | 333 | Free (0 BNB) | 1 |
| Standard NFT | 49,667 | 0.002 BNB each | Counts toward the combined cap |
| Combined cap | 50,000 | | 25 NFTs per wallet, free and paid together |

Token IDs 1 to 333 are Genesis Passes. Token IDs 334 to 50,000 are Standard NFTs.

One Genesis Pass per wallet. The only mint paths are freeMint (1 Genesis Pass per wallet) and paidMint (Standard NFTs). There is no controller mint and no minter role: mint() and setMinter() were removed in the audit follow-up (30 November 2026), so a second Genesis Pass for the same wallet is impossible by construction.

Only a Genesis Pass qualifies its holder for a Genesis Presale claim. A Standard NFT qualifies its holder for the Public Sale priority window. It does not qualify for the presale.

Minting pays no token rewards. No $AETHR is distributed when an NFT is minted. The only way to receive $AETHR before launch is a presale or public sale claim.

Live testnet state on v6 (30 November 2026): 0 NFTs minted, 0 presale claims, 0 public sale claims. The v5 smoke-test state (4 NFTs minted, 2 presale claims, 2 public sale claims) is history. Read current counts from the chain, not from this file.

## The token: $AETHR

$AETHR is an ERC-20 token (BEP-20 compatible). The supply is fixed at 1,000,000,000 tokens. It has 18 decimals. The full supply was minted once at deployment to the deployer. There is no owner mint function and no hidden minting.

The token contract records a nine-way allocation. The nine values sum to exactly 1,000,000,000. The test `test_allocationConstantsSumToOneBillion` in `AethrionToken.t.sol` proves the sum.

| Allocation | Tokens | Share |
| --- | --- | --- |
| Public sale | 50,000,000 | 5% |
| Liquidity | 100,000,000 | 10% |
| Ecosystem and builder grants | 200,000,000 | 20% |
| Treasury and operations | 120,000,000 | 12% |
| Team and contributors | 100,000,000 | 10% |
| Marketing and partnerships | 50,000,000 | 5% |
| Community and Genesis rewards | 150,000,000 | 15% |
| Protocol utility and adoption | 150,000,000 | 15% |
| Strategic reserve | 80,000,000 | 8% |
| Total | 1,000,000,000 | 100% |

This nine-way split supersedes the earlier seven-way split (public sale 50M, liquidity 150M, ecosystem 250M, treasury 150M, team 100M, marketing 50M, community 250M). The earlier split lives only in the retired v1 to v4 token contracts. Those contracts stay on chain as history. They are not the live token.

## Genesis Presale: 333 claims

The Genesis Presale is claim based. One unused Genesis Pass equals one claim.

- Price: exactly 0.01 BNB per claim.
- Tokens per claim: 50,000 $AETHR.
- Maximum claims: 333.
- Maximum allocation: 16,650,000 $AETHR (333 times 50,000).
- Presale reserve: 50,000,000 $AETHR. The reserve is larger than the maximum allocation. The unallocated remainder is 33,350,000 $AETHR. The owner recovers it with `recoverRemainder` after launch. Recovery is capped at the unallocated amount.
- Release: 100% at launch. Each claimer releases their own tokens. Release pays only the original claimer.
- Claims are gated by `claimsEnabled`, not by a time window. There is no presale time window.
- Launch is once only. It requires claims closed and the full 50,000,000 reserve funded.

Maximum presale proceeds, if all 333 claims sell: 3.33 BNB gross.

## Public Sale: 667 claims

The Public Sale is a separate contract. It sells the remainder of the public sale bucket.

- Price: exactly 0.015 BNB per claim.
- Tokens per claim: 50,000 $AETHR.
- Maximum claims: 667.
- Maximum allocation: 33,350,000 $AETHR (667 times 50,000).
- Priority window: while it is open, a claim requires a Standard NFT the caller owns. A Genesis Pass ID does not qualify. After the window ends, claims open to the general public.
- Release: 100% at launch, same as the presale. Each claimer releases their own tokens.
- Launch is once only. It requires claims closed and the full 33,350,000 reserve funded.

Maximum public sale proceeds, if all 667 claims sell: 10.005 BNB gross.

Together, the two sales can raise at most 13.335 BNB gross. Referral commissions come out of that total (see below).

## Referral program: 10% in BNB

A buyer can record one permanent referrer. The referrer stays the same across both sales. Self referral reverts.

- Presale claim: 0.001 BNB to the referrer, 0.009 BNB to the project.
- Public sale claim: 0.0015 BNB to the referrer, 0.0135 BNB to the project.
- Commissions are withdrawable by the referrer at any time. The ReferralManager has no pause function by design. Commissions must never freeze.

Maximum referral commissions, if every one of the 1,000 claims is referred: 1.3335 BNB.

## Vesting: 7 schedules, 850,000,000 $AETHR

The VestingTreasury holds exactly 850,000,000 $AETHR. All seven schedules were created on chain on 30 November 2026. Each schedule starts 30 December 2026 at 00:00 UTC (unix 1798588800).

| ID | Bucket | Tokens | Beneficiary | Cliff | Duration |
| --- | --- | --- | --- | --- | --- |
| 1 | Team and contributors | 100,000,000 | 0xFB92c7612444d69f9C03d1a2bE937D64B21035E8 | 365 days | 1,095 days |
| 2 | Ecosystem and builder grants | 200,000,000 | 0x423C959374639621d2810848bBeE34E113570Fd6 | 182 days | 1,277 days |
| 3 | Treasury and operations | 120,000,000 | 0x1205924b25eFAaC77e160D9f7ce62eaCcFe42496 | 182 days | 1,460 days |
| 4 | Marketing and partnerships | 50,000,000 | 0x00dcfC7FD716fb9D2079F41c2dc1eCd42F942Bc0 | 91 days | 1,095 days |
| 5 | Community and Genesis rewards | 150,000,000 | 0x0CBcb381806D60772145bdb120Bf1BFD07437e8A | 0 days | 1,460 days |
| 6 | Protocol utility and adoption | 150,000,000 | 0xC0185B5cA87b3EAD7DA808347983058052Bed5A0 | 0 days | 1,460 days |
| 7 | Strategic reserve | 80,000,000 | 0xd19e0021D58c8C10bd8c54134629289a1804e740 | 365 days | 1,460 days |

Cliffs run from the start date. Release is linear after the cliff, except for the community bucket. The community bucket is a program envelope, not a linear payout: distributions follow the community rewards design in `docs/AETHRION-2.0-Community-Rewards-Design.md`.

The two buckets outside vesting are the public sale (50,000,000, released 100% at launch per claim) and liquidity (100,000,000, controlled deployment, not vesting). 850,000,000 plus 50,000,000 plus 100,000,000 equals 1,000,000,000.

Community rewards rules decided 28 November 2026 (D5): holder rewards need 1 Standard NFT at the snapshot block. Snapshots run monthly. The first snapshot is 30 January 2027. Holder rounds are capped at 2,500,000 $AETHR per round and 1,000 $AETHR per wallet per round (20 rounds from the 50,000,000 holder budget). The program operator is the owner wallet. Distribution is manual, with published on-chain records, until the distributor contract ships in Phase 2.

## Marketplace: 2.5% fee

The Marketplace trades Genesis NFTs. It is deployed, but its activation gate is closed. It activates only after mint and presale close.

- Marketplace fee: 2.5% (250 bps, capped at 10%). The fee is set by the owner.
- Royalty: 5% by default through EIP-2981, configurable up to 10%. The royalty receiver is the deployer.
- Seller proceeds on a sale: price minus fee minus royalty. On a 1 BNB sale, that is 0.025 BNB fee, 0.05 BNB royalty, 0.925 BNB to the seller.
- Offers: a buyer can make an offer. The offer escrows its full BNB amount in the contract. The listing owner accepts, or the offerer cancels for a full refund. Expired or cancelled offers cannot be accepted. One active offer per offerer per token.
- Listings, offers, and cancellations are gated by activation and pause, except that cancelling an offer stays available so escrowed funds are always reclaimable.

## Live contracts (BSC Testnet, chain 97, v6)

All seven contracts are verified exact_match on Sourcify. The deployment record is `contracts/deployments/testnet-97-v6.json` (the v5 record is `testnet-97.json`).

| Contract | Address |
| --- | --- |
| AethrionToken ($AETHR) | 0x847Af717710F469EdC488db8ef8C9bf1E881d5F8 |
| VestingTreasury | 0xd9931cC3fb6dA2E6c48C4E7770Cb6DF3d0c38041 |
| AethrionGenesisNFT | 0xfe33606322423d7ef69363dE9003B6e8Ed030594 |
| ReferralManager | 0x3EA06B964Bf6C87C815d01d919cb7522645c11e5 |
| GenesisPresale | 0x9bB9382AFd64897F5C7F30b615F15c0FE0808F3D |
| PublicSale | 0xcb5FCb7c39Ac947C2800CD4E57626C49229447eE |
| Marketplace | 0xEBfC66533529FBE82eF70289a166a0cC0405cF84 |

Owner of all seven contracts: 0xFB92c7612444d69f9C03d1a2bE937D64B21035E8 (the admin wallet). The deployer is 0x91E02A06659BC8512180A741D55e471cC0b66CdD. Royalty receiver, Marketplace fee recipient, and treasury are all the admin wallet.

Earlier deployments (v1 to v5) stay live on chain 97 as history. Their records are `contracts/deployments/testnet-97-v1.json` through `testnet-97-v4.json` and `testnet-97.json` (v5). The v6 token is the only live $AETHR token in this project. The site does not read the old contracts.

## Liquidity plan (D6, decided, not yet executed)

Liquidity is planned, not live. No pool exists.

- Venue: PancakeSwap V2, pair AETHR/WBNB.
- Initial pool: 20,000,000 $AETHR plus 6 BNB at 0.0000003 BNB per $AETHR (the public sale price).
- The pool is seeded at launch from the BNB actually collected. If less than 6 BNB was collected, the token side scales down at the same price.
- LP lock: 12 months, with the lock and unlock date published.
- The remaining 80,000,000 liquidity tokens stay in reserve. Further releases need owner approval.

A 6 BNB pool is thin. A 1 BNB buy returns about 14.5% fewer tokens than the quoted price implies (about 14.3% before the 0.25% pool fee), and pushes the pool's price up about 36%. That limit is stated in `docs/AETHRION-2.0-Liquidity-Design-D6.md`. Read it before launch.

## Revenue limits (calculated, not promised)

These figures follow from the contract constants. They are maximums, not forecasts. No income is promised.

- Standard mint revenue at full sellout: 49,667 times 0.002 BNB equals 99.334 BNB.
- Sale proceeds at full sellout: 3.33 plus 10.005 equals 13.335 BNB gross.
- Total maximum primary revenue: 99.334 plus 13.335 equals 112.669 BNB gross, before referral commissions and fees.

## Local development

Clone with submodules (Foundry dependencies live in `contracts/lib/` as git submodules — OpenZeppelin and forge-std). A plain `git clone` leaves them empty and `forge build` fails:

```bash
git clone --recurse-submodules https://github.com/prasadreddys/aethrion.git
# or, on an existing checkout:
git submodule update --init --recursive
```

### Contracts (Foundry)

```bash
cd contracts
forge build
forge test
```

`forge test` runs the full suite: 222 tests across 14 suites. It passed 222 of 222 on 30 November 2026. Two of those tests read live testnet state through a fork (`test/GenesisFork.t.sol` and `test/AuditScratch-2026-11-26.t.sol`). They take their RPC from the `BSC_TESTNET_RPC_URL` environment variable, defaulting to `https://data-seed-prebsc-1-s1.binance.org:8545`, and fork at the latest block (no block is pinned). Their results depend on live state, so a future run can fail if live state moves. That is a test maintenance issue, not a contract defect.

### Frontend (React, TypeScript, Vite, Tailwind v4)

```bash
cd frontend
npm install
npm run dev
npm run build
npm run preview
```

Build runs `tsc -b && vite build`. Preview serves on port 4173. The frontend reads live values from the chain through wagmi and viem. It never overrides chain state.

Contract addresses for the site live in `frontend/src/config/contracts.ts`. ABIs live in `frontend/src/abis/` and come from the compiled contract output in `contracts/out/`. Regenerate them only if contract source changes.

Environment variables (see `frontend/.env.example`): `VITE_WALLETCONNECT_PROJECT_ID` and `VITE_ADMIN_ADDRESS` are public configuration, never secrets. `VITE_ADMIN_ADDRESS` is set to the admin wallet above.

## Deployment (testnet only)

The deploy script is `contracts/script/DeployGenesis.s.sol`. It refuses chain 56 (mainnet). A mainnet deployment needs its own explicit approval and a fresh audit of the redeployed contracts.

Testnet deploy, after explicit approval for that step:

```bash
cd contracts
forge build && forge test
forge script script/DeployGenesis.s.sol \
  --rpc-url https://data-seed-prebsc-1-s1.binance.org:8545 \
  --broadcast --account <keystore> \
  --with-gas-price "1 gwei" --priority-gas-price 100000000
```

Use a Foundry keystore (`--account`). Never put a raw private key on a command line. Record the deployed addresses in `contracts/deployments/testnet-97-v6.json` (v6; the v5 record is `testnet-97.json`). Verify each contract on Sourcify. Run the smoke tests in `docs/TESTNET-DEPLOY-CHECKLIST.md` before rewiring the frontend.

Deploy order in the script: token, vesting treasury, Genesis NFT, referral manager, presale, public sale, marketplace. Funding follows the 1B plan in `docs/AETHRION-2.0-Allocation-Ledger.md`: 50,000,000 to the presale, 33,350,000 to the public sale, 850,000,000 to vesting at deploy (the full D4 total, in place before the 7 schedules are created), and the remaining 66,650,000 stays with the deployer. Marketing is vesting schedule 4 (inside the 850M); liquidity is seeded at launch from the deployer's 66.65M remainder plus the 33.35M presale remainder recovery.

The v6 testnet deploy cost 0.0017669616 tBNB (17,669,616 gas). The v5 deploy cost 0.0014216952 tBNB (14,178,296 gas). Do not assume a redeploy costs the same. Measure it by simulation first.

## Security notes

- Ownership (D3, decided 28 November 2026): one owner wallet (the admin wallet 0xFB92c7612444d69f9C03d1a2bE937D64B21035E8) owns all seven contracts. There is no multisig. That key can launch, close claims, pause, change treasury and fee addresses, and withdraw proceeds. That is a recorded user decision, not an oversight. It is also a single point of failure. Guard the key accordingly.
- No contract in this repo is deployed on BNB Mainnet (chain 56). Nothing in this repo spends real BNB.
- The 28 November 2026 internal review found no new vulnerability. It recorded these open items: the v2 MintController still allows 26 NFTs per wallet (1 free plus 25 paid) on the retired v2 contracts, which are immutable; marketplace buys and `withdrawProceeds` use push payments, so a rejecting receiver can brick a buy or lock BNB until the owner changes the address; and the frontend bundle carries a chunk-size warning (performance only). None of these is urgent for testnet. Each needs its own user decision before mainnet.
- Earlier testnet tokens exist under the same name and symbol (v2, v3, v4, v5). They are history. The v6 token at 0x847Af717710F469EdC488db8ef8C9bf1E881d5F8 is the live one.
- Token metadata resolves from the base URI the owner sets with `setBaseURI`. The repo records checked for this audit do not confirm a base URI value. Confirm it on chain before launch.
- Staking is architecture only. It is not activated. No fixed APR is promised. No buybacks or dividends exist without a separately approved design.

## Implemented and planned

Implemented on testnet:

- Seven v6 contracts, deployed and Sourcify verified.
- NFT minting (free Genesis Pass and paid Standard), with the combined 25 per wallet cap.
- Genesis Presale and Public Sale claims, with referral commissions on both.
- Referral tracking and commission withdrawal.
- VestingTreasury funded with 850,000,000 $AETHR on chain; the 7 D4 schedules await re-creation by the admin wallet.
- Marketplace for the Genesis NFT, with listings, offers, fees, and royalty split. Activation gate closed.
- Live site at https://aethrion.pages.dev, reading chain state.
- Admin page gated by the configured admin wallet address.

Planned, not done:

- Mainnet deployment. Locked until explicit approval and a fresh audit.
- Public mint and sale launch. Launch is planned for 30 December 2026. Each launch window needs explicit approval at the time.
- Liquidity pool (D6). Planned for launch. No pool exists.
- Community rewards distributor contract (Phase 2). Distribution is manual until it ships.
- Cloudflare Workers and D1 indexing. Planned, not built. The site is a static frontend today.
- Staking. Architecture only, not activated.
- Independent security audit. Not done. Nothing is marketed as audited.

## Docs

- `docs/AETHRION-Architecture.md`: full technical specification.
- `docs/AETHRION-2.0-Allocation-Ledger.md`: the nine-way allocation, funding plan, and D4 vesting record.
- `docs/AETHRION-2.0-Vesting-Schedules.md`: vesting parameters per bucket.
- `docs/AETHRION-2.0-Community-Rewards-Design.md`: community rewards design and D5 rules.
- `docs/AETHRION-2.0-Liquidity-Design-D6.md`: liquidity design and D6 decisions.
- `docs/TESTNET-DEPLOY-CHECKLIST.md`: deploy and smoke test checklist.
- `contracts/deployments/testnet-97-v6.json`: the v6 deployment record (addresses, funding transactions). The v5 record is `testnet-97.json`.
- `files/AETHRION-Full-Audit-Report-2026-11-28.md` (goal files, outside this repo): the latest full audit report.

## What this README replaces

This README replaces the old root README, which described the retired spec: 7,777 NFTs, 222 free Genesis Passes, 25,000-token mint rewards, and a 150,000,000-token presale. None of those figures apply to the Genesis collection. Do not use them.
