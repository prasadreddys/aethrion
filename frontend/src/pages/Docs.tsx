import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { NotDeployed } from '../components/ui';
import { BSC_TESTNET_EXPLORER } from '../config/wagmi';
import { useLanguage } from '../i18n';

// Archive entry status is a key into dict.docs.status ('repository' |
// 'onSite' | 'comingSoon'); the label is translated, the key is logic.
type ArchiveEntry = {
  title: string;
  desc: string;
  status: string;
  to?: string;
  linkLabel?: string;
};

type ArchiveSection = {
  numeral: string;
  name: string;
  tagline: string;
  entries: ArchiveEntry[];
};

const CODE_BLOCK = `// GenesisPresale.sol — the claim terms, as written in the contract
uint256 public constant CLAIM_PRICE         = 0.01 ether; // BNB per claim
uint256 public constant TOKENS_PER_CLAIM    = 50_000 ether;
uint256 public constant MAX_CLAIMS          = 333;
uint256 public constant MAX_ALLOCATION      = 16_650_000 ether;
uint256 public constant PRESALE_RESERVE     = 50_000_000 ether;
uint256 public constant UNALLOCATED_RESERVE = 33_350_000 ether;
uint256 public constant REFERRAL_COMMISSION = 0.001 ether;
uint256 public constant PROJECT_SHARE       = 0.009 ether;

// AethrionGenesisNFT.sol — the collection limits
uint256 public constant MAX_SUPPLY          = 50_000;
uint256 public constant GENESIS_SUPPLY      = 333;
uint256 public constant STANDARD_SUPPLY     = 49_667;
uint256 public constant MAX_PER_WALLET      = 25;
uint256 public constant FREE_PER_WALLET     = 1;
uint256 public constant PAID_PRICE          = 0.002 ether;
uint96  public constant DEFAULT_ROYALTY_BPS = 500; // 5%`;

// Sourcify contract page for a full-match verification on chain 97.
// Same pattern as the Transparency register.
const sourcifyUrl = (address: string) =>
  `https://repo.sourcify.dev/contracts/full_match/97/${address}/`;

function statusCls(status: string) {
  if (status === 'comingSoon')
    return 'border-gold-bright/40 bg-gold-bright/10 text-gold-bright';
  if (status === 'repository')
    return 'border-platinum/40 bg-platinum/10 text-platinum';
  return 'border-gold/40 bg-gold/10 text-gold';
}

