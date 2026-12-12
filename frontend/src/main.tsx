import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { wagmiConfig } from './config/wagmi';
import { Layout } from './components/Layout';
import { HomePage } from './pages/Home';
import { LanguageProvider, useLanguage } from './i18n';

// PERF-01 / LOW-13: every route except Home is lazy-loaded, so the
// first paint ships only the shell + Home instead of one 991 kB chunk
// containing all 20 routes. Pages use named exports, so each lazy()
// maps the named export to default. Home stays eager: it is the
// landing route and the fallback would flash on every first load.
const MintPage = lazy(() => import('./pages/Mint').then((m) => ({ default: m.MintPage })));
const PresalePage = lazy(() => import('./pages/Presale').then((m) => ({ default: m.PresalePage })));
const ReferralsPage = lazy(() => import('./pages/Referrals').then((m) => ({ default: m.ReferralsPage })));
const DashboardPage = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.DashboardPage })));
const TokenomicsPage = lazy(() => import('./pages/Tokenomics').then((m) => ({ default: m.TokenomicsPage })));
const RoadmapPage = lazy(() => import('./pages/Roadmap').then((m) => ({ default: m.RoadmapPage })));
const TransparencyPage = lazy(() => import('./pages/Transparency').then((m) => ({ default: m.TransparencyPage })));
const DocsPage = lazy(() => import('./pages/Docs').then((m) => ({ default: m.DocsPage })));
const AdminPage = lazy(() => import('./pages/Admin').then((m) => ({ default: m.AdminPage })));
const PublicSalePage = lazy(() => import('./pages/PublicSale').then((m) => ({ default: m.PublicSalePage })));
const VestingPage = lazy(() => import('./pages/Vesting').then((m) => ({ default: m.VestingPage })));
const CommunityPage = lazy(() => import('./pages/Community').then((m) => ({ default: m.CommunityPage })));
const TreasuryPage = lazy(() => import('./pages/Treasury').then((m) => ({ default: m.TreasuryPage })));
const LiquidityPage = lazy(() => import('./pages/Liquidity').then((m) => ({ default: m.LiquidityPage })));
const GovernancePage = lazy(() => import('./pages/Governance').then((m) => ({ default: m.GovernancePage })));
const AIAgentsPage = lazy(() => import('./pages/AIAgents').then((m) => ({ default: m.AIAgentsPage })));
const PrivacyPage = lazy(() => import('./pages/Privacy').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('./pages/Terms').then((m) => ({ default: m.TermsPage })));
const MarketplacePage = lazy(() => import('./pages/Marketplace').then((m) => ({ default: m.MarketplacePage })));
const FreeMintTasksPage = lazy(() => import('./pages/FreeMintTasks').then((m) => ({ default: m.FreeMintTasksPage })));
const ChristmasGamePage = lazy(() => import('./pages/ChristmasGame').then((m) => ({ default: m.ChristmasGamePage })));
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // PERF-06: TanStack defaults refetch every mounted query on
      // window focus, on top of the 30 s poll in useLiveChain — every
      // tab focus re-issued up to 41 eth_calls. Focus refetch off;
      // the 30 s poll still keeps live numbers fresh.
      refetchOnWindowFocus: false,
      staleTime: 15_000,
    },
  },
});

function NotFound() {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-6xl px-5 py-24 text-center">
      <p className="eyebrow">{t('common.notFound.eyebrow')}</p>
      <h1 className="mt-3 text-4xl">{t('common.notFound.title')}</h1>
      <p className="mt-4 text-muted">{t('common.notFound.body')}</p>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LanguageProvider>
      <WagmiProvider config={wagmiConfig}>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <Suspense
              fallback={
                <div className="mx-auto max-w-6xl px-5 py-24 text-center">
                  <p className="text-muted">Loading…</p>
                </div>
              }
            >
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="mint" element={<MintPage />} />
                <Route path="presale" element={<PresalePage />} />
                <Route path="referrals" element={<ReferralsPage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="tokenomics" element={<TokenomicsPage />} />
                <Route path="roadmap" element={<RoadmapPage />} />
                <Route path="transparency" element={<TransparencyPage />} />
                <Route path="docs" element={<DocsPage />} />
                <Route path="admin" element={<AdminPage />} />
                <Route path="public-sale" element={<PublicSalePage />} />
                <Route path="vesting" element={<VestingPage />} />
                <Route path="community" element={<CommunityPage />} />
                <Route path="treasury" element={<TreasuryPage />} />
                <Route path="liquidity" element={<LiquidityPage />} />
                <Route path="governance" element={<GovernancePage />} />
                <Route path="ai-agents" element={<AIAgentsPage />} />
                <Route path="privacy" element={<PrivacyPage />} />
                <Route path="terms" element={<TermsPage />} />
                <Route path="marketplace" element={<MarketplacePage />} />
                <Route path="free-mint-tasks" element={<FreeMintTasksPage />} />
                <Route path="christmas-game" element={<ChristmasGamePage />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
            </Suspense>
          </BrowserRouter>
        </QueryClientProvider>
      </WagmiProvider>
    </LanguageProvider>
  </React.StrictMode>,
);
