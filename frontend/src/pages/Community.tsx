import { useLanguage } from '../i18n';

/**
 * Community Rewards dashboard (/community). The four sub-budgets are
 * the 2.0 spec (repo/docs/AETHRION-2.0-Community-Rewards-Design.md).
 * Design only in Phase 2: no distributor contract exists, and
 * program rules are pending. Holding a Standard NFT gives
 * eligibility, never a guaranteed individual reward.
 */
export function CommunityPage() {
  const { t, dict } = useLanguage();

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('community.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('community.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 15</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('community.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('community.hero.titleAfter')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('community.hero.intro')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Programs */}
        <div>
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('community.programs.title')}</h2>
          </div>
          <div className="mt-8 overflow-x-auto rounded-[4px] border border-line">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-panel text-muted">
                  <th className="px-5 py-3 font-semibold">{dict.community.programs.headers.program}</th>
                  <th className="px-5 py-3 font-semibold">{dict.community.programs.headers.budget}</th>
                  <th className="px-5 py-3 font-semibold">{dict.community.programs.headers.status}</th>
                </tr>
              </thead>
              <tbody>
                {dict.community.programs.rows.map((row) => (
                  <tr key={row.program} className="border-b border-line last:border-0">
                    <td className="px-5 py-3">
                      <span className="font-semibold">{row.program}</span>
                      <span className="mt-1 block max-w-xl text-muted">{row.desc}</span>
                    </td>
                    <td className="px-5 py-3 font-mono">{row.budget}</td>
                    <td className="px-5 py-3 text-muted">{row.status}</td>
                  </tr>
                ))}
                <tr className="bg-panel font-semibold">
                  <td className="px-5 py-3">{t('community.programs.totalLabel')}</td>
                  <td className="px-5 py-3 font-mono">{t('community.programs.totalValue')}</td>
                  <td className="px-5 py-3" />
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Rules */}
        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl">{t('community.rules.title')}</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-muted">
              {dict.community.rules.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl">{t('community.hardRules.title')}</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-muted">
              {dict.community.hardRules.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Open decisions */}
        <div className="mt-14 rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('community.open.title')}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted">{t('community.open.body')}</p>
        </div>
      </div>
    </div>
  );
}
