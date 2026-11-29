import { useLanguage } from '../i18n';
import {
  formatChainDate,
  formatTokenAmount,
  usePublicSaleLive,
} from '../hooks/useLiveChain';
import { GenesisStatRow, genesisValue } from '../components/GenesisSections';
import { PublicSaleClaimSection } from '../components/PublicSaleClaimSection';

/**
 * Public Sale page (/public-sale). The 2.0 PublicSale contract is
 * DEPLOYED (v5 testnet deployment, 28 Nov 2026), so every live value
 * reads on-chain and the claim form below writes to it. The claim
 * section lives in components/PublicSaleClaimSection.tsx and mirrors
 * the Genesis presale claim section.
 */
export function PublicSalePage() {
  const { t, dict, lang } = useLanguage();

  const live = usePublicSaleLive();

  const windowStatus =
    live.priorityWindowOpen.data === undefined
      ? '—'
      : live.priorityWindowOpen.data
        ? t('publicsale.priority.windowOpen')
        : t('publicsale.priority.windowClosed');
  const windowEnds =
    live.priorityEnd.data === undefined || live.priorityEnd.data === 0n
      ? t('publicsale.priority.notSet')
      : formatChainDate(live.priorityEnd.data, lang);

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('publicsale.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('publicsale.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 13</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('publicsale.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('publicsale.hero.titleAfter')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('publicsale.hero.intro')}
        </p>
        <ul className="mt-6 max-w-2xl list-disc space-y-2 pl-5 text-base leading-relaxed text-platinum">
          {dict.publicsale.hero.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        <p className="mt-6 font-display text-base font-extrabold uppercase tracking-[0.28em] text-platinum-bright sm:text-lg">
          {t('publicsale.hero.closing')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Terms — spec figures plus live counters from the chain */}
        <GenesisStatRow
          items={[
            {
              label: t('publicsale.terms.priceLabel'),
              value: t('publicsale.terms.priceValue'),
              sub: t('publicsale.terms.priceSub'),
            },
            {
              label: t('publicsale.terms.tokensLabel'),
              value: t('publicsale.terms.tokensValue'),
              sub: t('publicsale.terms.tokensSub'),
            },
            {
              label: t('publicsale.terms.claimsLabel'),
              value: genesisValue(live.totalClaims.data),
              sub: t('publicsale.terms.claimsSub'),
            },
            {
              label: t('publicsale.terms.allocatedLabel'),
              value: formatTokenAmount(live.totalAllocated.data),
              sub: t('publicsale.terms.allocatedSub'),
            },
            {
              label: t('publicsale.terms.referralLabel'),
              value: t('publicsale.terms.referralValue'),
              sub: t('publicsale.terms.referralSub'),
            },
            {
              label: t('publicsale.terms.projectLabel'),
              value: t('publicsale.terms.projectValue'),
              sub: t('publicsale.terms.projectSub'),
            },
          ]}
        />

        {/* Priority window */}
        <div className="mt-14 rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('publicsale.priority.title')}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted">
            {t('publicsale.priority.body')}
          </p>
          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex flex-wrap justify-between gap-4">
              <dt className="text-muted">{t('publicsale.priority.windowOpen')}</dt>
              <dd className="font-mono">{windowStatus}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-4">
              <dt className="text-muted">{t('publicsale.priority.windowEnds')}</dt>
              <dd className="font-mono">{windowEnds}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm text-muted">
            {t('publicsale.priority.standardRequired')}
          </p>
        </div>

        <PublicSaleClaimSection />
      </div>
    </div>
  );
}
