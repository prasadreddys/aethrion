# AETHRION 2.0 — Liquidity Design (D6)

Decided, approved by the user 28 Nov 2026. No pool exists in Phase 1. No pool is created without the available BNB
capital figure and this market-depth analysis (per
`AETHRION-2.0-Allocation-Ledger.md` section 2).

## Facts from the contracts (verified in source)

- Public sale: 0.015 BNB per claim, 50,000 $AETHR each
  (`PublicSale.CLAIM_PRICE`). Implied price: 0.0000003 BNB per AETHR.
- Presale: 0.01 BNB per claim, 50,000 $AETHR each
  (`GenesisPresale.CLAIM_PRICE`). Implied price: 0.0000002 BNB per AETHR.
- Referral commission: 10% of each claim (presale 0.001 BNB, public
  0.0015 BNB) to the referrer when one is set.
- Standard NFT mint: 0.002 BNB each. Mint proceeds sit in the NFT /
  MintController contracts and are withdrawable by the owner
  (`withdrawProceeds`, to the treasury address).

## Available BNB capital (maximum, if all 1,000 claims sell)

| Source | Gross BNB |
|---|---|
| Presale: 333 claims x 0.01 | 3.33 |
| Public sale: 667 claims x 0.015 | 10.005 |
| **Total gross** | **13.335** |
| Referral commissions, maximum (every claim referred) | 1.3335 |
| **Project keeps** | **12.0015 - 13.335** |

The BNB side of the pool can only use what has actually been collected
by launch. If fewer claims sell, the pool scales down proportionally
at the same price (tokens = BNB / 0.0000003).

Mint revenue is the top-up path: every 1,000 Standard mints at 0.002 BNB
adds 2 BNB withdrawable by the owner. If all 49,667 Standard NFTs mint,
that is 99.334 BNB, but no mint demand is assumed in the sizing below.

## Market-depth analysis

PancakeSwap V2 is a constant-product pool. For a buy of D BNB into a
pool holding Y BNB, the buyer receives D / (Y + D) fewer tokens than the
pre-trade price suggests. A 5% shortfall needs Y = 19 x D (verified
against the worked example in the SlerfTools PancakeSwap liquidity
guide, 23 Oct 2026: a 1 BNB buy needs 19 BNB of reserve for a 5%
difference).

External context (checked 28 Nov 2026, search results, not live pool
reads):

- PancakeSwap Info starts indexing a BNB Chain pair at 10 BNB of
  liquidity in a common token (PancakeSwap business FAQ, via
  tokenry.tools). A pool below 10 BNB on the BNB side is unlikely to
  appear in PancakeSwap Info statistics. DEX Screener indexes any pair
  with liquidity.
- A typical modest BNB launch with a 10 BNB pool and a six-month lock
  runs roughly 15-25 BNB all-in including paired assets (Flexe.io,
  checked 11 Nov 2026, BNB $677.54 CoinGecko). Pool creation gas is
  about 0.000173 BNB; PancakeSwap charges no pool creation fee.
- Fresh BNB pairs are thin: a $5,000 market buy can trigger 8-18%
  slippage on many fresh pairs, and only 2.1% of new BNB tokens sustain
  more than $5,000 of non-wash 24h volume beyond 24 hours (DEXScreener
  research, Oct 2026, via cdropbot.com).
- LP locking: PinkLock is free; Team Finance charges about $150; UNCX
  charges its own BNB fee (Flexe.io, 11 Nov 2026).

## Pool options at the sale price (0.0000003 BNB per AETHR)

| Option | Tokens | BNB | 0.1 BNB buy | 0.5 BNB buy | 1 BNB buy | Buy size at 5% impact |
|---|---|---|---|---|---|---|
| A: full planning budget | 20,000,000 | 6 | 1.6% | 7.7% | 14.3% | 0.32 BNB |
| B: half budget | 10,000,000 | 3 | 3.2% | 14.3% | 25.0% | 0.16 BNB |
| C: reserve release | 40,000,000 | 12 | 0.8% | 4.0% | 7.7% | 0.63 BNB |

Implied fully diluted value at the sale price: 1,000,000,000 x
0.0000003 = 300 BNB (about $203,000 at the 11 Nov 2026 BNB price of
$677.54; the BNB price at launch will differ).

## Proposed D6 decisions

1. **Venue: PancakeSwap V2**, paired AETHR/WBNB. V2 is the standard
   launch venue on BNB Chain: constant product, simple to lock, and the
   depth math above applies directly. V3 concentrated liquidity needs
   active range management and is not proposed for launch.
2. **Initial pool: Option A, 20,000,000 AETHR + 6 BNB** at
   0.0000003 BNB per AETHR, the full initial planning budget. It uses
   about half the maximum sale proceeds and leaves roughly 6-7.3 BNB
   in the treasury for gas, the lock, and operations.
3. **Reserve: 80,000,000 AETHR held.** Further releases need owner
   approval (D3: owner wallet only; this supersedes the allocation
   ledger's "multisig approval" wording for liquidity releases).
4. **LP lock: 12 months**, via PinkLock (free) or Team Finance,
   with the lock and unlock date published.
5. **Scaling rule:** the pool is seeded at launch from the BNB
   actually collected. If less than 6 BNB was collected, the token side
   scales down at the same price (tokens = BNB / 0.0000003). The pool
   is not seeded with BNB the project does not hold.
6. **Timing:** pool created at launch (30 Dec 2026), after claims
   close, from withdrawn sale proceeds. No pool before launch.

## Honest limits

- A 6 BNB pool is thin. A 1 BNB buy returns about 14.5% fewer tokens than the quoted price implies (about 14.3% before the 0.25% pool fee), and pushes the pool's price up about 36%. It
  handles everyday 0.1 BNB buys at about 1.6% impact, and nothing
  larger gracefully.
- At 6 BNB the pair is below PancakeSwap Info's 10 BNB indexing
  threshold, so it may not appear in PancakeSwap Info statistics.
  DEX Screener and GeckoTerminal index any pair with liquidity.
- Presale buyers paid 0.0000002 BNB per AETHR. A pool opening at
  0.0000003 puts them 50% up on paper at launch, which is sell
  pressure the pool has to absorb.
- Option C (12 BNB) would fix the depth and the indexing threshold,
  but it needs a 40,000,000-token reserve release and spends nearly
  all the sale proceeds, leaving almost no treasury buffer. It is not
  recommended unless Standard mint revenue has already topped up the
  BNB side before launch.
