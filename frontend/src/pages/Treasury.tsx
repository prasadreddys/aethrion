import type { Address } from 'viem';
import { useLanguage } from '../i18n';
import { BSC_TESTNET_EXPLORER } from '../config/wagmi';
import {
  formatTokenAmount,
  useGenesisVestingLive,
  useTokenBalanceOf,
} from '../hooks/useLiveChain';

/**
 * Treasury dashboard (/treasury). Live balances: the VestingTreasury
 * contract's funded balance and the deployer placeholder pool's token
 * balance (the deployer address is published in the Transparency
 * page's deployment record). The multisig does not exist yet and is
 * never invented.
 */
const DEPLOYER_ADDRESS =
  '0x91E02A06659BC8512180A741D55e471cC0b66CdD' as Address;

function shortAddress(value: string): string {
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

export function TreasuryPage() {
  const { t, dict } = useLanguage();
  const vesting = useGenesisVestingLive();
  const placeholder = useTokenBalanceOf(DEPLOYER_ADDRESS);

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('treasury.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('treasury.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 16</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('treasury.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('treasury.hero.titleAfter')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('treasury.hero.intro')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Live balances */}
        <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('treasury.balances.title')}</h2>
          <dl className="mt-6 space-y-5 text-sm">
            <div>
              <div className="flex flex-wrap justify-between gap-4">
                <dt className="text-muted">{t('treasury.balances.vestingLabel')}</dt>
                <dd className="font-mono">{formatTokenAmount(vesting.vestingBalance.data)} $AETHR</dd>
              </div>
              <p className="mt-1 text-xs text-muted">{t('treasury.balances.vestingSub')}</p>
            </div>
            <div>
              <div className="flex flex-wrap justify-between gap-4">
                <dt className="text-muted">{t('treasury.balances.placeholderLabel')}</dt>
                <dd className="font-mono">{formatTokenAmount(placeholder.balance.data)} $AETHR</dd>
              </div>
              <p className="mt-1 text-xs text-muted">
                {t('treasury.balances.placeholderSub')}{' '}
                <a
                  href={`${BSC_TESTNET_EXPLORER}/address/${DEPLOYER_ADDRESS}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-gold-bright hover:underline"
                >
                  {shortAddress(DEPLOYER_ADDRESS)}
                </a>
              </p>
            </div>
          </dl>
          <p className="mt-6 border-t border-line pt-4 text-sm font-semibold text-gold">
            {t('treasury.balances.multisigPending')}
          </p>
          <p className="mt-4 text-xs text-muted">{t('treasury.balances.note')}</p>
        </div>

        {/* Vaults */}
        <div className="mt-14">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('treasury.vaults.title')}</h2>
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {dict.treasury.vaults.items.map((v) => (
              <div key={v.name} className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
                <h3 className="font-display text-lg font-extrabold text-platinum-bright">{v.name}</h3>
                <p className="mt-3 leading-relaxed text-muted">{v.desc}</p>
                <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-gold">
                  {v.status}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Administrative events */}
        <div className="mt-14 rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('treasury.events.title')}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted">{t('treasury.events.body')}</p>
        </div>
      </div>
    </div>
  );
}
