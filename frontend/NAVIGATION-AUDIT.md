# AETHRION Navigation Audit

Date: 30 November 2026. Branch: master, commit for this change (see below).
Scope: the approved information architecture — six-item main nav
(Free Mint Tasks added after Genesis Mint, 30 Nov 2026), grouped More
menu, five-item mobile bottom nav, and the /free-mint-tasks page.
Contracts, tokenomics, NFT supply, mint prices and deployed contract
addresses are unchanged (BSC Testnet chain 97 only; no mainnet deploy).

## Summary

- 21 routes total (20 existing + /free-mint-tasks). Every route is
  reachable, renders, and throws no uncaught page errors.
- Main nav (desktop): Home, Genesis Mint, Free Mint Tasks, Token
  Presale, Marketplace, Dashboard.
- More menu (desktop): Explore (6 links — Free Mint Tasks is NOT here,
  it lives in the main nav), Finance and Transparency (5 links),
  Resources (1 link), Administration (1 link, admin-only).
- Mobile bottom nav: Home, Mint, Marketplace, Dashboard, More (opens
  the same grouped menu as a sheet). Free Mint Tasks STAYS in the
  mobile More sheet (Explore group), because the bottom bar has no room
  for a sixth item. One shared group list drives both More menus; the
  desktop variant filters Free Mint Tasks out of Explore.
- Admin Panel link is hidden unless the connected wallet is the admin
  wallet (VITE_ADMIN_ADDRESS, the same gate the Admin page itself
  uses). The Admin page still enforces access on its own.
- Active-page indicators: the current page's nav item gets the gold
  active style plus `aria-current="page"` (desktop main nav, desktop
  More items, mobile bottom nav); the More button is highlighted
  whenever a More page is active.
- Privacy and Terms stay footer-only, not in the nav.

## Route table

| # | Path | Page | Nav location | Access | Test result |
|---|------|------|--------------|--------|-------------|
| 1 | `/` | Home | Main | Public | PASS — desktop main-nav click + mobile bottom-nav tap |
| 2 | `/mint` | Genesis Mint | Main | Public (wallet needed to mint) | PASS — desktop main-nav click + mobile bottom-nav tap |
| 3 | `/presale` | Token Presale | Main | Public (wallet needed to buy) | PASS — desktop main-nav click |
| 4 | `/marketplace` | Marketplace | Main | Public (wallet needed to trade) | PASS — desktop main-nav click + mobile bottom-nav tap; active indicator asserted |
| 5 | `/dashboard` | Dashboard | Main | Public (wallet needed for personal data) | PASS — desktop main-nav click + mobile bottom-nav tap |
| 6 | `/tokenomics` | Tokenomics | More / Explore | Public | PASS — desktop More-menu click + mobile sheet tap |
| 7 | `/referrals` | Referrals | More / Explore | Public (wallet needed for referral data) | PASS — desktop More-menu click |
| 8 | `/free-mint-tasks` | Free Mint Tasks | Main (desktop); More / Explore (mobile sheet only) | Public (wallet needed for eligibility) | PASS — desktop main-nav click, active indicator asserted (aria-current + gold style), desktop More button NOT marked active on this page; mobile sheet link visible; page test (4 tasks, post links, eligibility prompt, local checklist) |
| 9 | `/ai-agents` | AI Agents | More / Explore | Public | PASS — desktop More-menu click |
| 10 | `/community` | Community | More / Explore | Public | PASS — desktop More-menu click |
| 11 | `/roadmap` | Roadmap | More / Explore | Public | PASS — desktop More-menu click |
| 12 | `/governance` | Governance | More / Explore | Public | PASS — desktop More-menu click |
| 13 | `/public-sale` | Public Sale | More / Finance and Transparency | Public (wallet needed to claim) | PASS — desktop More-menu click |
| 14 | `/vesting` | Vesting | More / Finance and Transparency | Public | PASS — desktop More-menu click |
| 15 | `/treasury` | Treasury | More / Finance and Transparency | Public | PASS — desktop More-menu click |
| 16 | `/liquidity` | Liquidity | More / Finance and Transparency | Public | PASS — desktop More-menu click |
| 17 | `/transparency` | Transparency | More / Finance and Transparency | Public | PASS — desktop More-menu click |
| 18 | `/docs` | Documentation | More / Resources | Public | PASS — desktop More-menu click |
| 19 | `/admin` | Admin Panel | More / Administration | Admin-only | PASS — link absent with no wallet connected (count 0 in both desktop menu and mobile sheet); route still exists and the page-level gate shows "Not the configured admin wallet" |
| 20 | `/privacy` | Privacy | Footer-only | Public | PASS — route exists (footer link); smoke suite green |
| 21 | `/terms` | Terms | Footer-only | Public | PASS — route exists (footer link); smoke suite green |

## Test results

- Playwright `frontend/e2e/nav.spec.ts` (7 tests) +
  `frontend/e2e/smoke.spec.ts` (4 tests): **11 passed, 0 failed**.
  - Desktop: main nav 6 links navigate; More menu shows the 3 public
    groups and all 12 links navigate (Free Mint Tasks is not in the
    desktop More menu); Admin Panel hidden with no admin wallet;
    active-page indicator on main nav and More button; Free Mint Tasks
    marks the main-nav link active and leaves the desktop More button
    unmarked.
  - Free Mint Tasks page: 4 task titles, Follow links to
    https://x.com/AethrionHQ, Like/Repost/Reply link to the campaign
    post (3 links), connect-wallet eligibility prompt, local checklist
    toggle works.
  - Mobile (390×844): bottom bar shows 5 items; More opens the
    grouped sheet; Free Mint Tasks is present in the sheet (Explore
    group); sheet links navigate; Admin Panel absent; active indicator
    on the bottom bar.
- `npx tsc -b`: 0 errors.
- `npm run build`: exit 0. Largest chunk index 410.72 kB; Marketplace
  21.22 kB; FreeMintTasks 5.26 kB (lazy chunk).
- `npm run lint`: 0 errors, 32 warnings (was 31 — the +1 is the
  pre-existing react-refresh warning on the new lazy route line in
  main.tsx, same class as the other 31).
- `forge test` (contracts, untouched): 252 passed, 0 failed, 17 suites.

## Free Mint Tasks — campaign post note

The Like, Repost and Reply tasks target the campaign post URL
https://x.com/AethrionHQ/status/2126439455510962303. That is the
coming-soon post from 28 Nov 2026 — the only post URL in the codebase.
It is defined as a single constant (`CAMPAIGN_POST_URL`) in
`frontend/src/pages/FreeMintTasks.tsx`, so changing it takes one edit.
**The user should confirm this is the correct campaign post before
sharing the page widely.** The Follow task targets the profile
https://x.com/AethrionHQ. The checklist is stored only in the
visitor's browser (localStorage) and the page copy states it is not
verified on-chain or by the project. Eligibility uses the existing
`useGenesisMintLive` hooks (`freeClaimed`, `remainingGenesis`) and the
claim call-to-action links to `/mint`; no mint logic changed.

## Notes

- The old hamburger grid on mobile is gone, replaced by the fixed
  bottom nav. There is exactly one mobile nav.
- The header wallet button and language switcher stay visible on all
  sizes (the switcher hides below the `sm` breakpoint, where it moves
  into the mobile More sheet).
- The desktop More dropdown is wider (w-72) with gold group headings
  and scrolls if the viewport is short (max-h 75vh).
- The desktop Home link now uses `end` matching, so it is only active
  on `/` (previously it matched every route).
