import { useLanguage } from '../i18n';
import { GenesisMintSection } from '../components/GenesisMintSection';

// The Mint page is Genesis only. The original 7,777-NFT collection was
// removed from this page by the owner on 26 Nov 2026: its contracts are
// still deployed and live on BSC Testnet, but this page no longer mints
// them. Everything below is the new 50,000-NFT Genesis collection:
// 333 free Genesis Passes and 49,667 Standard NFTs at 0.002 BNB.

export function MintPage() {
  const { t, dict } = useLanguage();

  return (
    <div>
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <p className="eyebrow">{t('mint.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 03</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('mint.hero.titleA')}{' '}
          <span className="text-gradient">{t('mint.hero.titleB')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('mint.hero.intro')}
        </p>
        <ul className="mt-4 max-w-2xl list-disc space-y-1 pl-5 text-lg leading-relaxed text-muted">
          {dict.mint.hero.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        <p className="mt-6 font-display text-base font-extrabold uppercase tracking-[0.28em] text-platinum-bright sm:text-lg">
          {t('mint.hero.closing')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        <GenesisMintSection />
      </div>
    </div>
  );
}
