# AETHRION: Architecture and Technical Specification

Living specification, updated 30 November 2026. Status: specification plus
implementation. Seven v5 Genesis contracts are deployed on BSC Testnet
(chain 97) and verified on Sourcify (222 Foundry tests passing,
0 failing, measured 30 November 2026 — 216 from the Phase 12 audit
plus 6 audit-fix regression tests). The single active collection is
AETHRION Genesis: 50,000 NFTs.

## 1. System overview

AETHRION is a premium NFT and token ecosystem on BNB Smart Chain. Three layers carry the system:

1. **On-chain layer.** Seven Solidity modules. The chain is the source of truth for NFT ownership, token balances, mint supply and presale claims.
2. **Application layer.** A premium website and dashboard (React + TypeScript + Tailwind, wagmi/viem), an admin panel, and — planned, not built — Cloudflare Workers + D1 for indexing, caching and presentation. Today the site is a static frontend; there is no Worker, no D1 database, and no backend code in the repo. The backend never overrides chain state.
3. **Content layer.** All 50,000 artwork images and metadata are published to Cloudflare R2 and serving publicly; the tokenURI base URI was set on BSC Testnet on 28 November 2026. No trait system and no IPFS pinning exist for it.

Network: BSC Testnet (chain 97) first for every contract. BSC Mainnet (chain 56) only after a security review and the user's explicit approval.

## 2. Tokenomics (verified)

Token: AETHRION. BEP-20 compatible ERC-20. Fixed maximum supply 1,000,000,000. Decimals 18. No owner mint beyond the fixed allocation. No hidden minting.

Allocation (exact, sums to 1,000,000,000):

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

Presale (claim-based):

- One unused Genesis Pass equals one claim: exactly 0.01 BNB for 50,000 $AETHR.
- Maximum claims: 333. Maximum initial allocation: 16,650,000 tokens.
- Presale reserve: 50,000,000 tokens. Unallocated remainder: 33,350,000 tokens, which fund the public sale — a separate deployed contract (`PublicSale`), not a mode of the presale: 667 claims at 0.015 BNB per 50,000 $AETHR.
- Referral: 10% commission in BNB, paid only on successful claims. 0.001 BNB to the referrer, 0.009 BNB to the project.
- Claims are gated by `claimsEnabled`, not by a time window. Release is 100% at launch, paid only to the original claimer.
- Recovery of the presale remainder is capped at the unallocated amount.

Minting pays no token rewards. The only way to receive $AETHR before launch is a presale or public sale claim.

Vesting:

- Team: 12-month cliff, then 36-month linear release.
- Treasury: held by the owner wallet. Decision D3 (28 November 2026): owner wallet only, no multisig.
- Ecosystem and community: all 7 vesting schedules were created on-chain on 30 November 2026 (decision D4), starting 30 December 2026; see the Allocation Ledger.
- Liquidity: decision D6 (28 November 2026): PancakeSwap V2, 20,000,000 $AETHR + 6 BNB at 0.0000003 BNB per $AETHR, 12-month LP lock, created at launch.
- Presale: 100% release at launch.
- Every vesting contract exposes claimable amounts and release schedules.

## 3. NFT collection

Supply: 50,000. Genesis Passes: 333, free, 1 per wallet. Standard NFTs: 49,667 at 0.002 BNB each. Free and paid count toward one combined cap of 25 NFTs per wallet. Only Genesis Pass NFTs qualify for the exclusive token presale.

Artwork: all 50,000 artwork images and metadata are published to Cloudflare R2 and serving publicly. The token URI base was set with `setBaseURI` on BSC Testnet on 28 November 2026, so token metadata resolves. There is no trait system and no reveal mechanism for this collection.

## 4. Smart contracts (seven modules)

All contracts use OpenZeppelin libraries at pinned versions, Solidity with Hardhat or Foundry, checks-effects-interactions, role-based access control, reentrancy guards, and safe NFT transfers. No unlimited admin mint. No hidden owner privileges. No private keys in frontend code.

### Contract A: AETHRION Token
BEP-20 compatible ERC-20. Fixed 1B maximum supply, minted once at deployment. 2.0 9-way allocation (see section 2). No owner mint function. Verified source code.

### Contract B: AETHRION Genesis NFT
ERC-721. Maximum supply 50,000: 333 Genesis Passes and 49,667 Standard NFTs. Token IDs, metadata URI, ownership, transfer, approval, EIP-2981 royalty interface (5% default, configurable up to 10%). One combined per-wallet cap of 25, free and paid together. Emergency pause.

### Contract C: Genesis Presale
Claim-based presale. One unused Genesis Pass equals one claim: exactly 0.01 BNB for 50,000 $AETHR. Maximum 333 claims, 16,650,000 tokens. Presale reserve 50,000,000, unallocated remainder 33,350,000. Claims gated by `claimsEnabled`. Launch is once-only and requires claims closed. Release pays only the original claimer. Remainder recovery is capped at the unallocated amount. Emergency pause.

