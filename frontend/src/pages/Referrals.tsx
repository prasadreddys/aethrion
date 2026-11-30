import { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useAccount, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi';
import { bscTestnet } from 'wagmi/chains';
import { useLanguage } from '../i18n';
import { CONTRACT_ABIS, CONTRACT_ADDRESSES, GENESIS_CONTRACTS_DEPLOYED, PUBLIC_SALE_DEPLOYED } from '../config/contracts';
import { BSC_TESTNET_EXPLORER } from '../config/wagmi';
import {
  formatBnb,
  useChainGate,
  useContractLogs,
  useReferralLive,
} from '../hooks/useLiveChain';
import { LiveReadError } from '../components/LiveReadError';
import { TxStatus } from '../components/TxStatus';
import { useResetTxOnAccountChange } from '../hooks/useResetTxOnAccountChange';
import {
  GenesisNotDeployedCard,
  GenesisStatRow,
  genesisValue,
} from '../components/GenesisSections';

function shortAddress(value: string): string {
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

/**
 * Referrals page (/referrals). Personal referral link, referral
 * count, lifetime earnings, withdrawable commission with a Withdraw
 * button, referral history from ReferralRecorded events, and the
 * rules. Every value is a live chain read; while the ReferralManager
 * is not deployed the page shows "—" and the not-deployed card.
 * The link itself is computable locally (origin + ?ref=<address>)
 * and is shown with the note that it only works once deployed.
 */
export function ReferralsPage() {
  const { t, dict } = useLanguage();
  const { address, isConnected } = useAccount();
  const { isCorrectChain } = useChainGate();
  // W4-02: the switch error is surfaced under the switch button
  // (previously a rejected switch failed silently).
  const { switchChain, isPending: isSwitching, error: switchError } = useSwitchChain();
  const [copied, setCopied] = useState(false);

  const live = useReferralLive();
  const liveError =
    live.withdrawable.isError ||
    live.totalEarned.isError ||
    live.referralCount.isError ||
    live.referrerOf.isError ||
    live.totalReferrals.isError ||
    live.totalCommissionsPaid.isError;

  const withdrawable = live.withdrawable.data;
  const manager = CONTRACT_ADDRESSES.ReferralManager as `0x${string}` | undefined;
  const presale = CONTRACT_ADDRESSES.GenesisPresale as `0x${string}` | undefined;
  const publicSale = CONTRACT_ADDRESSES.PublicSale as `0x${string}` | undefined;
  const wrongNetwork = isConnected && !isCorrectChain;

  const referralLink =
    address !== undefined ? `${window.location.origin}/presale?ref=${address}` : undefined;

  const copyLink = async () => {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable; the link stays visible and selectable.
    }
  };

  // Withdraw write.
  const withdrawTx = useWriteContract();
  const withdrawReceipt = useWaitForTransactionReceipt({ hash: withdrawTx.data });
  const withdrawBusy = withdrawTx.isPending || withdrawReceipt.isLoading;
  // W4-05: the withdraw had no double-submit guard (paid mint and
  // claims do). Same synchronous ref pattern.
  const withdrawInFlight = useRef(false);
  useEffect(() => {
    if (withdrawReceipt.isSuccess || withdrawReceipt.isError || withdrawTx.isError) {
      withdrawInFlight.current = false;
    }
  }, [withdrawReceipt.isSuccess, withdrawReceipt.isError, withdrawTx.isError]);
  // W4-03: discard in-flight tx state if the wallet disconnects or
  // switches accounts mid-transaction (see useResetTxOnAccountChange).
  useResetTxOnAccountChange(address, () => {
    withdrawTx.reset();
    withdrawInFlight.current = false;
  });
  const withdrawReason = !GENESIS_CONTRACTS_DEPLOYED
    ? t('referrals.notDeployed.title')
    : !isConnected
      ? t('referrals.reasons.connect')
      : !isCorrectChain
        ? t('referrals.reasons.wrongNetwork')
        : withdrawBusy
          ? t('referrals.reasons.pending')
          : withdrawable === undefined
            ? t('referrals.history.loading')
            : withdrawable === 0n
              ? t('referrals.reasons.nothingToWithdraw')
              : null;

  // After a confirmed withdrawal, re-read the live counters.
  const withdrawConfirmed = withdrawReceipt.isSuccess;
  useEffect(() => {
    if (withdrawConfirmed) {
      live.refetchAll();
    }
    // Only the confirmation flag drives this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [withdrawConfirmed]);

  // Referral history from ReferralRecorded events for this wallet.
  const historyLogs = useContractLogs({
    address: manager,
    abi: CONTRACT_ABIS.ReferralManager,
    eventName: 'ReferralRecorded',
    args: address ? { referrer: address } : undefined,
    enabled: GENESIS_CONTRACTS_DEPLOYED && !!address,
  });
  const history = useMemo(() => {
    const rows = [...(historyLogs.logs ?? [])];
    rows.sort((a, b) => Number(b.blockNumber - a.blockNumber) || b.logIndex - a.logIndex);
    return rows;
  }, [historyLogs.logs]);

  const switchAction =
    wrongNetwork ? (
      <div>
        <button
          type="button"
          onClick={() => switchChain({ chainId: bscTestnet.id })}
          disabled={isSwitching}
          className="mt-2 rounded-full border border-gold/60 bg-gold/10 px-4 py-1.5 text-xs font-bold text-platinum-bright transition disabled:opacity-50"
        >
          {isSwitching ? t('common.wallet.switching') : t('common.wallet.switchToTestnet')}
        </button>
        {switchError ? (
          <p className="mt-2 text-xs text-red-400">{t('common.wallet.switchFailed')}</p>
        ) : null}
      </div>
    ) : null;

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('referrals.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('referrals.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 12</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('referrals.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('referrals.hero.titleAccent')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('referrals.hero.intro')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {!GENESIS_CONTRACTS_DEPLOYED ? (
          <GenesisNotDeployedCard
            title={t('referrals.notDeployed.title')}
            body={t('referrals.notDeployed.body')}
          />
        ) : null}

        {/* Your referral link */}
        <div className="mt-10 rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('referrals.link.title')}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted">{t('referrals.link.body')}</p>
          {referralLink ? (
            <>
              <p className="mt-6 break-all rounded-[4px] border border-line bg-surface px-4 py-3 font-mono text-sm text-platinum-bright">
                {referralLink}
              </p>
              <button
                type="button"
                onClick={copyLink}
                className="mt-4 rounded-full border border-gold/60 bg-gold/10 px-5 py-2 text-sm font-bold text-platinum-bright transition hover:bg-gold/20"
              >
                {copied ? t('referrals.link.copied') : t('referrals.link.copy')}
              </button>
              {/* QR code is generated locally by qrcode.react; no
                  external image API is involved. */}
              <div className="mt-6 flex items-start gap-5">
                <div
                  className="shrink-0 rounded-[4px] border border-line bg-surface p-3"
                  role="img"
                  aria-label={t('referrals.qr.alt')}
                >
                  <QRCodeSVG value={referralLink} size={128} bgColor="#101218" fgColor="#e8ecf1" level="M" />
                </div>
                <div>
                  <p className="font-display text-base font-extrabold text-platinum-bright">
                    {t('referrals.qr.title')}
                  </p>
                  <p className="mt-1 text-sm text-muted">{t('referrals.qr.body')}</p>
                </div>
              </div>
            </>
          ) : (
            <p className="mt-6 text-base text-muted">{t('referrals.link.connectFirst')}</p>
          )}
          <p className="mt-4 text-xs text-muted">{t('referrals.link.note')}</p>
        </div>

        {/* Stats */}
        <GenesisStatRow
          items={[
            {
              label: t('referrals.stats.countLabel'),
              value: genesisValue(live.referralCount.data),
              sub: t('referrals.stats.countSub'),
            },
            {
              label: t('referrals.stats.earnedLabel'),
              value: formatBnb(live.totalEarned.data),
              sub: t('referrals.stats.earnedSub'),
            },
            {
              label: t('referrals.stats.withdrawableLabel'),
              value: formatBnb(withdrawable),
              sub: t('referrals.stats.withdrawableSub'),
            },
            {
              label: t('referrals.stats.paidLabel'),
              value: formatBnb(live.totalCommissionsPaid.data),
              sub: t('referrals.stats.paidSub'),
            },
          ]}
        />
        {liveError ? <LiveReadError onRetry={live.refetchAll} /> : null}

        {/* Referrals by sale — presale live, public sale "—" until deployed */}
        <div className="mt-14">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('referrals.perSale.title')}</h2>
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
              <h3 className="font-display text-lg font-extrabold text-platinum-bright">
                {t('referrals.perSale.presaleTitle')}
              </h3>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">{t('referrals.perSale.countLabel')}</dt>
                  <dd className="font-mono">{genesisValue(live.presaleReferralCount.data)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">{t('referrals.perSale.earnedLabel')}</dt>
                  <dd className="font-mono">{formatBnb(live.presaleEarned.data)} BNB</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">{t('referrals.perSale.withdrawableLabel')}</dt>
                  <dd className="font-mono">{formatBnb(live.presaleWithdrawable.data)} BNB</dd>
                </div>
              </dl>
            </div>
            <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
              <h3 className="font-display text-lg font-extrabold text-platinum-bright">
                {t('referrals.perSale.publicSaleTitle')}
              </h3>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">{t('referrals.perSale.countLabel')}</dt>
                  <dd className="font-mono">{genesisValue(live.publicSaleReferralCount.data)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">{t('referrals.perSale.earnedLabel')}</dt>
                  <dd className="font-mono">{formatBnb(live.publicSaleEarned.data)} BNB</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">{t('referrals.perSale.withdrawableLabel')}</dt>
                  <dd className="font-mono">{formatBnb(live.publicSaleWithdrawable.data)} BNB</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Withdraw + rules */}
        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl">{t('referrals.withdraw.title')}</h2>
            <p className="mt-3 leading-relaxed text-muted">{t('referrals.withdraw.body')}</p>
            <button
              type="button"
              disabled={withdrawReason !== null}
              onClick={() => {
                if (withdrawInFlight.current) return;
                if (manager) {
                  withdrawInFlight.current = true;
                  withdrawTx.writeContract({
                    address: manager,
                    abi: CONTRACT_ABIS.ReferralManager,
                    functionName: 'withdraw',
                  });
                }
              }}
              className={`mt-6 w-full rounded-full px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider transition ${
                withdrawReason !== null
                  ? 'cursor-not-allowed bg-line text-muted'
                  : 'bg-gradient-to-r from-gold to-gold-deep text-white hover:opacity-90'
              }`}
            >
              {withdrawable === undefined || withdrawable === 0n
                ? t('referrals.withdraw.buttonEmpty')
                : t('referrals.withdraw.button', { amount: formatBnb(withdrawable) })}
            </button>
            <TxStatus
              hash={withdrawTx.data}
              isPending={withdrawTx.isPending}
              isConfirming={withdrawReceipt.isLoading}
              isConfirmed={withdrawReceipt.isSuccess}
              error={withdrawTx.error}
              isReverted={withdrawReceipt.isError}
              receiptError={withdrawReceipt.error}
            />
            {withdrawReason ? (
              <p className="mt-3 text-xs text-muted">{withdrawReason}</p>
            ) : null}
            <p className="mt-4 text-xs text-muted">{t('referrals.withdraw.note')}</p>
            {wrongNetwork ? switchAction : null}
          </div>

          <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl">{t('referrals.rules.title')}</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-muted">
              {dict.referrals.rules.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Referral history */}
        <div className="mt-14">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('referrals.history.title')}</h2>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
              {t('referrals.history.subtitle')}
            </p>
          </div>
          {!isConnected || !GENESIS_CONTRACTS_DEPLOYED ? (
            <p className="mt-6 text-base leading-relaxed text-muted">
              {t('referrals.history.empty')}
            </p>
          ) : historyLogs.isLoading ? (
            <p className="mt-6 text-base leading-relaxed text-muted">
              {t('referrals.history.loading')}
            </p>
          ) : historyLogs.isError ? (
            <LiveReadError onRetry={historyLogs.refetch} />
          ) : history.length === 0 ? (
            <p className="mt-6 text-base leading-relaxed text-muted">
              {t('referrals.history.empty')}
            </p>
          ) : (
            <div className="mt-4">
              {history.map((log) => {
                const buyer = (log.args.buyer as string) ?? '';
                const commission = log.args.commission as bigint | undefined;
                // The ReferralRecorded event carries the sale contract
                // address, so each row is labelled presale or public
                // sale. An unknown sale address is shown shortened
                // rather than guessed.
                const sale = (log.args.sale as string) ?? '';
                const saleName =
                  presale !== undefined && sale.toLowerCase() === presale.toLowerCase()
                    ? t('referrals.history.presaleName')
                    : PUBLIC_SALE_DEPLOYED &&
                        publicSale !== undefined &&
                        sale.toLowerCase() === publicSale.toLowerCase()
                      ? t('referrals.history.publicSaleName')
                      : shortAddress(sale);
                return (
                  <div
                    key={`${log.transactionHash}-${log.logIndex}`}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line/60 py-3 text-sm last:border-0"
                  >
                    <span className="text-platinum">
                      {t('referrals.history.buyer')}{' '}
                      <span className="font-mono text-xs">{shortAddress(buyer)}</span>
                      <span className="text-muted">
                        {' · '}
                        {t('referrals.history.commission')} {formatBnb(commission)} BNB
                      </span>
                      <span className="text-muted">
                        {' · '}
                        {t('referrals.history.saleLabel')} {saleName}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-muted">
                      {t('referrals.history.block')} {log.blockNumber.toString()} ·{' '}
                      <a
                        href={`${BSC_TESTNET_EXPLORER}/tx/${log.transactionHash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-gold-bright hover:underline"
                      >
                        {shortAddress(log.transactionHash)}
                      </a>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Contracts */}
        <div className="mt-14">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('referrals.contracts.title')}</h2>
          </div>
          <div className="mt-4">
            {[
              { label: t('referrals.contracts.managerLabel'), address: manager, deployed: GENESIS_CONTRACTS_DEPLOYED },
              { label: t('referrals.contracts.presaleLabel'), address: presale, deployed: GENESIS_CONTRACTS_DEPLOYED },
              { label: t('referrals.contracts.publicSaleLabel'), address: publicSale, deployed: PUBLIC_SALE_DEPLOYED },
            ].map((c) => (
              <div
                key={c.label}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line/60 py-3 text-sm last:border-0"
              >
                <span className="text-platinum">{c.label}</span>
                {c.address && c.deployed ? (
                  <a
                    href={`${BSC_TESTNET_EXPLORER}/address/${c.address}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-xs text-gold-bright hover:underline"
                  >
                    {shortAddress(c.address)} · {t('referrals.contracts.viewOnBscScan')}
                  </a>
                ) : (
                  <span className="font-mono text-xs text-muted">
                    {t('referrals.contracts.notDeployed')}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
