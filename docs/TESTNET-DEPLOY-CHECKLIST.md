# AETHRION Testnet Deploy Checklist

Status: **Genesis DEPLOYED and SMOKE-TESTED 2026-11-26 ~09:36 IST (Variant A, fresh token) — all five Genesis contracts live on BSC
Testnet (chain 97), verified on Sourcify (exact_match), full claim → launch → release cycle proven on-chain.**
Deployment record: `contracts/deployments/testnet-97.json`. The deploy script is
`contracts/script/DeployGenesis.s.sol`. The script hard-refuses chain 56
(mainnet). Mainnet is a separate decision and a separate approval.

## 0. Live deployment — Genesis (26 Nov 2026, Variant A, fresh token)

| Contract | Address | Deploy tx |
|----------|---------|-----------|
| AethrionToken (fresh) | 0xD4596B08b67574A62696d7dc41fEff8B584cC098 | 0x02bcdc6e4ea171b37ed420a667da671b68248e451df4a1d7297856dad7ba1792 |
| VestingTreasury (fresh) | 0xd230BCE375FdDEd0582eaB4EC5FFA12BD595da11 | 0x6a8cf70660abcd236135eb67827314c2316adfea42b6ea9568a855f69b8d3ccf |
| AethrionGenesisNFT | 0x57704F20e5367b7577F134afCDDAAD436e3c97f5 | 0x3bbe2fe32b651048c576ef03c9ad6d35e01306831e39385e7c200959dcbcabec |
| ReferralManager | 0xAD66b3E1eD1588B923Ae29DFF882Aab42d81eF4f | 0xbf3e81db6e20873ecd1645563fbb65d4e747c4df86a0a662c670a56235ce2b75 |
| GenesisPresale | 0xF8A64564Ed165BcE65E6547812A49632E0B1C9dC | 0xae887387a4ab8c3d25a591b9f21b51c068f08e861b22f78902af84be85d816a7 |

- Deployer: **0x91E02A06659BC8512180A741D55e471cC0b66CdD** (same testnet-only wallet; keystore + password in goal `hidden_files/deployer/`, mode 600). Owner, treasury and royalty receiver are the deployer as a **testnet placeholder** — transferable later to a multisig.
- Funding (full 1B plan, Variant A): 50M to the presale, 100M to vesting, 650M/50M/150M to the treasury/marketing/liquidity wallets, which default to the deployer until the multisig exists — so the deployer keeps 850,000,000. Presale `isFunded()` true.
- Deploy cost: **10,498,138 gas, 0.0010498138 tBNB actual** (matches the anvil-fork simulation exactly; the 1 gwei flag estimated 0.0105 tBNB, but the chain charged an effective 0.1 gwei). Deployer balance 0.0383816584 → 0.0373318446 tBNB.
- No presale time window: GenesisPresale claims are gated by `claimsEnabled`, not timestamps. No base URI (no Genesis artwork exists yet). Deployed with minting disabled and claims closed.
- Verification: **all 5 exact_match on Sourcify** (creation + runtime). VestingTreasury needed a retry after two proxy tunnel failures. BscScan direct verification does NOT work — see §7 lessons.
- Smoke tests (deployer wallet, COMPLETE — all 10 steps passed, corrected order): claim before openClaims reverts `ClaimsNotOpen` (0x3b036449) as expected; `openClaims()` (tx 0x244f15dfc12f2e9cff84efb605283b66f3eeb026e6455bd9bc6d65ac36f570b2, status 1); first `freeMint()` attempt reverted `MintingNotEnabled` (0x3990ac68) — the prescribed order ran freeMint BEFORE `enableMinting()`, but the contract requires minting enabled first; the contract behaved as designed, so the order was corrected to enableMinting first. `enableMinting()` (tx 0x78558e32eeba0cae3d6b40d78e49788c42f68e019289d1f31599c95d32fc0289); `freeMint()` → Genesis #1 (tx 0x6574b7dfa18c865eb06a5574535c89758dd12963c2044ba30d5fbe8cb48d2bf7); `claim(1, zero)` with 0.01 tBNB → 50,000 reserved (tx 0x3fd6a0452e3f3c5f39a94e2363e6617de7bef9fb4c167dcbd71f4553d98dfd78); `closeClaims()` (tx 0x14b4b78dc8d0a94cad0e88e3c48682170e86f78fd1aeaf5cd8606a75ce9355de); `paidMint(1)` with 0.002 tBNB → Standard #778 (tx 0x4a2aaad81a081656fbbd9da5f96cbf644cbae80e991b60f08ac7b3d199e392d1); `launch()` (tx 0x25ae76934bf32b6c951c1cbf3ee69d94b5c8b793d5b52fad151c8041a0ad12e9); `release(1)` → exactly 50,000 to the deployer (tx 0xeea5f5b814abc6d83ee12fee2f7107727b319448b8d356b56bcc32b956678f56). Final state: totalMinted 2, totalClaims 1, totalAllocated 50,000, totalReleased 50,000, claimsEnabled false, launched true, mintingEnabled true, presale balance 49,950,000, deployer 850,050,000 tokens and 0.0246000376 tBNB. NFT #1 isGenesis true, #778 isGenesis false, both owned by the deployer.