### Contract D: Referral Manager
Referral tracking and commission payment. 10% of each presale payment goes to the referrer: 0.001 BNB per claim, 0.009 BNB to the project. One permanent referrer per buyer. Self-referrals are rejected. Commissions are withdrawable by the referrer at any time. No pause function by design: commissions must never be frozen.

### Contract E: Vesting and Treasury
Team vesting (12-month cliff, 36-month linear). Treasury controls. Holds the 100,000,000 team allocation. Owner-wallet authorisation for sensitive operations (decision D3, 28 November 2026: owner wallet only, no multisig). Transparent release schedules. All 7 vesting schedules were created on-chain on 30 November 2026 (decision D4); the contract holds 850,000,000 $AETHR.

### Contract F: PublicSale
Claim-based public sale. One claim equals 50,000 $AETHR for exactly 0.015 BNB. Maximum 667 claims, 33,350,000 tokens, funded from the presale remainder. Referral: 10% commission in BNB (0.0015 BNB to the referrer, 0.0135 BNB to the project). Claims gated by `claimsEnabled`. Launch is once-only and requires claims closed. Release pays only the original claimer. Emergency pause.

### Contract G: Marketplace
Secondary marketplace for the Genesis NFT. 2.5% fee, 5% default royalty (EIP-2981). Redeployed for the Genesis NFT on 30 November 2026 (`0x50374cdFd6f8F71A521F493259E13DFaf9B8Fa61`); activation gate is closed and no frontend UI exists yet.

## 5. Mint and presale flow

Free mint (Genesis Pass):

1. Verify wallet eligibility and the Genesis Pass allocation.
2. Enforce one free Genesis Pass per wallet.
3. Mint one Genesis Pass. No token reward is paid.
4. Record the mint transaction. The Pass now qualifies its holder for one presale claim.

Paid mint (Standard NFT):

1. Verify wallet balance and require exactly 0.002 BNB per NFT.
2. Support multiple NFTs in one transaction where gas limits permit.
3. Enforce the combined cap of 25 NFTs per wallet and the remaining Standard supply.
4. Mint the NFTs. No token reward is paid.
5. Record payment transactions.

Presale claim:

1. Verify the wallet holds an unused Genesis Pass.
2. Require exactly 0.01 BNB. Incorrect payment fails the transaction.
3. Allocate 50,000 $AETHR to the claimer, reserved until launch.
4. Credit 0.001 BNB to the referrer when one is recorded.
5. Record the claim transaction.

Release:

1. The owner launches the presale once, only after claims are closed.
2. Each claimer releases their own 50,000 $AETHR. Release pays only the original claimer.
3. Total released never exceeds total allocated.

Failure rule: a claim without an unused Genesis Pass fails. A second free claim from the same wallet fails. A self-referral fails. No duplicate claims are possible.

## 6. Website and dashboard (19 routes)

Design system: premium black and platinum, metallic chrome, electric violet, icy blue highlights, cinematic 3D environments, sophisticated typography, minimal professional interface, original geometric AETHRION insignia. Mobile-first, responsive on desktop, tablet and mobile. Reduced-motion support. No generic templates.

1. Home: animated hero, collection overview, live supply statistics, token information, launch status.
2. NFT Mint: free Genesis Pass, Standard mints, wallet eligibility, live supply, combined 25-per-wallet cap, presale eligibility.
3. Token Presale: claim terms, allocation, remaining claims, claim interface, transaction history.
4. Referrals: referral link, commissions earned, withdrawable balance, withdrawal.
5. User Dashboard: wallet address, NFT portfolio, token balances, presale claims, transaction history.
6. Tokenomics: full allocation, presale details, treasury, vesting, distribution schedules.
7. Roadmap: milestones with verified completion status.
8. Transparency: contract addresses, verified source code, supply data, presale allocations, vesting, liquidity information.
9. Documentation: technical architecture, tokenomics, security information, FAQs, user guides.
10. Admin Panel: live supply, presale allocation and proceeds, referral commissions, wallet activity, contract and security status, vesting schedules, event logs. Admin controls: pause Genesis NFT, pause presale. Owner-wallet approval for sensitive treasury and ownership operations (decision D3). Admin access is gated by a configured public admin wallet address (VITE_ADMIN_ADDRESS), set to 0xFB92c7612444d69f9C03d1a2bE937D64B21035E8 on 30 November 2026; the pause controls are additionally gated on the owner wallet, because only the owner wallet's pause transactions can succeed on-chain. No admin functions execute for ordinary users. No secret admin password in frontend source code.

Hero animation: the brief asks for an original seamless cinematic video (MP4 and WebM, looping, mobile fallback). This is a Phase 6 decision: a generated video or a lightweight animated canvas/CSS alternative on the free tier. No video is claimed as done until a file exists and is reviewed.

