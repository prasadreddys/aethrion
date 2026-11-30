import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { WalletButton } from './WalletButton';
import { LanguageSwitcher, useLanguage } from '../i18n';

export function Layout() {
  const { t, dict } = useLanguage();
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();

  const NAV = [
    { to: '/', label: t('common.nav.home') },
    { to: '/mint', label: t('common.nav.mint') },
    { to: '/presale', label: t('common.nav.presale') },
    { to: '/marketplace', label: t('common.nav.marketplace') },
    { to: '/dashboard', label: t('common.nav.dashboard') },
    { to: '/tokenomics', label: t('common.nav.tokenomics') },
    { to: '/referrals', label: t('common.nav.referrals') },
    { to: '/roadmap', label: t('common.nav.roadmap') },
    { to: '/transparency', label: t('common.nav.transparency') },
    { to: '/docs', label: t('common.nav.docs') },
    { to: '/admin', label: t('common.nav.admin') },
    { to: '/public-sale', label: t('common.nav.publicSale') },
    { to: '/vesting', label: t('common.nav.vesting') },
    { to: '/community', label: t('common.nav.community') },
    { to: '/treasury', label: t('common.nav.treasury') },
    { to: '/liquidity', label: t('common.nav.liquidity') },
    { to: '/governance', label: t('common.nav.governance') },
    { to: '/ai-agents', label: t('common.nav.aiAgents') },
  ];

  // Seven main links: the eighth (Transparency) lives under More.
  // Eight links overflow the 1280px container once the wallet is
  // connected (measured connected content 1307px vs 1270px at 1280px
  // viewport), clipping Disconnect at the viewport edge.
  const NAV_MAIN = NAV.slice(0, 7);
  const NAV_MORE = NAV.slice(7);

  // Close the "More" menu when the route changes.
  const currentPath = location.pathname;
  const [lastPath, setLastPath] = useState(currentPath);
  if (lastPath !== currentPath) {
    setLastPath(currentPath);
    if (moreOpen) setMoreOpen(false);
  }

  return (
    <div className="flex min-h-screen flex-col bg-ink text-platinum-bright">
      {/* PERF-08: skip link — first focusable element, visible on focus. */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-gold focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-ink"
      >
        {t('common.a11y.skipToContent')}
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3">
          <Link to="/" className="flex shrink-0 items-center gap-3">
            <img
              src="/aethrion-insignia.svg"
              alt={t('common.brandAlt')}
              className="h-10 w-10"
            />
            <span className="leading-none">
              <span className="block whitespace-nowrap font-display text-xl font-black tracking-[0.18em] text-platinum-bright">
                AETHRION
              </span>
              <span className="mt-1 hidden whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.2em] text-gold xl:block">
                {t('common.tagline')}
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 xl:flex" aria-label={t('common.nav.mainNav')}>
            {NAV_MAIN.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-full px-1.5 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-gold/20 text-white'
                      : 'text-platinum hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="relative">
              <button
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                className="whitespace-nowrap rounded-full px-1.5 py-2 text-sm font-semibold text-platinum transition hover:text-white"
              >
                {t('common.nav.more')} ▾
              </button>
              {moreOpen ? (
                <div className="absolute right-0 mt-2 w-48 rounded-[14px] border border-line bg-surface p-2 shadow-xl">
                  {NAV_MORE.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMoreOpen(false)}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-2 text-sm font-semibold ${
                          isActive
                            ? 'bg-gold/20 text-white'
                            : 'text-platinum hover:text-white'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              ) : null}
            </div>
          </nav>

          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <LanguageSwitcher />
            <WalletButton />
          </div>

          <button
            className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold xl:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={t('common.nav.toggleMenu')}
          >
            {open ? t('common.nav.close') : t('common.nav.menu')}
          </button>
        </div>

        {open ? (
          <div className="border-t border-line bg-ink px-5 py-4 xl:hidden">
            <nav className="grid grid-cols-2 gap-1" aria-label={t('common.nav.mobileNav')}>
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-semibold ${
                      isActive
                        ? 'bg-gold/20 text-white'
                        : 'text-platinum hover:text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <LanguageSwitcher />
              <div className="md:hidden">
                <WalletButton />
              </div>
            </div>
          </div>
        ) : null}
      </header>

      <main key={location.pathname} id="main-content" tabIndex={-1} className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-panel">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/aethrion-insignia.svg"
                alt={t('common.brandAlt')}
                className="h-8 w-8"
              />
              <span className="font-display text-lg font-black tracking-[0.18em]">
                AETHRION
              </span>
            </div>
            <p className="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-gold">
              {t('common.tagline')}
            </p>
            <p className="mt-3 max-w-sm text-sm text-muted">
              {t('common.footer.intro')}
            </p>
            <a
              className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-gold hover:text-white"
              href="https://x.com/AethrionHQ"
              target="_blank"
              rel="noreferrer"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              Follow on X — @AethrionHQ
            </a>
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-platinum">
              {t('common.footer.principlesTitle')}
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {dict.common.footer.principles.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-platinum">
              {t('common.footer.exploreTitle')}
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link className="hover:text-white" to="/mint">
                  {t('common.footer.exploreMint')}
                </Link>
              </li>
              <li>
                <Link className="hover:text-white" to="/presale">
                  {t('common.footer.explorePresale')}
                </Link>
              </li>
              <li>
                <Link className="hover:text-white" to="/public-sale">
                  {t('common.footer.explorePublicSale')}
                </Link>
              </li>
              <li>
                <Link className="hover:text-white" to="/tokenomics">
                  {t('common.footer.exploreTokenomics')}
                </Link>
              </li>
              <li>
                <Link className="hover:text-white" to="/transparency">
                  {t('common.footer.exploreTransparency')}
                </Link>
              </li>
              <li>
                <Link className="hover:text-white" to="/docs">
                  {t('common.footer.exploreDocs')}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-platinum">
              {t('common.footer.statusTitle')}
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>{t('common.footer.statusContracts')}</li>
              <li>{t('common.footer.statusNetwork')}</li>
              <li>{t('common.footer.statusMainnet')}</li>
              <li>{t('common.footer.statusAudit')}</li>
              <li>{t('common.footer.statusToken')}</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line px-5 py-4 text-center text-xs text-muted">
          <p>{t('common.footer.copyright')}</p>
          <p className="mt-2">
            <Link className="hover:text-white" to="/privacy">
              {t('common.footer.legalPrivacy')}
            </Link>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <Link className="hover:text-white" to="/terms">
              {t('common.footer.legalTerms')}
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
