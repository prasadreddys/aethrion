import { useLanguage } from '../i18n';
import {
  formatTokenAmount,
  useGenesisVestingLive,
} from '../hooks/useLiveChain';
import { genesisValue } from '../components/GenesisSections';

/**
 * Vesting dashboard (/vesting). The seven schedule definitions are
 * the 2.0 spec (repo/docs/AETHRION-2.0-Vesting-Schedules.md). All
 * 7 schedules were created on-chain on 30 Nov 2026 (decision D4)
 * with the beneficiaries named in contracts/deployments/testnet-97.json.
 * Live state comes from the VestingTreasury contract.
 */
export function VestingPage() {
  const { t, dict } = useLanguage();
  const live = useGenesisVestingLive();

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('vesting.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('vesting.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 14</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('vesting.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('vesting.hero.titleAfter')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('vesting.hero.intro')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Live vesting state */}
        <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('vesting.live.title')}</h2>
          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex flex-wrap justify-between gap-4">
              <dt className="text-muted">{t('vesting.live.schedulesLabel')}</dt>
              <dd className="font-mono">{genesisValue(live.scheduleCount.data)}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-4">
              <dt className="text-muted">{t('vesting.live.unreleasedLabel')}</dt>
              <dd className="font-mono">{formatTokenAmount(live.totalUnreleased.data)}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-4">
              <dt className="text-muted">{t('vesting.live.fundedLabel')}</dt>
              <dd className="font-mono">{formatTokenAmount(live.vestingBalance.data)}</dd>
            </div>
          </dl>
          {live.scheduleCount.data === 0n ? (
            <p className="mt-4 text-sm text-muted">{t('vesting.live.noneLabel')}</p>
          ) : null}
          <p className="mt-4 text-xs text-muted">{t('vesting.live.note')}</p>
        </div>

        {/* The seven schedules */}
        <div className="mt-14">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('vesting.schedules.title')}</h2>
          </div>
          <div className="mt-8 overflow-x-auto rounded-[4px] border border-line">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-panel text-muted">
                  <th className="px-5 py-3 font-semibold">{dict.vesting.schedules.headers.bucket}</th>
                  <th className="px-5 py-3 font-semibold">{dict.vesting.schedules.headers.amount}</th>
                  <th className="px-5 py-3 font-semibold">{dict.vesting.schedules.headers.cliff}</th>
                  <th className="px-5 py-3 font-semibold">{dict.vesting.schedules.headers.duration}</th>
                  <th className="px-5 py-3 font-semibold">{dict.vesting.schedules.headers.mechanism}</th>
                  <th className="px-5 py-3 font-semibold">{dict.vesting.schedules.headers.beneficiary}</th>
                  <th className="px-5 py-3 font-semibold">{dict.vesting.schedules.headers.status}</th>
                </tr>
              </thead>
              <tbody>
                {dict.vesting.schedules.rows.map((row) => (
                  <tr key={row.bucket} className="border-b border-line last:border-0">
                    <td className="px-5 py-3 font-semibold">{row.bucket}</td>
                    <td className="px-5 py-3 font-mono">{row.amount}</td>
                    <td className="px-5 py-3">{row.cliff}</td>
                    <td className="px-5 py-3">{row.duration}</td>
                    <td className="px-5 py-3 text-muted">{row.mechanism}</td>
                    <td className="px-5 py-3 text-muted">{row.beneficiary}</td>
                    <td className="px-5 py-3 text-muted">{row.status}</td>
                  </tr>
                ))}
                <tr className="bg-panel font-semibold">
                  <td className="px-5 py-3">{t('vesting.schedules.totalLabel')}</td>
                  <td className="px-5 py-3 font-mono">{t('vesting.schedules.totalValue')}</td>
                  <td className="px-5 py-3" colSpan={5} />
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-muted">{t('vesting.schedules.note')}</p>
        </div>

        {/* How the engine works */}
        <div className="mt-14 rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('vesting.engine.title')}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted">{t('vesting.engine.body')}</p>
        </div>
      </div>
    </div>
  );
}
