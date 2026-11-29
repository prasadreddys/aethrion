import { useState } from 'react';
import { GENESIS_CONTRACTS_DEPLOYED } from '../config/contracts';
import { BSC_TESTNET_EXPLORER } from '../config/wagmi';
import { GENESIS_ALLOCATIONS, GENESIS_COLLECTION } from '../data/collection';
import { useLanguage } from '../i18n';
import {
  formatBnb,
  formatTokenAmount,
  useGenesisMintLive,
  useGenesisPresaleLive,
} from '../hooks/useLiveChain';
import { LiveReadError } from '../components/LiveReadError';

// The contract register lives in the i18n dictionary
// (dict.transparency.contracts.items): the five Genesis contracts, each
// expandable to its verification detail. All five are deployed on BSC
// Testnet (chain 97) and verified on Sourcify (exact match); every
// address links to BscScan and every verification status links to its
// Sourcify page. Stats and ledger figures are read live from the
// Genesis contracts — a value that has not loaded yet renders "—",
// never a placeholder number. The Genesis token and vesting treasury
// addresses are carried in the dictionary items themselves: they are
// not wired into frontend/src/config/contracts.ts.

// Verification checklist items carry a status key, not a display string:
// 'pending' reuses the shared common.status.pending, 'done' reuses
// common.status.done, the other two map to
// transparency.verification.statusToBeConfirmed / .statusComingSoon.
const VERIFICATION_STATUS_KEY = {
  pending: 'common.status.pending',
  done: 'common.status.done',
  tbc: 'transparency.verification.statusToBeConfirmed',
  soon: 'transparency.verification.statusComingSoon',
} as const;

// Sourcify contract page for a full-match verification on chain 97.
const sourcifyUrl = (address: string) =>
  `https://repo.sourcify.dev/contracts/full_match/97/${address}/`;

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line/60 py-2.5 text-sm last:border-0">
      <span className="w-36 shrink-0 text-muted">{label}</span>
      <span className="font-mono text-platinum-bright">{value}</span>
    </div>
  );
}

