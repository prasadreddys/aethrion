# AETHRION Testnet Deploy Checklist

Status: **Genesis v5 DEPLOYED and SMOKE-TESTED 2026-11-28 00:47 IST (Variant A, fresh token) — all seven Genesis contracts live on BSC
Testnet (chain 97), verified on Sourcify (exact_match), full claim → launch → release cycle proven on-chain for both sales. Marketplace
redeployed for the Genesis NFT on 30 November 2026; all 7 vesting schedules created on-chain on 30 November 2026 (D4).**
Deployment record: `contracts/deployments/testnet-97.json`. The deploy script is
`contracts/script/DeployGenesis.s.sol`. The script hard-refuses chain 56
(mainnet). Mainnet is a separate decision and a separate approval.

## 0. Live deployment — Genesis v5 (28 Nov 2026, Variant A, fresh token)

| Contract | Address | Deploy tx |
|----------|---------|-----------|
| AethrionToken (fresh) | 0xC26437FA1f94a05c776CB92f54E186d083B42cC6 | 0x624d898c0bb0780310253b23a37ba5e97d57dc088f0de5183bc0b51297e99189 |
| VestingTreasury (fresh) | 0x6C0ce0f848855642d97B3D2a62895Be274a2315b | 0xe6877b31b630f97ff790511fca9e426c3883fa797eb0d8e81dab11358dbb7d17 |
| AethrionGenesisNFT | 0x24622fa2f68D704cF293530d821F94F6524abca6 | 0x6154cda473cff7981bbad50a5f31d0c61efd6719d31c28d6e74f42dc5079954c |
| ReferralManager | 0xfE0C2cce40C0D68FF3d1F3aA377CEab65b8Ac059 | 0xf367d6116b4994a3f84289a4c2b683f97a75036f64d1f009f526a607f81ee947 |
| GenesisPresale | 0x3a56a3218e386d73a0B5Fb8F416c941E942D7B3a | 0xc56c5b25192a7f5c20ab3c00fa9880e85bc65b13bfa458995b2efde9bf98a975 |
| PublicSale | 0x278ED98a9A44D7a4740F7d899795d4e3679748f5 | 0xfa1faf24a7cbb02f8997b43c8e8359ff692c493d02162122f85141b2f17922ec |
| Marketplace | 0x50374cdFd6f8F71A521F493259E13DFaf9B8Fa61 | 0x4545a5da429213c3b2f592a354da6c2007cd348eff1e3333cbe13f968f8dcd2b |

