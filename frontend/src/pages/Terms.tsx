import { useLanguage } from '../i18n';

/**
 * Terms & Conditions page (/terms). Content lives in the i18n dictionary
 * (terms.ts, EN + ZH). Clauses are grounded in the live project: testnet
 * only, published prices and limits, no promises of returns or value.
 * This is project terms, not legal advice; a lawyer should review it
 * before mainnet.
 */
export function TermsPage() {
  const { t, dict } = useLanguage();

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('terms.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('terms.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 21</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('terms.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('terms.hero.titleAfter')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('terms.hero.intro')}
        </p>
        <p className="mt-4 font-mono text-xs tracking-[0.2em] text-muted">
          {t('terms.hero.updated')}
        </p>
      </div>

      <div className="mx-auto max-w-4xl px-5 pb-24">
        {dict.terms.sections.map((section) => (
          <section key={section.title} className="border-t border-line py-8 first:border-t-0 first:pt-0">
            <h2 className="text-2xl sm:text-3xl">{section.title}</h2>
            {section.paragraphs.map((p, i) => (
              <p key={i} className="mt-4 text-base leading-relaxed text-muted">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
