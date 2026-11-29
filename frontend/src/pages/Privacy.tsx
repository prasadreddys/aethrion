import { useLanguage } from '../i18n';

/**
 * Privacy Policy page (/privacy). Content lives in the i18n dictionary
 * (privacy.ts, EN + ZH). Nothing here is invented: no accounts, no
 * analytics, no trackers. Wallet addresses and on-chain activity are
 * public by the nature of the blockchain.
 */
export function PrivacyPage() {
  const { t, dict } = useLanguage();

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('privacy.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('privacy.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 20</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('privacy.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('privacy.hero.titleAfter')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('privacy.hero.intro')}
        </p>
        <p className="mt-4 font-mono text-xs tracking-[0.2em] text-muted">
          {t('privacy.hero.updated')}
        </p>
      </div>

      <div className="mx-auto max-w-4xl px-5 pb-24">
        {dict.privacy.sections.map((section) => (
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