function SectionHead({
  id,
  index,
  title,
  note,
}: {
  id: string;
  index: string;
  title: string;
  note?: string;
}) {
  return (
    <div id={id} className="mt-14 scroll-mt-6">
      <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
        <h2 className="text-2xl sm:text-3xl">{title}</h2>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">{index}</p>
      </div>
      {note ? <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">{note}</p> : null}
    </div>
  );
}

export function TransparencyPage() {
  const { t, dict } = useLanguage();
  const tr = dict.transparency;
  const [openContract, setOpenContract] = useState<number | null>(null);

  // Live chain reads from the Genesis contracts: NFT mints from the
  // Genesis NFT, claims and allocations from the Genesis presale.
  const mintLive = useGenesisMintLive();
  const presaleLive = useGenesisPresaleLive();
  // All reads share one transport, so in practice they fail together.
  // Any error means the page cannot read the chain, and the error line
  // below replaces the permanent "—".
  const liveError =
    mintLive.totalMinted.isError ||
    presaleLive.totalClaims.isError ||
    presaleLive.totalAllocated.isError ||
    presaleLive.totalRaised.isError ||
    presaleLive.unallocatedReserve.isError;
  const refetchAll = () => {
    mintLive.refetchAll();
    presaleLive.refetchAll();
  };
  const totalMinted = mintLive.totalMinted.data;
  const totalClaims = presaleLive.totalClaims.data;
  const topValues = [
    totalMinted === undefined ? '—' : totalMinted.toString(),
    totalClaims === undefined ? '—' : totalClaims.toString(),
    formatTokenAmount(presaleLive.totalAllocated.data),
    formatBnb(presaleLive.totalRaised.data),
  ];
  const supplyValues = [
    totalMinted === undefined ? '—' : totalMinted.toString(),
    totalMinted === undefined
      ? '—'
      : (GENESIS_COLLECTION.totalSupply - Number(totalMinted)).toLocaleString(),
    totalClaims === undefined ? '—' : totalClaims.toString(),
    formatTokenAmount(presaleLive.totalAllocated.data),
  ];
  const ledgerStatus = (label: string) => {
    if (label === 'Public sale') {
      return presaleLive.totalAllocated.data === undefined
        ? '—'
        : t('transparency.ledger.allocated', {
            amount: formatTokenAmount(presaleLive.totalAllocated.data),
          });
    }
    return t('transparency.ledger.notDistributed');
  };
  const allocationTotal = GENESIS_ALLOCATIONS.reduce((s, a) => s + a.tokens, 0);

  return (
    <div>
      {/* Museum header — same language as the Mint page */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('transparency.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('transparency.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">{t('transparency.hero.number')}</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('transparency.hero.titleBefore')}
          <span className="text-gradient">{t('transparency.hero.titleAccent')}</span>
        </h1>
        <p className="mt-6 max-w-2xl font-display text-lg font-extrabold leading-relaxed text-platinum-bright">
          {t('transparency.hero.leadIn')}
        </p>
        <p className="mt-4 max-w-2xl font-display text-lg font-extrabold leading-relaxed text-platinum-bright">
          {t('transparency.hero.line')}
        </p>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
          {t('transparency.hero.body')}
        </p>
        <ul className="mt-4 max-w-2xl list-disc space-y-1 pl-5 text-lg leading-relaxed text-muted">
          {tr.hero.principles.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <p className="mt-6 font-display text-base font-extrabold uppercase tracking-[0.28em] text-platinum-bright sm:text-lg">
          {t('transparency.hero.closing')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {liveError ? <LiveReadError onRetry={refetchAll} /> : null}
        {/* Registry index — hairline-ruled, values read live */}
        <div className="grid grid-cols-2 divide-x divide-line lg:grid-cols-4">
          {tr.stats.map((s, i) => (
            <div key={s.label} className="px-5 py-8 first:pl-0 sm:px-8">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">{s.label}</p>
              <p className="mt-3 font-display text-4xl font-black text-platinum-bright sm:text-5xl">{topValues[i] ?? '—'}</p>
              <p className="mt-2 text-sm text-muted">{s.sub}</p>
            </div>
          ))}
        </div>

        {/* Chain band */}
        <div className="mt-2 flex flex-wrap items-center gap-3 border-y border-line py-6">
          <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
            {t('transparency.chain.label')}
          </span>
          <span className="rounded-full border border-gold/60 bg-gold/10 px-4 py-1.5 text-sm font-semibold text-platinum-bright">
            {t('transparency.chain.testnet')}
          </span>
          <span className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-semibold text-muted">
            {t('transparency.chain.mainnet')}
          </span>
          <a
            href={BSC_TESTNET_EXPLORER}
            target="_blank"
            rel="noreferrer"
            className="ml-auto text-sm text-gold-bright underline decoration-gold-bright/40 underline-offset-4"
          >
            testnet.bscscan.com
          </a>
        </div>

        {/* Deployment notice — live banner once deployed */}
        <div className="mt-10 border-y border-gold/40 py-10">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.28em] text-gold">
            {GENESIS_CONTRACTS_DEPLOYED
              ? t('transparency.deployed.heading')
              : t('transparency.locked.heading')}
          </p>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-platinum">
            {GENESIS_CONTRACTS_DEPLOYED
              ? t('transparency.deployed.body1')
              : t('transparency.locked.body1')}
          </p>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted">
            {GENESIS_CONTRACTS_DEPLOYED
              ? t('transparency.deployed.body2')
              : t('transparency.locked.body2')}
          </p>
        </div>

        <div className="mt-14 grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
          {/* Register index — museum index, sticky */}
          <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
            <p className="border-b border-line pb-4 font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
              {t('transparency.index.title')}
            </p>
            {tr.index.modes.map((m) => (
              <div key={m.mode} className="border-b border-line py-5">
                <p className="font-display text-sm font-extrabold uppercase tracking-[0.14em] text-platinum-bright">
                  {m.mode}
                </p>
                <ul className="mt-3 space-y-2">
                  {m.items.map((i) => (
                    <li key={i.href}>
                      <a href={i.href} className="text-sm text-muted hover:text-gold-bright">
                        {i.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </aside>

          <div className="min-w-0">
            {/* Contract register — expandable rows */}
            <div id="contracts" className="scroll-mt-6">
              <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
                <h2 className="text-2xl sm:text-3xl">{t('transparency.contracts.title')}</h2>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">{t('transparency.contracts.index')}</p>
              </div>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">
                {t('transparency.contracts.intro')}
              </p>
              <div className="mt-8 border-t border-line">
                {tr.contracts.items.map((c, i) => {
                  const open = openContract === i;
                  const addr = c.address;
                  return (
                    <div key={c.name} className="border-b border-line">
                      <button
                        type="button"
                        onClick={() => setOpenContract(open ? null : i)}
                        aria-expanded={open}
                        className="flex w-full flex-wrap items-baseline gap-x-4 gap-y-1 py-5 text-left"
                      >
                        <span className="font-display text-lg font-black text-gold-bright">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="font-mono text-base font-bold text-platinum-bright">
                          {c.name}
                        </span>
                        <span className="min-w-0 flex-1 text-sm text-muted">{c.role}</span>
                        {addr && (
                          <span className="min-w-0 truncate font-mono text-xs text-gold-bright" title={addr}>
                            {addr.slice(0, 6)}…{addr.slice(-4)}
                          </span>
                        )}
                        <span className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-gold">
                          {GENESIS_CONTRACTS_DEPLOYED
                            ? t('transparency.contracts.deployed')
                            : t('transparency.contracts.notDeployed')}
                        </span>
                        <span
                          aria-hidden="true"
                          className="font-display text-lg font-extrabold text-muted"
                        >
                          {open ? '−' : '+'}
                        </span>
                      </button>
                      {open && (
                        <div className="pb-6 pl-0 sm:pl-12">
                          <p className="font-mono text-xs text-muted">{c.file}</p>
                          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-platinum">
                            {c.detail.map((d) => (
                              <li key={d} className="border-l-2 border-gold/50 pl-4">
                                {d}
                              </li>
                            ))}
                          </ul>
                          <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
                            <span className="text-muted">
                              {t('transparency.contracts.addressLabel')}{' '}
                              {addr ? (
                                <a
                                  href={`${BSC_TESTNET_EXPLORER}/address/${addr}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-mono text-gold-bright underline decoration-gold-bright/40 underline-offset-4"
                                >
                                  {addr}
                                </a>
                              ) : (
                                <span className="font-mono text-platinum-bright">
                                  {t('common.notDeployed.title')}
                                </span>
                              )}
                            </span>
                            <span className="text-muted">
                              {t('transparency.contracts.verificationLabel')}{' '}
                              {addr && GENESIS_CONTRACTS_DEPLOYED ? (
                                <a
                                  href={sourcifyUrl(addr)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-gold-bright underline decoration-gold-bright/40 underline-offset-4"
                                >
                                  {t('transparency.contracts.verificationValue')}
                                </a>
                              ) : (
                                <span className="text-platinum-bright">{t('transparency.contracts.verificationValue')}</span>
                              )}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Supply data */}
            <SectionHead
              id="supply"
              index={t('transparency.supply.index')}
              title={t('transparency.supply.title')}
              note={t('transparency.supply.note')}
            />
            <div className="mt-8 grid grid-cols-2 divide-x divide-line lg:grid-cols-4">
              {tr.supply.stats.map((s, i) => (
                <div key={s.label} className="px-5 py-8 first:pl-0 sm:px-8">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">{s.label}</p>
                  <p className="mt-3 font-display text-4xl font-black text-platinum-bright sm:text-5xl">{supplyValues[i] ?? '—'}</p>
                  <p className="mt-2 text-sm text-muted">{s.sub}</p>
                </div>
              ))}
            </div>

            {/* Activity ledger */}
            <SectionHead
              id="feed"
              index={t('transparency.feed.index')}
              title={t('transparency.feed.title')}
              note={t('transparency.feed.note')}
            />
            <div className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th className="py-3 pr-4 font-semibold">{t('transparency.feed.headerTime')}</th>
                    <th className="py-3 pr-4 font-semibold">{t('transparency.feed.headerEvent')}</th>
                    <th className="py-3 pr-4 font-semibold">{t('transparency.feed.headerTokenAmount')}</th>
                    <th className="py-3 font-semibold">{t('transparency.feed.headerTransaction')}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={4} className="border-b border-line py-5 text-muted">
                      {t('transparency.feed.empty')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Verification checklist */}
            <SectionHead
              id="verification"
              index={t('transparency.verification.index')}
              title={t('transparency.verification.title')}
              note={t('transparency.verification.note')}
            />
            <div className="mt-8">
              {tr.verification.items.map((v) => (
                <div
                  key={v.item}
                  className="grid gap-1 border-b border-line py-5 sm:grid-cols-[1fr_10rem] sm:gap-6"
                >
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-platinum-bright">
                      {v.item}
                    </h3>
                    <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{v.note}</p>
                  </div>
                  <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright sm:pt-1 sm:text-right">
                    {t(VERIFICATION_STATUS_KEY[v.status as keyof typeof VERIFICATION_STATUS_KEY])}
                  </p>
                </div>
              ))}
            </div>

            {/* Allocation ledger */}
            <SectionHead
              id="ledger"
              index={t('transparency.ledger.index')}
              title={t('transparency.ledger.title')}
              note={t('transparency.ledger.note')}
            />
            <div className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th className="py-3 pr-4 font-semibold">{t('transparency.ledger.headerAllocation')}</th>
                    <th className="py-3 pr-4 font-semibold">{t('transparency.ledger.headerTokens')}</th>
                    <th className="py-3 pr-4 font-semibold">{t('transparency.ledger.headerShare')}</th>
                    <th className="py-3 font-semibold">{t('transparency.ledger.headerStatus')}</th>
                  </tr>
                </thead>
                <tbody>
                  {GENESIS_ALLOCATIONS.map((a) => (
                    <tr key={a.label} className="border-b border-line">
                      <td className="py-3 pr-4 font-semibold text-platinum-bright">{tr.ledger.allocations[a.label as keyof typeof tr.ledger.allocations]}</td>
                      <td className="py-3 pr-4">{a.tokens.toLocaleString()}</td>
                      <td className="py-3 pr-4">{a.share}%</td>
                      <td className="py-3 text-muted">{ledgerStatus(a.label)}</td>
                    </tr>
                  ))}
                  <tr className="font-semibold">
                    <td className="py-3 pr-4 text-platinum-bright">{t('transparency.ledger.total')}</td>
                    <td className="py-3 pr-4">{allocationTotal.toLocaleString()}</td>
                    <td className="py-3 pr-4">100%</td>
                    <td className="py-3" />
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Vesting and liquidity */}
            <SectionHead
              id="vesting"
              index={t('transparency.vesting.index')}
              title={t('transparency.vesting.title')}
            />
            <div className="mt-8">
              <section className="border-t border-line pt-8">
                <h3 className="text-xl">{t('transparency.vesting.vestingTitle')}</h3>
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  {t('transparency.vesting.vestingBody')}
                </p>
              </section>
            </div>

            {/* Security */}
            <SectionHead
              id="security"
              index={t('transparency.security.index')}
              title={t('transparency.security.title')}
            />
            <div className="mt-8">
              <p className="max-w-3xl text-base leading-relaxed text-platinum">
                {t('transparency.security.intro')}
              </p>
              <div className="mt-6">
                {tr.security.rows.map((r) => (
                  <DetailRow key={r.label} label={r.label} value={r.value} />
                ))}
              </div>
              <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted">
                {t('transparency.security.note')}
              </p>
            </div>

            {/* Investigation */}
            <SectionHead
              id="transaction"
              index={t('transparency.transaction.index')}
              title={t('transparency.transaction.title')}
              note={t('transparency.transaction.note')}
            />
            <div className="mt-8">
              {tr.transaction.rows.map((label) => (
                <DetailRow key={label} label={label} value="—" />
              ))}
            </div>

            <div className="mt-14 grid gap-12 lg:grid-cols-2 lg:gap-16">
              <section id="transfers" className="scroll-mt-6 border-t border-line pt-8">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-xl">{t('transparency.transfers.title')}</h3>
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">{t('transparency.transfers.count')}</p>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  {t('transparency.transfers.body')}
                </p>
              </section>
              <section id="balances" className="scroll-mt-6 border-t border-line pt-8">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-xl">{t('transparency.balances.title')}</h3>
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">{t('transparency.balances.count')}</p>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  {t('transparency.balances.body')}
                </p>
              </section>
            </div>

            <div className="mt-14 grid gap-12 lg:grid-cols-2 lg:gap-16">
              <section id="holders" className="scroll-mt-6 border-t border-line pt-8">
                <h3 className="text-xl">{t('transparency.holders.title')}</h3>
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  {t('transparency.holders.body')}
                </p>
              </section>
              <section id="alerts" className="scroll-mt-6 border-t border-line pt-8">
                <h3 className="text-xl">{t('transparency.alerts.title')}</h3>
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  {t('transparency.alerts.body')}
                </p>
              </section>
            </div>
          </div>
        </div>

        <p className="mt-14 border-t border-line pt-6 text-xs leading-relaxed text-muted">
          {t('transparency.footer')}
        </p>
      </div>
    </div>
  );
}
