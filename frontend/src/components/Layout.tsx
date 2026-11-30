import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAccount } from 'wagmi';
import { WalletButton } from './WalletButton';
import { LanguageSwitcher, useLanguage } from '../i18n';

// Admin visibility gate for the nav. Same rule as the Admin page
// itself: the connected wallet must be VITE_ADMIN_ADDRESS. That
// address is the admin wallet (0xFB92…, ADM-1), which is also
// OWNER_ADDRESS — the two are the same wallet, so the nav link and
// the page gate can never disagree. When no wallet is connected, or
// the wallet is not the admin, the Admin Panel link is hidden
// entirely (not just disabled). The Admin page still enforces access
// on its own — this is only the nav visibility.
const ADMIN_ADDRESS = (import.meta.env.VITE_ADMIN_ADDRESS ?? '').trim().toLowerCase();
const IS_ADMIN_CONFIGURED = ADMIN_ADDRESS !== '';

type NavItem = { to: string; label: string };
type NavGroup = { heading: string; items: NavItem[] };

export function Layout() {
  const { t, dict } = useLanguage();
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const { address, isConnected } = useAccount();

  const isAdminWallet =
    IS_ADMIN_CONFIGURED && isConnected && address?.toLowerCase() === ADMIN_ADDRESS;

  // Approved information architecture (30 Nov 2026), updated the same
  // day: six items in the main nav; Free Mint Tasks sits after Genesis
  // Mint. Everything else lives in the grouped More menu.
  const NAV_MAIN: NavItem[] = [
    { to: '/', label: t('common.nav.home') },
    { to: '/mint', label: t('common.nav.genesisMint') },
    { to: '/free-mint-tasks', label: t('common.nav.freeMintTasks') },
    { to: '/presale', label: t('common.nav.tokenPresale') },
    { to: '/marketplace', label: t('common.nav.marketplace') },
    { to: '/dashboard', label: t('common.nav.dashboard') },
  ];

  const MORE_GROUPS: NavGroup[] = [
    {
      heading: t('common.nav.groups.explore'),
      items: [
        { to: '/tokenomics', label: t('common.nav.tokenomics') },
        { to: '/referrals', label: t('common.nav.referrals') },
        { to: '/free-mint-tasks', label: t('common.nav.freeMintTasks') },
        { to: '/ai-agents', label: t('common.nav.aiAgents') },
        { to: '/community', label: t('common.nav.community') },
        { to: '/roadmap', label: t('common.nav.roadmap') },
        { to: '/governance', label: t('common.nav.governance') },
      ],
    },
    {
      heading: t('common.nav.groups.finance'),
      items: [
        { to: '/public-sale', label: t('common.nav.publicSale') },
        { to: '/vesting', label: t('common.nav.vesting') },
        { to: '/treasury', label: t('common.nav.treasury') },
        { to: '/liquidity', label: t('common.nav.liquidity') },
        { to: '/transparency', label: t('common.nav.transparency') },
      ],
    },
    {
      heading: t('common.nav.groups.resources'),
      items: [{ to: '/docs', label: t('common.nav.documentation') }],
    },
    ...(isAdminWallet
      ? [
          {
            heading: t('common.nav.groups.administration'),
            items: [{ to: '/admin', label: t('common.nav.adminPanel') }],
          },
        ]
      : []),
  ];

  // Free Mint Tasks lives in the desktop main nav (after Genesis Mint),
  // so the desktop More menu drops it from Explore to avoid showing the
  // same link twice on desktop. The mobile More sheet keeps it, because
  // the mobile bottom bar has no room for a sixth item. One shared group
  // list (MORE_GROUPS), one filter for the desktop variant.
  const DESKTOP_MORE_GROUPS: NavGroup[] = MORE_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.to !== '/free-mint-tasks'),
  })).filter((group) => group.items.length > 0);

  const MORE_PATHS = MORE_GROUPS.flatMap((g) => g.items.map((i) => i.to));
  const DESKTOP_MORE_PATHS = DESKTOP_MORE_GROUPS.flatMap((g) =>
    g.items.map((i) => i.to),
  );
  const isMoreActive = MORE_PATHS.includes(location.pathname);
  const isDesktopMoreActive = DESKTOP_MORE_PATHS.includes(location.pathname);

  // Mobile bottom nav: Home, Mint, Marketplace, Dashboard, More.
  // The More button opens the same grouped menu as a sheet above it.
  const BOTTOM_NAV: NavItem[] = [
    { to: '/', label: t('common.nav.home') },
    { to: '/mint', label: t('common.nav.mint') },
    { to: '/marketplace', label: t('common.nav.marketplace') },
    { to: '/dashboard', label: t('common.nav.dashboard') },
  ];

  // Close the "More" menu when the route changes.
  const currentPath = location.pathname;
  const [lastPath, setLastPath] = useState(currentPath);
  if (lastPath !== currentPath) {
    setLastPath(currentPath);
    if (moreOpen) setMoreOpen(false);
  }

  const renderMoreGroups = (groups: NavGroup[], onNavigate: () => void) => (
    <>
      {groups.map((group, gi) => (
        <div key={group.heading} className={gi === 0 ? '' : 'mt-2 border-t border-line pt-2'}>
          <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-gold">
            {group.heading}
          </p>
          {group.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-semibold ${
                  isActive ? 'bg-gold/20 text-white' : 'text-platinum hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      ))}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-ink pb-16 text-platinum-bright xl:pb-0">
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
                end={item.to === '/'}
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
                className={`whitespace-nowrap rounded-full px-1.5 py-2 text-sm font-semibold transition hover:text-white ${
                  isDesktopMoreActive ? 'bg-gold/20 text-white' : 'text-platinum'
                }`}
              >
                {t('common.nav.more')} {moreOpen ? '▴' : '▾'}
              </button>
              {moreOpen ? (
                <div className="absolute right-0 mt-2 max-h-[75vh] w-72 overflow-y-auto rounded-[14px] border border-line bg-surface p-2 shadow-xl">
                  {renderMoreGroups(DESKTOP_MORE_GROUPS, () => setMoreOpen(false))}
                </div>
              ) : null}
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden sm:block">
              <LanguageSwitcher />
            </span>
            <WalletButton />
          </div>
        </div>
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

      {/* Mobile bottom navigation (replaces the old hamburger grid).
          Five items: Home, Mint, Marketplace, Dashboard, More. The More
          button opens the same grouped menu as a sheet above the bar. */}
      <div className="fixed inset-x-0 bottom-0 z-40 xl:hidden">
        {moreOpen ? (
          <div
            className="max-h-[70vh] overflow-y-auto border-t border-line bg-ink px-5 py-4"
            role="dialog"
            aria-label={t('common.nav.more')}
          >
            {renderMoreGroups(MORE_GROUPS, () => setMoreOpen(false))}
            <div className="mt-3 flex items-center gap-3 border-t border-line pt-4">
              <LanguageSwitcher />
            </div>
          </div>
        ) : null}
        <nav
          className="grid grid-cols-5 border-t border-line bg-ink/95 backdrop-blur"
          aria-label={t('common.nav.mobileNav')}
        >
          {BOTTOM_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-1 py-3 text-xs font-semibold transition ${
                  isActive ? 'text-gold' : 'text-platinum hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className={`flex flex-col items-center gap-0.5 px-1 py-3 text-xs font-semibold transition hover:text-white ${
              isMoreActive ? 'text-gold' : 'text-platinum'
            }`}
          >
            {t('common.nav.more')} {moreOpen ? '▴' : '▾'}
          </button>
        </nav>
      </div>
    </div>
  );
}