export function DocsPage() {
  const { t, dict } = useLanguage();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [query, setQuery] = useState('');

  // The archive wings, FAQs and contract register live in the dictionary
  // (dict.docs), so all copy switches language. The wings entries have
  // mixed shapes (some with a link, some without), so the cast below
  // normalises them to ArchiveSection at the dictionary boundary.
  const wings = dict.docs.wings as unknown as ArchiveSection[];
  const faqs = dict.docs.faqs;
  const contracts = dict.docs.contracts;

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return wings;
    return wings
      .map((s) => ({
        ...s,
        entries: s.entries.filter((e) =>
          `${e.title} ${e.desc} ${s.name}`.toLowerCase().includes(q),
        ),
      }))
      .filter((s) => s.entries.length > 0);
  }, [q, wings]);

  const totalEntries = wings.reduce((n, s) => n + s.entries.length, 0);

  return (
    <div>
      {/* Museum header — same language as the Mint page */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('docs.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('docs.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">
            {t('docs.hero.number')}
          </p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('docs.hero.titlePrefix')}
          <span className="text-gradient">{t('docs.hero.titleAccent')}</span>
        </h1>
        <p className="mt-6 max-w-2xl font-display text-lg font-extrabold leading-relaxed text-platinum-bright">
          {t('docs.hero.leadIn')}
        </p>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
          {t('docs.hero.body')}
        </p>
        <ul className="mt-4 max-w-2xl list-disc space-y-1 pl-5 text-lg leading-relaxed text-muted">
          {dict.docs.hero.principles.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <p className="mt-6 font-display text-base font-extrabold uppercase tracking-[0.28em] text-platinum-bright sm:text-lg">
          {t('docs.hero.closing')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Archive index — hairline-ruled stat row */}
        <div className="grid grid-cols-2 divide-x divide-line border-y border-line lg:grid-cols-4">
          {[
            {
              label: dict.docs.stats.wings.label,
              value: '6',
              sub: dict.docs.stats.wings.sub,
            },
            {
              label: dict.docs.stats.entries.label,
              value: String(totalEntries),
              sub: dict.docs.stats.entries.sub,
            },
            {
              label: dict.docs.stats.contracts.label,
              value: '5',
              sub: dict.docs.stats.contracts.sub,
            },
            {
              label: dict.docs.stats.questions.label,
              value: String(faqs.length),
              sub: dict.docs.stats.questions.sub,
            },
          ].map((s) => (
            <div key={s.label} className="px-5 py-8 first:pl-0 sm:px-8">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">
                {s.label}
              </p>
              <p className="mt-3 font-display text-4xl font-black text-platinum-bright sm:text-5xl">
                {s.value}
              </p>
              <p className="mt-2 text-sm text-muted">{s.sub}</p>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <NotDeployed title={t('docs.deployedTitle')}>
            <p>{t('docs.notDeployedBody')}</p>
          </NotDeployed>
        </div>

        {/* Search */}
        <div className="mx-auto mt-12 max-w-xl">
          <label htmlFor="archive-search" className="sr-only">
            {t('docs.search.label')}
          </label>
          <input
            id="archive-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('docs.search.placeholder')}
            className="w-full rounded-full border border-line bg-surface px-5 py-3 text-sm text-platinum-bright placeholder:text-muted focus:border-gold focus:outline-none"
          />
        </div>

        <div className="mt-14 flex flex-col gap-12 lg:flex-row lg:gap-16">
          {/* Sidebar — wing index */}
          <aside className="shrink-0 lg:sticky lg:top-6 lg:w-56 lg:self-start">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.28em] text-gold">
              {t('docs.sidebar.index')}
            </p>
            <nav className="mt-4 flex flex-wrap gap-x-6 gap-y-2 lg:flex-col lg:gap-y-0">
              {wings.map((s) => (
                <a
                  key={s.numeral}
                  href={`#wing-${s.numeral.toLowerCase()}`}
                  className="block border-b border-line py-3 text-sm text-muted transition hover:text-platinum-bright"
                >
                  <span className="font-mono text-xs text-gold">
                    {s.numeral}
                  </span>
                  <span className="ml-3 font-display font-extrabold text-platinum">
                    {s.name}
                  </span>
                </a>
              ))}
              <a
                href="#register"
                className="block border-b border-line py-3 text-sm text-muted transition hover:text-platinum-bright"
              >
                <span className="font-mono text-xs text-gold">R</span>
                <span className="ml-3 font-display font-extrabold text-platinum">
                  {t('docs.sidebar.register')}
                </span>
              </a>
              <a
                href="#faq"
                className="block border-b border-line py-3 text-sm text-muted transition hover:text-platinum-bright"
              >
                <span className="font-mono text-xs text-gold">Q</span>
                <span className="ml-3 font-display font-extrabold text-platinum">
                  {t('docs.sidebar.questions')}
                </span>
              </a>
            </nav>
            <p className="mt-6 hidden text-sm leading-relaxed text-muted lg:block">
              {t('docs.sidebar.note')}
            </p>
          </aside>

          {/* Archive wings — hairline ledger rows */}
          <div className="min-w-0 flex-1">
            {filtered.length === 0 ? (
              <p className="mt-10 text-center text-muted">
                {t('docs.empty', { query })}
              </p>
            ) : (
              filtered.map((section) => (
                <section
                  key={section.numeral}
                  id={`wing-${section.numeral.toLowerCase()}`}
                  className="scroll-mt-6 border-t border-line pt-10 first:border-t-0 first:pt-0 [&+section]:mt-14"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-4">
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <p className="font-mono text-sm font-bold tracking-[0.2em] text-gold">
                        {t('docs.wingLabel', { numeral: section.numeral })}
                      </p>
                      <h2 className="text-2xl sm:text-3xl">{section.name}</h2>
                    </div>
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
                      {t(
                        section.entries.length === 1
                          ? 'docs.entryCountOne'
                          : 'docs.entryCountOther',
                        { count: section.entries.length },
                      )}
                    </p>
                  </div>
                  <p className="mt-3 text-muted">{section.tagline}</p>
                  <dl className="mt-2 divide-y divide-line">
                    {section.entries.map((e) => (
                      <div
                        key={e.title}
                        className="flex flex-col gap-3 py-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8"
                      >
                        <div className="min-w-0">
                          <dt className="font-display text-xl font-extrabold text-platinum-bright">
                            {e.title}
                          </dt>
                          <dd className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                            {e.desc}
                          </dd>
                          {e.to ? (
                            e.to.startsWith('#') ? (
                              <a
                                href={e.to}
                                className="mt-3 inline-block text-sm font-semibold text-gold-bright underline decoration-gold-bright/40 underline-offset-4 hover:text-platinum-bright"
                              >
                                {e.linkLabel} →
                              </a>
                            ) : (
                              <Link
                                to={e.to}
                                className="mt-3 inline-block text-sm font-semibold text-gold-bright underline decoration-gold-bright/40 underline-offset-4 hover:text-platinum-bright"
                              >
                                {e.linkLabel} →
                              </Link>
                            )
                          ) : null}
                        </div>
                        <span
                          className={`shrink-0 self-start rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${statusCls(e.status)}`}
                        >
                          {t(`docs.status.${e.status}`)}
                        </span>
                      </div>
                    ))}
                  </dl>
                </section>
              ))
            )}

            {/* Contract register — all five Genesis contracts. Roles and
                figures are quoted from the contract source
                (contracts/src/*.sol). All five are deployed on BSC
                Testnet (chain 97) and verified on Sourcify; every address
                links to BscScan and every verification status links to
                its Sourcify page. */}
            <section
              id="register"
              className="mt-14 scroll-mt-6 border-t border-line pt-10"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-4">
                <h2 className="text-2xl sm:text-3xl">
                  {t('docs.register.title')}
                </h2>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
                  {t('docs.register.meta')}
                </p>
              </div>
              <p className="mt-3 max-w-3xl text-muted">
                {t('docs.register.intro')}
              </p>
              <div className="mt-8 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left">
                  <thead>
                    <tr className="border-b border-line font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-muted">
                      <th scope="col" className="py-3 pr-4">
                        {t('docs.register.tableContract')}
                      </th>
                      <th scope="col" className="py-3 pr-4">
                        {t('docs.register.tableRole')}
                      </th>
                      <th scope="col" className="py-3 text-right">
                        {t('docs.register.tableStatus')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {contracts.map((c) => (
                      <tr key={c.address}>
                        <td className="py-5 pr-4 align-top">
                          <p className="font-display text-base font-extrabold whitespace-nowrap text-platinum-bright">
                            {c.name}
                          </p>
                          <p className="mt-1 font-mono text-xs text-muted">
                            {c.file}
                          </p>
                          <p className="mt-1 font-mono text-xs">
                            <a
                              href={`${BSC_TESTNET_EXPLORER}/address/${c.address}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-gold-bright underline decoration-gold-bright/40 underline-offset-4"
                              title={c.address}
                            >
                              {c.address.slice(0, 6)}…{c.address.slice(-4)}
                            </a>
                            {' · '}
                            <a
                              href={sourcifyUrl(c.address)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-gold-bright underline decoration-gold-bright/40 underline-offset-4"
                            >
                              Sourcify
                            </a>
                          </p>
                        </td>
                        <td className="py-5 pr-4 align-top text-sm leading-relaxed text-platinum">
                          {c.role}
                        </td>
                        <td className="py-5 text-right align-top">
                          <span className="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-gold">
                            {t('docs.register.deployed')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h3 className="mt-12 text-xl">
                {t('docs.register.sourceTitle')}
              </h3>
              <p className="mt-2 max-w-3xl text-sm text-muted">
                {t('docs.register.sourceBody')}
              </p>
              <pre className="mt-4 overflow-x-auto rounded-[4px] border border-line bg-panel p-5 font-mono text-[13px] leading-relaxed text-platinum">
                <code>{CODE_BLOCK}</code>
              </pre>
            </section>

            {/* FAQ */}
            <section
              id="faq"
              className="mt-14 scroll-mt-6 border-t border-line pt-10"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-4">
                <h2 className="text-2xl sm:text-3xl">
                  {t('docs.faq.title')}
                </h2>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
                  {t('docs.faq.count', { count: faqs.length })}
                </p>
              </div>
              <div className="divide-y divide-line">
                {faqs.map((f, i) => (
                  <div key={f.q}>
                    <button
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left"
                      aria-expanded={openFaq === i}
                    >
                      <span className="font-display text-base font-extrabold text-platinum-bright sm:text-lg">
                        {f.q}
                      </span>
                      <span className="shrink-0 font-mono text-lg text-gold">
                        {openFaq === i ? '−' : '+'}
                      </span>
                    </button>
                    {openFaq === i ? (
                      <p className="max-w-3xl pb-6 text-sm leading-relaxed text-muted sm:text-base">
                        {f.a}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
