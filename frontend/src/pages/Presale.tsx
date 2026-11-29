import { useLanguage } from '../i18n';
import { GenesisClaimSection } from '../components/GenesisClaimSection';

// The Presale page is the Genesis presale only. The retired v2 presale
// (30,000 $AETHR per 0.002 BNB, open purchase units) was removed from
// this page on 26 Nov 2026: its contract is still deployed on BSC
// Testnet, but this page no longer sells from it. The only sale here is
// the claim-based Genesis presale: one unused Genesis Pass equals one
// claim of 50,000 $AETHR for 0.01 BNB.

export function PresalePage() {
  const { t, dict } = useLanguage();

  return (
    <div>
      {/* Museum header — same language as the Mint and Marketplace pages */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('presale.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('presale.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 04</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('presale.hero.titleBefore')}{' '}
          <span className="text-gradient">$AETHR</span>
          {t('presale.hero.titleAfter')}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('presale.hero.intro')}
        </p>
        <p className="mt-4 max-w-2xl text-lg font-semibold leading-relaxed text-platinum-bright">
          {t('presale.hero.priceLine')}
        </p>
        <ul className="mt-4 max-w-2xl list-disc space-y-1 pl-5 text-lg leading-relaxed text-muted">
          {dict.presale.hero.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('presale.hero.note')}
        </p>
        <p className="mt-6 font-display text-base font-extrabold uppercase tracking-[0.28em] text-platinum-bright sm:text-lg">
          {t('presale.hero.closing')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Genesis Presale — claim-based, Genesis Pass holders only */}
        <GenesisClaimSection />

        <p className="mt-14 border-t border-line pt-6 text-xs leading-relaxed text-muted">
          {t('presale.footer')}
        </p>
      </div>
    </div>
  );
}
