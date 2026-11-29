import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { wagmiConfig } from './config/wagmi';
import { Layout } from './components/Layout';
import { HomePage } from './pages/Home';
import { MintPage } from './pages/Mint';
import { PresalePage } from './pages/Presale';
import { ReferralsPage } from './pages/Referrals';
import { DashboardPage } from './pages/Dashboard';
import { TokenomicsPage } from './pages/Tokenomics';
import { RoadmapPage } from './pages/Roadmap';
import { TransparencyPage } from './pages/Transparency';
import { DocsPage } from './pages/Docs';
import { AdminPage } from './pages/Admin';
import { PublicSalePage } from './pages/PublicSale';
import { VestingPage } from './pages/Vesting';
import { CommunityPage } from './pages/Community';
import { TreasuryPage } from './pages/Treasury';
import { LiquidityPage } from './pages/Liquidity';
import { GovernancePage } from './pages/Governance';
import { AIAgentsPage } from './pages/AIAgents';
import { PrivacyPage } from './pages/Privacy';
import { TermsPage } from './pages/Terms';
import { LanguageProvider, useLanguage } from './i18n';
import './index.css';

const queryClient = new QueryClient();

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
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </QueryClientProvider>
      </WagmiProvider>
    </LanguageProvider>
  </React.StrictMode>,
);