## 0b. Retired deployments (historical record)

The earlier v2 and v1 deployments are retired. Their contracts are not
part of the active project and must not be rewired into the site. The
full records stay in `contracts/deployments/testnet-97-v2.json` (v2) and
`contracts/deployments/testnet-97-v1.json` (v1).

## 1. Deployment order and wiring (established by the Genesis deploy)

The script deploys in this order because each step needs the previous
contract's address:

| # | Contract | Constructor inputs | Needs |
|---|----------|--------------------|-------|
| 1 | AethrionToken | initialHolder = deployer | — (mints the full 1B to the deployer) |
| 2 | VestingTreasury | token | Token address |
| 3 | AethrionGenesisNFT | royaltyReceiver, treasury | — (EIP-2981 royalty 5% to the receiver) |
| 4 | ReferralManager | — | — |
| 5 | GenesisPresale | token, nft, treasury, referralManager | Token + NFT + treasury + referral manager |

Post-deploy wiring, all inside the same script run, in this order:

1. `referrals.setPresale(presale)` — without this no claim can ever
   credit a referral commission.
2. Fund the presale with **exactly 50,000,000** tokens. The script
   asserts `presale.isFunded()` before continuing.
3. Fund vesting with **exactly 100,000,000** tokens (team allocation).
4. Fund the treasury wallet (**650,000,000**), marketing wallet
   (**50,000,000**) and liquidity wallet (**150,000,000**). While the
   multisig does not exist these default to the deployer, which then
   keeps 850,000,000. Moving them to the multisig wallets is a treasury
   action after deployment, per the published allocation.
5. `nft.setBaseURI(baseURI)` — only when `BASE_URI` is supplied. Empty
   means metadata stays unrevealed until the owner sets it later.
6. Minting and claims BOTH stay closed at deploy (defaults false); the
   owner opens them later only when the launch sequence is approved.
7. `transferOwnership(owner)` on **all five** contracts to the owner
   (multisig) address. After this the deployer can no longer pause, close,
   withdraw or reconfigure anything.

What the script deliberately does **not** do:

- It does **not** create vesting schedules. Team/ecosystem/community
  schedules are created later by the owner via `createVesting`
  (team default: 12-month cliff, then 36 months linear).
- It does **not** open claims or enable minting. Both stay closed until
  the owner approves the launch sequence.

Launch sequence (same rule as the live smoke test):

1. Deploy (minting disabled, claims closed).
2. Owner opens claims with `GenesisPresale.openClaims()`.
3. Presale smoke test: claim with a Genesis Pass, confirm 50,000 tokens
   reserved and the 0.001 / 0.009 BNB split.
4. Owner closes claims with `closeClaims()`, then launches with
   `GenesisPresale.launch()` (requires the full 50M reserve funded;
   callable once).
5. Owner enables minting with `AethrionGenesisNFT.enableMinting()` when
   the mint is approved.

Corrected order, enforced by the contracts: `enableMinting` BEFORE
`freeMint` (freeMint reverts otherwise), and `closeClaims` BEFORE
`launch` (launch reverts otherwise).

## 2. Inputs the user must supply

