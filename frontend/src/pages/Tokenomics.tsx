import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GENESIS_ALLOCATIONS } from '../data/collection';
import { useLanguage } from '../i18n';
import {
  formatBnb,
  formatTokenAmount,
  useGenesisMintLive,
  useGenesisPresaleLive,
  useGenesisVestingLive,
  usePublicSaleLive,
} from '../hooks/useLiveChain';

const SLICE_COLORS: Record<string, string> = {
  // One visual system only: black and gold with platinum. Nine shades
  // within the gold/platinum palette; the legend carries the labels.
  // No violet, no icy blue, no teal, no pink, no lime.
  'Public sale': '#f0d878',
  Liquidity: '#d4af37',
  'Ecosystem and builder grants': '#e8ecf1',
  'Treasury and operations': '#c7cdd6',
  'Team and contributors': '#9a7b1e',
  'Marketing and partnerships': '#e6c65c',
  'Community and Genesis rewards': '#9aa3b2',
  'Protocol utility and adoption': '#c9a227',
  'Strategic reserve': '#7a5f14',
};

function AllocationRing({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (label: string) => void;
}) {
  const r = 80;
  const c = 2 * Math.PI * r;
  // Cumulative arc offsets, built without reassigning a variable
  // (react-hooks/immutability): each segment starts where the
  // previous one ended.
  const segments = GENESIS_ALLOCATIONS.reduce<
    ((typeof GENESIS_ALLOCATIONS)[number] & { len: number; offset: number })[]
  >((acc, a) => {
    const len = (a.share / 100) * c;
    const offset = acc.length === 0 ? 0 : acc[acc.length - 1].offset + acc[acc.length - 1].len;
    return [...acc, { ...a, len, offset }];
  }, []);
  const active = segments.find((s) => s.label === selected) ?? segments[0];
  const { t, dict } = useLanguage();
  const allocLabel = (label: string) =>
    (dict.tokenomics.genesisAllocations as Record<string, string>)[label] ?? label;

  return (
    <svg
      viewBox="0 0 200 200"
      className="mx-auto w-full max-w-[420px]"
      role="img"
      aria-label={t('tokenomics.ring.ariaLabel')}
    >
      <circle cx="100" cy="100" r={r} fill="none" stroke="#101218" strokeWidth="26" />
      <g transform="rotate(-90 100 100)">
        {segments.map((s) => {
          const isActive = s.label === selected;
          return (
            <circle
              key={s.label}
              cx="100"
              cy="100"
              r={r}
              fill="none"
              stroke={SLICE_COLORS[s.label]}
              strokeWidth={isActive ? 30 : 26}
              strokeDasharray={`${Math.max(s.len - 2, 0)} ${c - s.len + 2}`}
              strokeDashoffset={-s.offset}
              opacity={isActive ? 1 : 0.22}
              className="cursor-pointer transition-opacity duration-300"
              onClick={() => onSelect(s.label)}
            >
              <title>
                {t('tokenomics.ring.title', {
                  label: allocLabel(s.label),
                  share: s.share,
                  tokens: s.tokens.toLocaleString(),
                })}
              </title>
            </circle>
          );
        })}
      </g>
      <text x="100" y="82" textAnchor="middle" fill="#e8ecf1" fontSize="26" fontWeight="900" fontFamily="Montserrat, Arial, sans-serif">
        {active.share}%
      </text>
      <text x="100" y="104" textAnchor="middle" fill="#c7cdd6" fontSize="12" fontWeight="600" fontFamily="Inter, Arial, sans-serif">
        {active.tokens.toLocaleString()}
      </text>
      <text x="100" y="122" textAnchor="middle" fill="#9aa3b2" fontSize="10" fontFamily="Inter, Arial, sans-serif">
        {allocLabel(active.label)}
      </text>
      <text x="100" y="138" textAnchor="middle" fill="#9aa3b2" fontSize="9" fontFamily="Inter, Arial, sans-serif">
        {t('tokenomics.ring.ofFixed')}
      </text>
    </svg>
  );
}

function SectionHead({ index, title }: { index: string; title: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
      <h2 className="text-2xl sm:text-3xl">{title}</h2>
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">{index}</p>
    </div>
  );
}