- Deployer and owner: **0x91E02A06659BC8512180A741D55e471cC0b66CdD** (same testnet-only wallet; keystore + password in goal `hidden_files/deployer/`, mode 600). Decision D3 (28 November 2026): the owner wallet is the sole owner of all seven contracts — no multisig is planned. Treasury and royalty receiver are the deployer as a testnet placeholder.
- Funding (Variant A funding plan, as of the current deploy script): 50M to the presale, 33.35M to the public sale, 850M to vesting at deploy (the full D4 total, in place before the 7 schedules are created), and the remaining 66.65M stays with the deployer. No separate marketing or liquidity transfers (marketing is vesting schedule 4, inside the 850M; liquidity is seeded at launch from the deployer's 66.65M remainder plus the 33.35M presale remainder recovery). Presale `isFunded()` true. (The v5 deploy on 28 November 2026 funded 100M to vesting at deploy and topped to 850,000,000 on 30 November 2026 when the 7 schedules were created, funding tx 0x964f19fcd0b25410c04882f9423eaef0c22cb08eb3b734ce8bca95d54bed52bd.)
- Deploy cost: **14,178,296 gas, 0.0014216952 tBNB actual**. Deployer balance after deploy: see the deployment record.
- No presale time window: both sales' claims are gated by `claimsEnabled`, not timestamps. TokenURI base URI set on 28 November 2026 (all 50,000 artwork images and metadata published to Cloudflare R2). Deployed with minting disabled and claims closed.
- Verification: **all 7 exact_match on Sourcify** (creation + runtime). BscScan direct verification does NOT work — see §7 lessons.
- Smoke tests (deployer wallet, COMPLETE — all steps passed, corrected order): claim before openClaims reverts `ClaimsNotOpen` as expected; `openClaims()` presale (tx 0xc67ab4391f9a696e9270296316e7911e5d22c5338227d0c0460345d2891fa2e3, status 1); `enableMinting()` (tx 0xcd9b44c9cfb3ac7ed53a00e1dc5ff082946dd10012681cdee4b7dd3680453bbe); `freeMint()` → Genesis #1 (tx 0x1a6302146828dfdfc992c97607e8c4cea832f914b11006f41b105c149934018d); presale `claim(1, zero)` with 0.01 tBNB → 50,000 reserved (tx 0xa92adade57b9811d539a7d019f83edb96a11f5cbdc583d42a6a90b9bdf7d11f4, referrer withdrawable 0.001 tBNB); `closeClaims()` presale (tx 0x6992c24286ed18194129a8b8ceec68bb92db4702c164d4c695c0d1bf9a5b9b99); `paidMint(1)` with 0.002 tBNB → Standard #334 (tx 0xac9644c05dc8a9ae229e0b7f623d3deb178438a7fbd1ba0b128dd378a20fcb91); public sale claim → 50,000 reserved; both sales launched; both `release(1)` → exactly 50,000 to the deployer each. Final state: totalMinted 2 (Genesis #1 + Standard #334), presale totalClaims 1 / totalAllocated 50,000 / totalReleased 50,000, public totalClaims 1 / totalAllocated 50,000 / totalReleased 50,000, presale balance 49,950,000, public balance 33,300,000, deployer 816,750,000 tokens. NFT #1 isGenesis true, #334 isGenesis false, both owned by the deployer.
- 30 November 2026 follow-ups: all 7 vesting schedules created on-chain (D4), VestingTreasury funded to exactly 850,000,000; Marketplace redeployed for the Genesis NFT (address above, fee 2.5%, Sourcify exact_match, activation gate CLOSED); admin wallet set to 0xFB92c7612444d69f9C03d1a2bE937D64B21035E8.

### Retired v3 deployment (historical record)

The v3 deployment of 26 November 2026 (Token 0xD4596B08b67574A62696d7dc41fEff8B584cC098, Vesting 0xd230BCE375FdDEd0582eaB4EC5FFA12BD595da11, NFT 0x57704F20e5367b7577F134afCDDAAD436e3c97f5, Referral 0xAD66b3E1eD1588B923Ae29DFF882Aab42d81eF4f, Presale 0xF8A64564Ed165BcE65E6547812A49632E0B1C9dC) is retired, superseded by v5 above. Its smoke-test state was totalMinted 2, totalClaims 1, Standard #778. Its contracts stay live on BSC Testnet as history only.

## 0b. Retired deployments (historical record)

The v1, v2, v3, and v4 deployments are retired. v5 is live. Their contracts are not
part of the active project and must not be rewired into the site. The
full records stay in `contracts/deployments/testnet-97-v4.json` (v4),
`contracts/deployments/testnet-97-v2.json` (v2) and
`contracts/deployments/testnet-97-v1.json` (v1). The v3 record is in the
retired note at the end of §0 above.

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
| 6 | PublicSale | token, nft, treasury, referralManager | Token + NFT + treasury + referral manager |
| 7 | Marketplace | nft, feeRecipient | NFT + fee recipient (fee 2.5%, royalty 5% default) |

Post-deploy wiring, all inside the same script run, in this order:

1. `referrals.setPresale(presale)` — without this no claim can ever
   credit a referral commission.
2. Fund the presale with **exactly 50,000,000** tokens. The script
   asserts `presale.isFunded()` and the presale balance is 50,000,000
   before continuing.
3. Fund the public sale with **exactly 33,350,000** tokens. The script
   asserts `publicSale.isFunded()` and the public-sale balance is
   33,350,000.
4. Fund vesting with **exactly 850,000,000** tokens (the full D4 total
   across the 7 schedules). The script asserts the vesting balance is
   850,000,000. The owner creates the 7 schedules after deploy; the
   850M must be in place first, or a schedule's releases revert for
   insufficient balance. The deployer keeps the remaining **66,650,000**
   tokens (the script asserts the deployer balance is exactly that after
   funding). No separate marketing or liquidity transfer: marketing is
   vesting schedule 4 (inside the 850M), and liquidity is seeded at
   launch from the deployer's 66.65M remainder plus the 33.35M presale
   remainder recovery (66.65M + 33.35M = 100M, the D6 allocation).
5. `nft.setBaseURI(baseURI)` — only when `BASE_URI` is supplied. Empty
   means metadata stays unrevealed until the owner sets it later.
6. Minting and claims BOTH stay closed at deploy (defaults false); the
   owner opens them later only when the launch sequence is approved.
7. `transferOwnership(owner)` on **all seven** contracts to the owner
   (deployer wallet, D3) address. After this the deployer can no longer pause, close,
   withdraw or reconfigure anything. (In the v5 deploy the deployer IS the owner, so no transfer was needed.)

What the script deliberately does **not** do:

- It does **not** create vesting schedules at deploy time. All 7 schedules were created by the owner via `createVesting` on 30 November 2026 (D4), starting 30 December 2026
  (team: 12-month cliff, then 36 months linear).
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
| Owner address | `OWNER` | **Decided (D3)** | The deployer wallet 0x91E02A06659BC8512180A741D55e471cC0b66CdD is the sole owner of all seven contracts. No multisig. |
| Deployer wallet | (broadcast sender) | **Undecided** | Which wallet deploys and pays gas? It must hold testnet BNB (see §3) and will briefly hold the full 1B supply. Use a Foundry keystore (`--account`), never a raw private key on the command line. |
| Treasury address | `TREASURY` | **Undecided** | Which address receives mint + presale BNB proceeds? |
| NFT royalty receiver | `ROYALTY_RECEIVER` | **Undecided** | Which address receives the 5% EIP-2981 royalty? Required by the deploy script; need not be the deployer. |
| Marketplace fee recipient | `FEE_RECIPIENT` | **Undecided** | Which address receives the 2.5% marketplace fee? Required by the deploy script; need not be the deployer. |
| NFT base URI | `BASE_URI` | **Set 28 Nov 2026** | Cloudflare R2 base URI; all 50,000 artwork images and metadata published, tokenURI base set on-chain. |
| WalletConnect project ID | `VITE_WALLETCONNECT_PROJECT_ID` | **Set 28 Nov 2026** | Site-side only, not a deploy input. WalletConnect is configured with dApp metadata (AETHRION — The Genesis Protocol). |
| Admin wallet address | `VITE_ADMIN_ADDRESS` | **Set 30 Nov 2026** | 0xFB92c7612444d69f9C03d1a2bE937D64B21035E8. Site-side only (frontend `.env`). The admin wallet can monitor but cannot pause — pause controls are gated on the owner wallet (ADM-1). |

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
3. `cd repo/contracts && forge build && forge test` — expect 251/251 (measured 30 November 2026).
4. Confirm `git status` is clean on the deploy commit and no contract
   source changed since the last test run.

### Deploy (after the user's explicit testnet go-ahead)
5. Run from `repo/contracts`, with the env vars from §2:
   ```
   OWNER=<deployer> TREASURY=<treasury> ROYALTY_RECEIVER=<royalty> FEE_RECIPIENT=<fee-recipient> \
   [BASE_URI=<uri>] \
   forge script script/DeployGenesis.s.sol \
     --rpc-url https://data-seed-prebsc-1-s1.binance.org:8545 \
     --broadcast --account <keystore> \
     --with-gas-price "1 gwei" --priority-gas-price 100000000
   ```
   The script refuses chain 56, so a wrong-network accident cannot deploy to mainnet. Verify later on Sourcify (BscScan direct verification does not work for chain 97 — see §7 lessons).
6. Save the printed addresses and the broadcast file
   (`broadcast/DeployGenesis.s.sol/97/run-latest.json`). Record all seven
   addresses in the deployment record
   (`contracts/deployments/testnet-97.json`).

### Verify on Sourcify
7. Confirm all seven contracts show exact_match on Sourcify.
8. Read back on-chain: `totalSupply` = 1,000,000,000; presale balance
   = 50,000,000 and `isFunded()` true; public-sale balance = 33,350,000
   and `isFunded()` true; vesting balance = 850,000,000 at deploy (the
   full D4 total); deployer balance = 66,650,000;
   `mintingEnabled()` false; `claimsEnabled()` false; `owner()` of all
   seven = the deployer (D3); `royaltyInfo(1, 1 ether)` = (royalty receiver,
   0.05 ether); `feeRecipient()` = the fee recipient. Presale parameters: `CLAIM_PRICE` 0.01 ether,
   `TOKENS_PER_CLAIM` 50,000 ether, `MAX_CLAIMS` 333. PublicSale parameters: `CLAIM_PRICE` 0.015 ether,
   `TOKENS_PER_CLAIM` 50,000 ether, `MAX_CLAIMS` 667.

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
17. In `frontend/src/config/contracts.ts`, set the seven Genesis
    addresses in `CONTRACT_ADDRESSES` (including the Marketplace, wired 30 November 2026). (The ABIs in
    `frontend/src/abis/` already match the current contracts; regenerate
    them only if contract source changes.)
18. Optionally set `VITE_WALLETCONNECT_PROJECT_ID` and
    `VITE_ADMIN_ADDRESS` in the deployment environment (never commit real
    values; see `frontend/.env.example`).
19. `npm run build`, redeploy to Cloudflare Pages project `aethrion`,
    and verify live: Transparency shows the seven addresses, Mint /
    Presale read live testnet state, no console errors.

### After deployment (separate decisions, not part of the deploy)
20. The 7 vesting schedules are created (D4, 30 November 2026). Allocation-bucket moves, if any, are owner-wallet treasury actions (D3, no multisig).
21. NFT base URI is set (28 November 2026; R2 artwork published).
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
- [x] The inputs in §2 for the **real launch** (owner decided D3, 28 November 2026: deployer wallet is the sole owner; admin wallet set 30 November 2026). Testnet currently uses the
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