| Input | Env var | Status | Question for the user |
|-------|---------|--------|-----------------------|
| Owner / multisig address | `OWNER` | **Undecided** | Which address (ideally a 2-of-3 multisig) receives ownership of all five contracts? |
| Deployer wallet | (broadcast sender) | **Undecided** | Which wallet deploys and pays gas? It must hold testnet BNB (see §3) and will briefly hold the full 1B supply. Use a Foundry keystore (`--account`), never a raw private key on the command line. |
| Treasury address | `TREASURY` | **Undecided** | Which address receives mint + presale BNB proceeds? |
| NFT royalty receiver | `ROYALTY_RECEIVER` | **Undecided** | Which address receives the 5% EIP-2981 royalty? |
| Treasury / marketing / liquidity wallets | `TREASURY_WALLET`, `MARKETING_WALLET`, `LIQUIDITY_WALLET` | **Undecided** | Multisig wallets for the allocation buckets (Variant A only). Default: the deployer, as placeholder until the multisig exists. |
| NFT base URI | `BASE_URI` | **Undecided** | IPFS base URI for metadata, e.g. `ipfs://<cid>/`. No Genesis artwork exists yet. Empty = deploy without a base URI and set it later. |
| WalletConnect project ID | `VITE_WALLETCONNECT_PROJECT_ID` | **Undecided** | Site-side only, not a deploy input. Without it injected wallets still work and the site shows "WalletConnect not configured". |
| Admin wallet address | `VITE_ADMIN_ADDRESS` | **Undecided** | Site-side only (frontend `.env`). Empty = no wallet is treated as admin. |

Decided already: chain (BSC Testnet 97 first), token name/symbol
(AETHRION / $AETHR), NFT name/symbol (AETHRION Genesis / AETHRION),
economics (50,000 NFTs, 333 free Genesis Passes + 49,667 Standard at
0.002 BNB, max 25/wallet combined, presale 0.01 BNB = 50,000 $AETHR,
max 333 claims, 16,650,000 tokens, 5% royalty).

Variant B (`REUSE_V2_TOKEN=1`) reuses the retired v2 token and is not
used. Variant A (fresh token, full funding) is the deployment.

## 3. Testnet BNB needed

Measured on the live Genesis deploy: **10,498,138 gas, 0.0010498138
tBNB actual** (matches the anvil-fork simulation exactly; the 1 gwei
flag estimated 0.0105 tBNB, but the chain charged an effective 0.1
gwei). Fund the deployer with **at least 0.1 tBNB** (0.2 tBNB is
comfortable: it also covers a verification retry and the smoke-test
mints/claims below). Get testnet BNB from the official BSC Testnet
faucet.

## 4. Ordered steps

### Preflight
1. Confirm the inputs in §2 are decided and written down.
2. Confirm the deployer wallet holds at least 0.1 tBNB on BSC Testnet.
3. `cd repo/contracts && forge build && forge test` — expect 168/168.
4. Confirm `git status` is clean on the deploy commit and no contract
   source changed since the last test run.

### Deploy (after the user's explicit testnet go-ahead)
5. Run from `repo/contracts`, with the env vars from §2:
   ```
   OWNER=<multisig> TREASURY=<treasury> ROYALTY_RECEIVER=<royalty> \
   [BASE_URI=<uri>] \
   forge script script/DeployGenesis.s.sol \
     --rpc-url https://data-seed-prebsc-1-s1.binance.org:8545 \
     --broadcast --account <keystore> \
     --with-gas-price "1 gwei" --priority-gas-price 100000000
   ```
   The script refuses chain 56, so a wrong-network accident cannot deploy to mainnet. Verify later on Sourcify (BscScan direct verification does not work for chain 97 — see §7 lessons).
6. Save the printed addresses and the broadcast file
   (`broadcast/DeployGenesis.s.sol/97/run-latest.json`). Record all five
   addresses in the deployment record
   (`contracts/deployments/testnet-97.json`).

### Verify on Sourcify
7. Confirm all five contracts show exact_match on Sourcify.
8. Read back on-chain: `totalSupply` = 1,000,000,000; presale balance
   = 50,000,000 and `isFunded()` true; vesting balance = 100,000,000;
   `mintingEnabled()` false; `claimsEnabled()` false; `owner()` of all
   five = the multisig; `royaltyInfo(1, 1 ether)` = (royalty receiver,
   0.05 ether). Presale parameters: `CLAIM_PRICE` 0.01 ether,
   `TOKENS_PER_CLAIM` 50,000 ether, `MAX_CLAIMS` 333.

### Smoke-test on testnet (small amounts, testnet only — corrected order)
9. Owner opens claims with `presale.openClaims()`; confirm
   `claimsEnabled()` is true.
10. Owner calls `nft.enableMinting()`; confirm `mintingEnabled()` is
    true.
