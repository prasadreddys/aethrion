import { useLanguage } from '../i18n';

/**
 * Liquidity dashboard (/liquidity). Allocation figures are the 2.0
 * spec. No pool is deployed in Phase 2: the pool state is an
 * explicit "not deployed" state, never fabricated pool data.
 */
export function LiquidityPage() {
  const { t, dict } = useLanguage();

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('liquidity.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('liquidity.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 17</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('liquidity.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('liquidity.hero.titleAfter')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('liquidity.hero.intro')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Pool state */}
        <div className="rounded-[4px] border border-dashed border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('liquidity.state.title')}</h2>
          <p className="mt-4 font-display text-lg font-extrabold uppercase tracking-[0.2em] text-gold">
            {t('liquidity.state.noPool')}
          </p>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted">{t('liquidity.state.body')}</p>
        </div>

        {/* Allocation */}
        <div className="mt-14">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('liquidity.allocation.title')}</h2>
          </div>
          <dl className="mt-6 space-y-4 text-sm">
            {dict.liquidity.allocation.rows.map((row) => (
              <div key={row.label} className="flex flex-wrap justify-between gap-4 border-b border-line/60 pb-4 last:border-0">
                <dt className="text-muted">{row.label}</dt>
                <dd className="font-mono">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Rules */}
        <div className="mt-14 rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('liquidity.rules.title')}</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-muted">
            {dict.liquidity.rules.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