export function TokenomicsPage() {
  const [selected, setSelected] = useState<string>('Public sale');
  const active = GENESIS_ALLOCATIONS.find((a) => a.label === selected) ?? GENESIS_ALLOCATIONS[0];
  const { t, dict } = useLanguage();
  const genesisAllocLabel = (label: string) =>
    (dict.tokenomics.genesisAllocations as Record<string, string>)[label] ?? label;
  const genesisNoteKey: Record<
    string,
    | 'publicsale'
    | 'liquidity'
    | 'ecosystem'
    | 'treasury'
    | 'team'
    | 'marketing'
    | 'community'
    | 'protocol'
    | 'strategic'
  > = {
    'Public sale': 'publicsale',
    Liquidity: 'liquidity',
    'Ecosystem and builder grants': 'ecosystem',
    'Treasury and operations': 'treasury',
    'Team and contributors': 'team',
    'Marketing and partnerships': 'marketing',
    'Community and Genesis rewards': 'community',
    'Protocol utility and adoption': 'protocol',
    'Strategic reserve': 'strategic',
  };
  // Live Genesis reads for the economic monitor: rows 2-4 read the
  // Genesis NFT contract, rows 5-8 read the Genesis Presale contract,
  // rows 9-11 read the Public Sale contract (live since Phase 3, 28
  // Nov 2026). The static rows (symbol, total supply) keep their
  // dictionary values. A value that has not loaded yet stays "—", the
  // same convention the Transparency page uses.
  const genesisMint = useGenesisMintLive();
  const genesisPresale = useGenesisPresaleLive();
  const publicSale = usePublicSaleLive();
  const vesting = useGenesisVestingLive();
  const monitorRows = dict.tokenomics.monitor.rows.map((row, i) => {
    switch (i) {
      case 2:
        return {
          ...row,
          value:
            genesisMint.totalMinted.data === undefined
              ? '—'
              : genesisMint.totalMinted.data.toString(),
        };
      case 3:
        return {
          ...row,
          value:
            genesisMint.genesisMinted.data === undefined
              ? '—'
              : genesisMint.genesisMinted.data.toString(),
        };
      case 4:
        return {
          ...row,
          value:
            genesisMint.standardMinted.data === undefined
              ? '—'
              : genesisMint.standardMinted.data.toString(),
        };
      case 5:
        return {
          ...row,
          value:
            genesisPresale.totalClaims.data === undefined
              ? '—'
              : genesisPresale.totalClaims.data.toString(),
        };
      case 6:
        return { ...row, value: formatTokenAmount(genesisPresale.totalAllocated.data) };
      case 7:
        return {
          ...row,
          value:
            genesisPresale.totalRaised.data === undefined
              ? '—'
              : `${formatBnb(genesisPresale.totalRaised.data)} BNB`,
        };
      case 8:
        return { ...row, value: formatTokenAmount(genesisPresale.unallocatedReserve.data) };
      case 9:
        return {
          ...row,
          value:
            publicSale.totalClaims.data === undefined
              ? '—'
              : publicSale.totalClaims.data.toString(),
        };
      case 10:
        return { ...row, value: formatTokenAmount(publicSale.totalAllocated.data) };
      case 11:
        return {
          ...row,
          value:
            publicSale.totalRaised.data === undefined
              ? '—'
              : `${formatBnb(publicSale.totalRaised.data)} BNB`,
        };
      default:
        return row;
    }
  });

  // Allocation ledger: released, locked and remaining come from live
  // reads where the destination exists on-chain, otherwise "—".
  // Public sale (both sales live since Phase 3): released is both
  // sales' totalReleased, locked is the reserved-but-unreleased
  // amount on both sales, remaining is the never-claimed remainder
  // of the 50,000,000 bucket — the allocation ledger formulas
  // (repo/docs/AETHRION-2.0-Allocation-Ledger.md). Team: locked is
  // the vesting contract's live totalUnreleased (0 while no schedule
  // exists); remaining is its live funded balance. Every other
  // bucket sits in the deployer placeholder as one combined balance,
  // so no per-bucket split exists on-chain: "—" throughout.
  const ledgerRows = GENESIS_ALLOCATIONS.map((a) => {
    const key = genesisNoteKey[a.label];
    const destination = dict.tokenomics.ledger.destinations[key];
    let released = '—';
    let locked = '—';
    let remaining = '—';
    let note: string | undefined;
    if (key === 'publicsale') {
      const pRel = genesisPresale.totalReleased.data;
      const uRel = publicSale.totalReleased.data;
      const pAlloc = genesisPresale.totalAllocated.data;
      const uAlloc = publicSale.totalAllocated.data;
      released = formatTokenAmount(
        pRel !== undefined && uRel !== undefined ? pRel + uRel : undefined,
      );
      locked = formatTokenAmount(
        pRel !== undefined &&
          uRel !== undefined &&
          pAlloc !== undefined &&
          uAlloc !== undefined
          ? pAlloc - pRel + (uAlloc - uRel)
          : undefined,
      );
      remaining = formatTokenAmount(
        pAlloc !== undefined && uAlloc !== undefined
          ? 50_000_000n * 10n ** 18n - pAlloc - uAlloc
          : undefined,
      );
      note = dict.tokenomics.ledger.publicSaleNote;
    } else if (key === 'team') {
      // No schedule can exist yet, so nothing has been released to a
      // beneficiary: with zero schedules the released amount is 0 by
      // construction (releases only happen through a schedule).
      released = vesting.scheduleCount.data === 0n ? '0' : '—';
      locked = formatTokenAmount(vesting.totalUnreleased.data);
      remaining = formatTokenAmount(vesting.vestingBalance.data);
      note = dict.tokenomics.ledger.teamNote;
    }
    return { label: a.label, share: a.share, tokens: a.tokens, destination, released, locked, remaining, note };
  });

  return (
    <div>
      {/* Museum header — same language as the Mint and Marketplace pages */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('tokenomics.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('tokenomics.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 06</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('tokenomics.hero.titlePrefix')}<span className="text-gradient">{t('tokenomics.hero.titleHighlight')}</span>
        </h1>
        <p className="mt-6 max-w-2xl font-display text-lg font-extrabold leading-relaxed text-platinum-bright">
          {t('tokenomics.hero.leadIn')}
        </p>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
          {t('tokenomics.hero.para1')}
        </p>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
          {t('tokenomics.hero.para2')}
        </p>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
          {t('tokenomics.hero.para3')}
        </p>
        <p className="mt-6 font-display text-base font-extrabold uppercase tracking-[0.28em] text-platinum-bright sm:text-lg">
          {t('tokenomics.hero.closing')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Economy stats — hairline-ruled index row */}
        <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          {dict.tokenomics.economyStats.map((s) => (
            <div key={s.label} className="px-4 py-8 first:pl-0 sm:px-6">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">{s.label}</p>
              <p className="mt-3 font-display text-3xl font-black text-platinum-bright sm:text-4xl lg:text-3xl">{s.value}</p>
              <p className="mt-2 text-sm text-muted">{s.sub}</p>
            </div>
          ))}
        </div>

        {/* Allocation — the Genesis 9-way split, ledger beside the ring */}
        <div className="mt-14">
          <SectionHead index="01" title={t('tokenomics.sections.allocation')} />
          <p className="mt-6 max-w-3xl text-base leading-relaxed text-muted">
            {t('tokenomics.allocationIntro')}
          </p>
          <div className="mt-10 grid items-start gap-10 lg:grid-cols-2">
            <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
              <AllocationRing selected={selected} onSelect={setSelected} />
              <p className="mt-4 text-center text-sm text-muted">
                {t('tokenomics.ringCaption')}
              </p>
            </div>
            <ul className="divide-y divide-line border-y border-line">
              {GENESIS_ALLOCATIONS.map((a, i) => {
                const isActive = a.label === selected;
                return (
                  <li key={a.label}>
                    <button
                      type="button"
                      onClick={() => setSelected(a.label)}
                      aria-pressed={isActive}
                      className={`flex w-full items-center gap-4 py-5 text-left transition ${
                        isActive ? 'bg-surface' : 'hover:bg-panel'
                      }`}
                    >
                      <span
                        className="h-10 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: SLICE_COLORS[a.label] }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
                          {String(i + 1).padStart(2, '0')} — {t('tokenomics.allocation.ofSupply', { share: a.share })}
                        </span>
                        <span className="mt-1 block font-display text-lg font-extrabold text-platinum-bright">
                          {genesisAllocLabel(a.label)}
                        </span>
                        <span className="mt-1 block text-sm text-platinum">
                          {t('tokenomics.tokensCount', { count: a.tokens.toLocaleString() })}
                        </span>
                      </span>
                      <span
                        className={`ml-auto shrink-0 font-display text-xl font-black ${
                          isActive ? 'text-gold-bright' : 'text-platinum-bright'
                        }`}
                      >
                        {a.share}%
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Selected allocation detail */}
          <div className="mt-10 border-y border-gold/40 py-10">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.28em] text-gold">
              {t('tokenomics.allocation.selectedLabel')}
            </p>
            <p className="mt-4 font-display text-3xl font-black text-platinum-bright sm:text-4xl">
              {genesisAllocLabel(active.label)}
            </p>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-platinum">
              {t('tokenomics.allocation.detail', {
                tokens: active.tokens.toLocaleString(),
                share: active.share,
              })}{' '}
              {dict.tokenomics.genesisPlan.notes[genesisNoteKey[active.label]]}
            </p>
            <div className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${active.share}%`, backgroundColor: SLICE_COLORS[active.label] }}
              />
            </div>
            <p className="mt-3 font-mono text-xs uppercase tracking-[0.2em] text-muted">
              {t('tokenomics.allocation.ofTotal', { share: active.share })}
            </p>
          </div>
        </div>

        {/* Allocation ledger — every bucket, its destination, live state */}
        <div className="mt-20">
          <SectionHead index="02" title={t('tokenomics.sections.ledger')} />
          <p className="mt-6 max-w-3xl text-base leading-relaxed text-muted">
            {dict.tokenomics.ledger.intro}
          </p>
          <div className="mt-8 overflow-x-auto rounded-[4px] border border-line">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-panel text-muted">
                  <th className="px-5 py-3 font-semibold">{dict.tokenomics.ledger.headers.bucket}</th>
                  <th className="px-5 py-3 font-semibold">{dict.tokenomics.ledger.headers.share}</th>
                  <th className="px-5 py-3 font-semibold">{dict.tokenomics.ledger.headers.tokens}</th>
                  <th className="px-5 py-3 font-semibold">{dict.tokenomics.ledger.headers.destination}</th>
                  <th className="px-5 py-3 font-semibold">{dict.tokenomics.ledger.headers.released}</th>
                  <th className="px-5 py-3 font-semibold">{dict.tokenomics.ledger.headers.locked}</th>
                  <th className="px-5 py-3 font-semibold">{dict.tokenomics.ledger.headers.remaining}</th>
                </tr>
              </thead>
              <tbody>
                {ledgerRows.map((row) => (
                  <tr key={row.label} className="border-b border-line last:border-0">
                    <td className="px-5 py-3 font-semibold">
                      {genesisAllocLabel(row.label)}
                      {row.note !== undefined && (
                        <span className="mt-1 block text-xs font-normal text-muted">{row.note}</span>
                      )}
                    </td>
                    <td className="px-5 py-3 font-mono">{row.share}%</td>
                    <td className="px-5 py-3 font-mono">{row.tokens.toLocaleString()}</td>
                    <td className="px-5 py-3 text-muted">{row.destination}</td>
                    <td className="px-5 py-3 font-mono">{row.released}</td>
                    <td className="px-5 py-3 font-mono">{row.locked}</td>
                    <td className="px-5 py-3 font-mono">{row.remaining}</td>
                  </tr>
                ))}
                <tr className="bg-panel font-semibold">
                  <td className="px-5 py-3">{dict.tokenomics.ledger.totalLabel}</td>
                  <td className="px-5 py-3 font-mono">100%</td>
                  <td className="px-5 py-3 font-mono">1,000,000,000</td>
                  <td className="px-5 py-3 text-muted">—</td>
                  <td className="px-5 py-3 font-mono">—</td>
                  <td className="px-5 py-3 font-mono">—</td>
                  <td className="px-5 py-3 font-mono">—</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-muted">{dict.tokenomics.ledger.reconcile}</p>
        </div>

        {/* How the token moves */}
        <div className="mt-20">
          <SectionHead index="03" title={t('tokenomics.sections.flows')} />
          <ul className="mt-2 divide-y divide-line">
            {dict.tokenomics.flows.map((f, i) => (
              <li key={f.title} className="grid gap-2 py-7 sm:grid-cols-[3rem_1fr_auto] sm:items-start sm:gap-6">
                <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-muted">
                  {String(i + 1).padStart(2, '0')}
                </p>
                <div>
                  <h3 className="font-display text-xl font-extrabold text-platinum-bright">{f.title}</h3>
                  <p className="mt-2 max-w-3xl text-base leading-relaxed text-muted">{f.body}</p>
                </div>
                <p className="font-mono text-sm font-semibold text-gold-bright sm:text-right">{f.stat}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* Live economic monitor */}
        <div className="mt-20">
          <SectionHead index="04" title={t('tokenomics.sections.monitor')} />
          <p className="mt-6 max-w-3xl text-base leading-relaxed text-muted">
            {t('tokenomics.monitor.intro')}
          </p>
          <div className="mt-8 overflow-x-auto rounded-[4px] border border-line">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-panel text-muted">
                  <th className="px-5 py-3 font-semibold">{t('tokenomics.monitor.metricHeader')}</th>
                  <th className="px-5 py-3 font-semibold">{t('tokenomics.monitor.valueHeader')}</th>
                  <th className="px-5 py-3 font-semibold">{t('tokenomics.monitor.sourceHeader')}</th>
                </tr>
              </thead>
              <tbody>
                {monitorRows.map((row) => (
                  <tr key={row.metric} className="border-b border-line last:border-0">
                    <td className="px-5 py-3 font-semibold">{row.metric}</td>
                    <td className="px-5 py-3 font-mono">{row.value}</td>
                    <td className="px-5 py-3 text-muted">{row.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Presale details */}
        <div className="mt-20">
          <SectionHead index="05" title={t('tokenomics.sections.presale')} />
          <div className="mt-2 grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {dict.tokenomics.presaleStats.map((s) => (
              <div key={s.label} className="px-4 py-8 first:pl-0 sm:px-6">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">{s.label}</p>
                <p className="mt-3 font-display text-3xl font-black text-platinum-bright sm:text-4xl lg:text-3xl">{s.value}</p>
                <p className="mt-2 text-sm text-muted">{s.sub}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">
            {t('tokenomics.presalePerToken')}
          </p>
        </div>

        {/* Genesis vesting — 12-month cliff, 36-month linear */}
        <div className="mt-20">
          <SectionHead index="06" title={t('tokenomics.genesisVesting.title')} />
          <p className="mt-6 max-w-3xl text-base leading-relaxed text-muted">
            {t('tokenomics.genesisVesting.intro')}
          </p>
          <ul className="mt-8 divide-y divide-line text-base leading-relaxed text-platinum">
            <li className="py-4">
              <span className="font-semibold text-platinum-bright">
                {t('tokenomics.genesisVesting.teamLabel')}
              </span>
              <span className="mt-1 block text-sm text-muted">
                {t('tokenomics.genesisVesting.teamNote')}
              </span>
            </li>
          </ul>
          <p className="mt-6 max-w-3xl text-base leading-relaxed text-muted">
            {t('tokenomics.genesisVesting.ecosystemNote')}
          </p>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted">
            {t('tokenomics.genesisVesting.multisigNote')}
          </p>
          <p className="mt-6">
            <Link to="/vesting" className="font-display text-sm font-extrabold uppercase tracking-[0.2em] text-gold underline decoration-gold/40 underline-offset-4 transition hover:text-gold-bright">
              {dict.tokenomics.genesisVesting.vestingLink} →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
