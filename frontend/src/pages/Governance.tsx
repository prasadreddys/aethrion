import { useLanguage } from '../i18n';

/**
 * Governance dashboard (/governance). Ownership is the deployer
 * placeholder key on every live contract, including the PublicSale
 * contract (deployed in the v5 2.0 deployment, 28 Nov 2026). The
 * multisig, the timelock and roles do not exist yet and are never
 * invented.
 */
export function GovernancePage() {
  const { t, dict } = useLanguage();

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('governance.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('governance.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 18</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('governance.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('governance.hero.titleAfter')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('governance.hero.intro')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Ownership */}
        <div>
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('governance.ownership.title')}</h2>
          </div>
          <div className="mt-8 overflow-x-auto rounded-[4px] border border-line">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-panel text-muted">
                  <th className="px-5 py-3 font-semibold">{dict.governance.ownership.headers.contract}</th>
                  <th className="px-5 py-3 font-semibold">{dict.governance.ownership.headers.owner}</th>
                </tr>
              </thead>
              <tbody>
                {dict.governance.ownership.rows.map((row) => (
                  <tr key={row.contract} className="border-b border-line last:border-0">
                    <td className="px-5 py-3 font-mono font-semibold">{row.contract}</td>
                    <td className="px-5 py-3 text-muted">{row.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-muted">{t('governance.ownership.note')}</p>
        </div>

        {/* Multisig / timelock / pause */}
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl">{t('governance.multisig.title')}</h2>
            <p className="mt-3 leading-relaxed text-muted">{t('governance.multisig.body')}</p>
            <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-gold">
              {t('governance.multisig.status')}
            </p>
          </div>
          <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl">{t('governance.timelock.title')}</h2>
            <p className="mt-3 leading-relaxed text-muted">{t('governance.timelock.body')}</p>
            <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-gold">
              {t('governance.timelock.status')}
            </p>
          </div>
          <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl">{t('governance.pause.title')}</h2>
            <p className="mt-3 leading-relaxed text-muted">{t('governance.pause.body')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
