// Merged dictionary. `zh` is typed as `typeof en`, so the compiler fails
// the build if any Chinese entry is missing. Page namespaces live in
// ./pages/<page>.ts, shared chrome strings in ./common.ts.
import { commonEn, commonZh } from './common';
import { homeEn, homeZh } from './pages/home';
import { mintEn, mintZh } from './pages/mint';
import { presaleEn, presaleZh } from './pages/presale';
import { referralsEn, referralsZh } from './pages/referrals';
import { publicsaleEn, publicsaleZh } from './pages/publicsale';
import { vestingEn, vestingZh } from './pages/vesting';
import { communityEn, communityZh } from './pages/community';
import { treasuryEn, treasuryZh } from './pages/treasury';
import { liquidityEn, liquidityZh } from './pages/liquidity';
import { governanceEn, governanceZh } from './pages/governance';
import { dashboardEn, dashboardZh } from './pages/dashboard';
import { tokenomicsEn, tokenomicsZh } from './pages/tokenomics';
import { roadmapEn, roadmapZh } from './pages/roadmap';
import { transparencyEn, transparencyZh } from './pages/transparency';
import { docsEn, docsZh } from './pages/docs';
import { adminEn, adminZh } from './pages/admin';
import { aiAgentsEn, aiAgentsZh } from './pages/ai-agents';
import { privacyEn, privacyZh } from './pages/privacy';
import { termsEn, termsZh } from './pages/terms';
import { marketplaceEn, marketplaceZh } from './pages/marketplace';
import { freeMintTasksEn, freeMintTasksZh } from './pages/free-mint-tasks';

export const en = {
  common: commonEn,
  home: homeEn,
  mint: mintEn,
  presale: presaleEn,
  referrals: referralsEn,
  publicsale: publicsaleEn,
  vesting: vestingEn,
  community: communityEn,
  treasury: treasuryEn,
  liquidity: liquidityEn,
  governance: governanceEn,
  dashboard: dashboardEn,
  tokenomics: tokenomicsEn,
  roadmap: roadmapEn,
  transparency: transparencyEn,
  docs: docsEn,
  admin: adminEn,
  aiAgents: aiAgentsEn,
  privacy: privacyEn,
  terms: termsEn,
  marketplace: marketplaceEn,
  freeMintTasks: freeMintTasksEn,
};

export const zh: typeof en = {
  common: commonZh,
  home: homeZh,
  mint: mintZh,
  presale: presaleZh,
  referrals: referralsZh,
  publicsale: publicsaleZh,
  vesting: vestingZh,
  community: communityZh,
  treasury: treasuryZh,
  liquidity: liquidityZh,
  governance: governanceZh,
  dashboard: dashboardZh,
  tokenomics: tokenomicsZh,
  roadmap: roadmapZh,
  transparency: transparencyZh,
  docs: docsZh,
  admin: adminZh,
  aiAgents: aiAgentsZh,
  privacy: privacyZh,
  terms: termsZh,
  marketplace: marketplaceZh,
  freeMintTasks: freeMintTasksZh,
};

export type Dict = typeof en;