11. Free mint from a test wallet: NFT balance 1 (Genesis Pass #1).
12. Claim with the Genesis Pass (0.01 tBNB): 50,000 tokens reserved;
    referrer split 0.001 / 0.009 BNB when a referrer is recorded.
13. Paid mint 1 Standard NFT (0.002 tBNB): NFT balance +1.
14. Owner closes claims with `presale.closeClaims()`; confirm
    `claimsEnabled()` is false.
15. Owner launches with `presale.launch()`; confirm `launched()` is true.
16. Claimer releases with `presale.release(tokenId)`: exactly 50,000
    tokens to the claimer.

### Wire the addresses into the site
17. In `frontend/src/config/contracts.ts`, set the five Genesis
    addresses in `CONTRACT_ADDRESSES`. (The ABIs in
    `frontend/src/abis/` already match the current contracts; regenerate
    them only if contract source changes.)
18. Optionally set `VITE_WALLETCONNECT_PROJECT_ID` and
    `VITE_ADMIN_ADDRESS` in the deployment environment (never commit real
    values; see `frontend/.env.example`).
19. `npm run build`, redeploy to Cloudflare Pages project `aethrion`,
    and verify live: Transparency shows the five addresses, Mint /
    Presale read live testnet state, no console errors.

### After deployment (separate decisions, not part of the deploy)
20. Move the allocation buckets to the multisig wallets once they exist
    (treasury wallet 650M, marketing 50M, liquidity 150M); create the
    team vesting schedule via `VestingTreasury.createVesting`.
21. Set the NFT base URI once Genesis artwork exists
    (`nft.setBaseURI`, owner-only).
22. Mint / presale public launch windows — each needs the user's explicit
    approval at the time. Mainnet deployment is a separate approval
    entirely.

## 5. Dry-run record (anvil, chain 31337)

The deploy script was simulated on an anvil fork before the live run;
actual gas (10,498,138) matched the simulation. No per-contract
breakdown is recorded here.

## 6. Approvals still needed

- [x] Testnet Genesis deploy go-ahead (Genesis spec adopted by the user
      26 Nov ~07:45 IST; deployed 26 Nov ~09:36 IST).
- [ ] The inputs in §2 for the **real launch** (owner/multisig
      first — everything else follows from it). Testnet currently uses the
      deployer as placeholder for the role addresses.
- [ ] Mainnet deploy — **not covered here**, separate decision and
      separate approval after testnet verification.

## 7. Lessons from the real deploy (26 Nov 2026 — read before any redeploy)

- **Faucet gate:** the official faucet (bnbchain.org/en/testnet-faucet)
  refuses any address holding < 0.002 BNB on BSC **Mainnet**. Fund the
  deployer directly with testnet BNB instead — no faucet needed.
- **`--gas-price` does NOT set the EIP-1559 fee in `forge script`.** The
  script's own gas estimation overrides it (it estimated a 1 wei tip),
  and BSC Testnet rejects any tx with tip < 0.1 gwei
  ("gas tip cap 1, minimum needed 100000000"). The working flags are
  `--with-gas-price "1 gwei" --priority-gas-price 100000000`
  (priority in wei = 0.1 gwei; the flag rejects decimals like 0.1).
- **A failed broadcast blocks the next run.** `forge script` refuses to
  start while `broadcast/.../run-latest.json` is unfinished — pass
  `--start-fresh` to archive it and broadcast anew. A failed run sends
  nothing (verify: all tx hashes None, deployer nonce unchanged).
- **Keystore flags in this foundry version:** `--keystore <file>` (a
  keystore *file*, not a directory) + `--password-file <file>`.
  `--account` and `--keystore` cannot be combined; `--keystore-dir`
  does not exist here.
- **BscScan verification via API is blocked on the free tier.**
  Etherscan V2 (`api.etherscan.io/v2/api?chainid=97`) rejects the BscScan
  key with "Free API access is not supported for this chain". BscScan V1
  is deprecated ("switch to Etherscan API V2"). BscScan's own V2 host
  returns HTTP 403.
- **Sourcify is the working verification path** (free, no key):
  `forge verify-contract <addr> src/<Name>.sol:<Name> --chain 97
  --verifier sourcify --rpc-url <testnet> --insecure --watch`.
  All 5 verified exact_match. BscScan imports Sourcify verification.
- **The old bscscan-verify.py helper no longer works with this forge
  version:** forge's `out/build-info/*.json` files now contain only
  `id` / `source_id_to_path` / `language` / `source_edits` — no Standard
  JSON `input` and no solc version, so the helper dies on
  `KeyError: 'input'`. Use `forge verify-contract` instead.
- **Smoke tests with `cast send`:** use `--legacy --gas-price 1000000000`
  (1 gwei, wei units) — legacy txs have no tip-cap problem.
- **The Genesis NFT has no `totalSupply()`** — mint count is `totalMinted()` (was 2 after the smoke tests).
