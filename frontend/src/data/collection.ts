// Genesis collection facts. These are specification facts, not live
// on-chain reads; live on-chain supply is shown on the Mint and
// Transparency pages. The retired 7,777-NFT collection and its
// render manifest were removed from this file on 26 Nov 2026: the
// contracts stay deployed on BSC Testnet (chain 97) as history, but
// nothing in the active site reads them.

// Genesis plan (spec §1-§6): the new collection and presale. The
// seven v5 Genesis contracts deployed to BSC Testnet (chain 97) on
// 28 Nov 2026 and are verified on Sourcify; the Genesis sections
// read their values live from the chain.
export const GENESIS_COLLECTION = {
  totalSupply: 50_000,
  genesisSupply: 333,
  standardSupply: 49_667,
  genesisPriceBnb: 0,
  standardPriceBnb: 0.002,
  maxFreePerWallet: 1,
  maxPerWallet: 25,
  royaltyPercent: 5,
} as const;
export const GENESIS_PRESALE = {
  claimPriceBnb: 0.01,
  tokensPerClaim: 50_000,
  maxClaims: 333,
  maxAllocation: 16_650_000,
  presaleReserve: 50_000_000,
  unallocatedReserve: 33_350_000,
  referralCommissionBnb: 0.001,
  projectShareBnb: 0.009,
  maxProceedsBnb: 3.33,
} as const;

// Public sale (2.0, Phase 1 contracts; DEPLOYED in the v5 testnet
// deployment, 28 Nov 2026). 667 claims across all eligible buyers,
// one per wallet, 0.015 BNB for 50,000 $AETHR each. Standard NFT
// holders get a priority window (proven by an owned Standard token
// ID; a Genesis Pass ID does not qualify), then the remaining claims
// open to the general public. Tokens release 100% at official
// launch, same as the presale.
export const GENESIS_PUBLIC_SALE = {
  claimPriceBnb: 0.015,
  tokensPerClaim: 50_000,
  maxClaims: 667,
  maxAllocation: 33_350_000,
  referralCommissionBnb: 0.0015,
  projectShareBnb: 0.0135,
  maxProceedsBnb: 10.005,
  deployed: true,
} as const;

// The 2.0 nine-way allocation (AETHRION 2.0 brief §2; on-chain
// constants in contracts/src/AethrionToken.sol, proven to sum to
// exactly 1,000,000,000). Supersedes the 7-way Genesis split
// (presale 50M, liquidity 150M, ecosystem 250M, treasury 150M, team
// 100M, marketing 50M, community 250M) that the v4 token records.
export const GENESIS_ALLOCATIONS = [
  { label: 'Public sale', tokens: 50_000_000, share: 5 },
  { label: 'Liquidity', tokens: 100_000_000, share: 10 },
  { label: 'Ecosystem and builder grants', tokens: 200_000_000, share: 20 },
  { label: 'Treasury and operations', tokens: 120_000_000, share: 12 },
  { label: 'Team and contributors', tokens: 100_000_000, share: 10 },
  { label: 'Marketing and partnerships', tokens: 50_000_000, share: 5 },
  { label: 'Community and Genesis rewards', tokens: 150_000_000, share: 15 },
  { label: 'Protocol utility and adoption', tokens: 150_000_000, share: 15 },
  { label: 'Strategic reserve', tokens: 80_000_000, share: 8 },
] as const;

export const ROADMAP = [
  {
    phase: 'Phase 1',
    title: 'Architecture and brand',
    status: 'done' as const,
    detail:
      'Technical specification verified by computation. D Shield Crest insignia chosen. Black, platinum, violet and icy blue design system set. Superseded by the black-and-gold 2.0 design system.',
  },
  {
    phase: 'Phase 2',
    title: 'Genesis artwork',
    status: 'done' as const,
    detail:
      'Artwork published: all 50,000 artwork images and metadata published to Cloudflare R2; tokenURI base URI set on BSC Testnet 28 Nov 2026. The collection is defined: 50,000 NFTs, 333 free Genesis Passes, 49,667 Standard NFTs.',
  },
  {
    phase: 'Phase 3',
    title: 'Smart contracts',
    status: 'done' as const,
    detail:
      'Seven v5 Genesis contracts written locally with 252 Foundry tests, all passing (30 November 2026). Deployed to BSC Testnet (chain 97) on 28 Nov 2026 and verified on Sourcify. Marketplace redeployed for the Genesis NFT on 30 November 2026.',
  },
  {
    phase: 'Phase 4',
    title: 'Website',
    status: 'done' as const,
    detail:
      'This site: 19 routes, wallet integration, live chain state from the deployed Genesis testnet contracts, and the 2.0 dashboards (public sale, vesting, community rewards, treasury, liquidity, governance).',
  },
  {
    phase: 'Phase 5',
    title: 'Token and vesting',
    status: 'done' as const,
    detail:
      'A 1 billion Genesis token with a 9-way split, and a VestingTreasury with seven vesting schedules. All 7 schedules were created on-chain on 30 November 2026 (decision D4), starting 30 December 2026. Deployed to BSC Testnet (chain 97) on 28 Nov 2026 and verified on Sourcify.',
  },
  {
    phase: 'Phase 6',
    title: 'Genesis presale and referrals',
    status: 'done' as const,
    detail:
      'Claim-based presale: 0.01 BNB per Genesis Pass for 50,000 tokens, 100% release at launch. Referral system: 10% commission in BNB, withdrawable by the referrer. Contracts deployed on BSC Testnet on 28 Nov 2026; claim, launch and release proven in smoke tests. Public launch needs approval.',
  },
  {
    phase: 'Phase 7',
    title: 'Genesis frontend',
    status: 'done' as const,
    detail:
      'Genesis eligibility checker, claim UI, referral dashboard and holder dashboard built and wired to the deployed testnet contracts.',
  },
  {
    phase: 'Phase 8',
    title: 'Genesis documentation',
    status: 'done' as const,
    detail:
      'Genesis tokenomics, eligibility rules, referral economics, release policy and deployment instructions documented. Full functional audit complete 26 Nov 2026; no independent external audit exists yet.',
  },
  {
    phase: 'Phase 9',
    title: 'Genesis metadata',
    status: 'done' as const,
    detail:
      'TokenURI base URI set on BSC Testnet 28 Nov 2026; all 50,000 artwork images and metadata published to Cloudflare R2 and serving publicly.',
  },
  {
    phase: 'Phase 10',
    title: 'Security review',
    status: 'done' as const,
    detail:
      'Full functional audit complete 26 Nov 2026: 252 Foundry tests passing (30 November 2026), Slither triaged, economics verified. No independent external audit exists yet. Redeployed contracts need a fresh audit before mainnet.',
  },
  {
    phase: 'Phase 11',
    title: 'Genesis testnet deployment',
    status: 'done' as const,
    detail:
      'Deployed to BSC Testnet (chain 97) on 28 Nov 2026, source verified on Sourcify, every user flow exercised end to end in smoke tests. The owner wallet is the sole owner of the contracts (decision D3, 28 November 2026); no multisig is planned.',
  },
  {
    phase: 'Phase 12',
    title: 'Mainnet and launch',
    status: 'locked' as const,
    detail:
      'Mainnet deployment and the mint and presale launch need the user’s explicit approval at the time. Locked until then.',
  },
  {
    phase: 'Phase 13',
    title: 'Marketplace activation',
    status: 'locked' as const,
    detail:
      'The marketplace activates only after the NFT mint and the token presale have both closed and settlement is verified.',
  },
] as const;