Wallet integration: wagmi/viem, WalletConnect-compatible support, MetaMask, Trust Wallet where supported. Connection, disconnection, network verification, network switching request, address display, token balance, NFT ownership, transaction status and hashes, block explorer links, clear errors, pending indicators. A transaction is never displayed as successful until the blockchain confirms it. No fabricated balances, supply numbers, transaction history or ownership.

## 7. Backend and infrastructure

Free tier only unless the user approves otherwise.

- Frontend hosting: Cloudflare Pages.
- API and indexing: Cloudflare Workers — planned, not built.
- Application records and indexed chain data: Cloudflare D1 — planned, not built.
- Media storage where appropriate: Cloudflare R2 — planned, not built.
- NFT artwork and metadata: all 50,000 artwork images and metadata are published to Cloudflare R2; the tokenURI base URI was set on 28 November 2026. IPFS pinning does not exist for this collection.
- Monitoring: blockchain event indexing, transaction verification, error monitoring, admin activity logs, contract health checks — planned, not built; the activity feed, event logs and admin monitoring currently have no data source.

The blockchain remains the source of truth for ownership, balances, mint supply and transactions. Databases hold indexing, caching, analytics and presentation only.

## 8. Security model

Controls: reentrancy protection, access control, safe arithmetic, input validation, wallet limit enforcement, supply enforcement, duplicate claim protection, safe NFT transfers, withdrawal protection, owner-wallet treasury control (D3), emergency pause, secure configuration, event emission, transaction monitoring, role separation.

Attack surfaces audited: reentrancy, unauthorised minting, presale allocation overflow, NFT supply overflow, wallet limit bypass, payment manipulation, unauthorised withdrawals, metadata manipulation, privileged role abuse.

Verification: 222 Foundry tests, all passing (30 November 2026). Slither static analysis ran during the 26 and 28 November 2026 reviews; findings were triaged. An independent security audit is obtained before the contracts are publicly marketed as audited. No test is marked passed without execution.

## 9. Test plan (acceptance gates)

NFT tests: first free Genesis Pass succeeds; second free claim from the same wallet fails; free allocation stops at 333; paid mint requires exactly 0.002 BNB per NFT; combined cap is 25 per wallet; total supply stops at 50,000; insufficient or incorrect payment fails.

Presale tests: claim requires an unused Genesis Pass; exact 0.01 BNB required; one claim per Pass; maximum 333 claims; allocation cap 16,650,000 cannot be exceeded; referrer receives 0.001 BNB; self-referral fails; launch requires claims closed; release pays only the original claimer; total released never exceeds total allocated.

Token tests: total supply never exceeds 1B; unauthorised minting fails; transfers work; presale price is accurate; referral split is accurate.

Frontend tests: wallet connect/disconnect, network switching, mint transactions, presale claim, referral display, mobile layouts, error handling.

## 10. Deployment plan

Testnet v5 deployment is complete (28 November 2026): seven Genesis contracts deployed to BSC Testnet (97), source verified on Sourcify, every user flow exercised end to end in smoke tests. Marketplace redeployed for the Genesis NFT on 30 November 2026. Deployment record: `contracts/deployments/testnet-97.json`. Deploy script: `contracts/script/DeployGenesis.s.sol`.

Next: security review, audit remediation, economic verification, launch readiness checklist.

Mainnet deployment preparation: the user reviews and approves the final deployment configuration first: contract addresses, compiler and dependency versions, deployment transaction hashes, gas estimates, constructor arguments, role assignments, token allocation verification, NFT supply verification, presale configuration, security test results, audit status, launch checklist. No mainnet contract is deployed without that approval.

Mint and presale public launch windows each need the user's explicit approval at the time.

## 11. Risks and open decisions

- Maximum Standard mint revenue at full sellout is 99.334 BNB (49,667 times 0.002). Maximum sale proceeds are 13.335 BNB (3.33 presale plus 10.005 public). Total maximum primary revenue is 112.669 BNB gross, before referral commissions and fees. The project economics are small by design; no income is promised.
- No audit exists yet. Static analysis (Slither) ran on 26 Nov 2026 and its findings were triaged. Nothing is marketed as audited until an independent audit is complete.
- No exchange listing, partnership, or liquidity lock is claimed. Any such claim needs verifiable evidence first.
- Decided: multisig is decided (D3, owner wallet only, no multisig). Vesting beneficiaries are decided (D4, 7 addresses, schedules created 30 November 2026). Community parameters are decided (D5). Liquidity venue and timing are decided (D6, PancakeSwap V2 at launch).
- Open decisions: Genesis token URI base (set 28 November 2026, confirm on chain), presale and mint public launch windows, project domain and GitHub repo name.

## 12. Phase 1 completion checklist

- [x] Architecture and technical specification (this document).
- [x] Economics verified by computation against the Genesis specification.
- [x] Repository created on GitHub at github.com/prasadreddys/aethrion.
- [x] Brand identity: insignia, colour tokens, typography scale.
- [x] Development changelog started (`CHANGELOG.md`).
