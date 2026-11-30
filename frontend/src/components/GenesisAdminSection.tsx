import { useEffect, useRef } from 'react';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { useLanguage } from '../i18n';
import { CONTRACT_ABIS, CONTRACT_ADDRESSES, GENESIS_CONTRACTS_DEPLOYED } from '../config/contracts';
import { useResetTxOnAccountChange } from '../hooks/useResetTxOnAccountChange';
import {
  formatBnb,
  formatTokenAmount,
  useGenesisMintLive,
  useGenesisPresaleLive,
  useGenesisVestingLive,
  useReferralLive,
} from '../hooks/useLiveChain';
import { TxStatus } from './TxStatus';
import { genesisValue } from './GenesisSections';

function PauseControl({
  address,
  abi,
  paused,
  pauseLabel,
  unpauseLabel,
}: {
  address: `0x${string}` | undefined;
  abi: unknown;
  paused: boolean | undefined;
  pauseLabel: string;
  unpauseLabel: string;
}) {
  const { address: connectedAddress } = useAccount();
  const tx = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash: tx.data });
  const busy = tx.isPending || receipt.isLoading;
  const disabled = address === undefined || paused === undefined || busy;
  // W4-05: the admin tx had no double-submit guard (paid mint and
  // claims do). Same synchronous ref pattern.
  const txInFlight = useRef(false);
  useEffect(() => {
    if (receipt.isSuccess || receipt.isError || tx.isError) {
      txInFlight.current = false;
    }
  }, [receipt.isSuccess, receipt.isError, tx.isError]);
  // W4-03: discard in-flight tx state if the wallet disconnects or
  // switches accounts mid-transaction (see useResetTxOnAccountChange).
  useResetTxOnAccountChange(connectedAddress, () => {
    tx.reset();
    txInFlight.current = false;
  });
  return (
    <div className="rounded-[14px] border border-line bg-panel p-5">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (txInFlight.current) return;
          if (address) {
            txInFlight.current = true;
            tx.writeContract({
              address,
              abi: abi as never,
              functionName: paused === true ? 'unpause' : 'pause',
            });
          }
        }}
        className={`w-full rounded-full px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider transition ${
          disabled
            ? 'cursor-not-allowed bg-line text-muted'
            : 'bg-gradient-to-r from-gold to-gold-deep text-white hover:opacity-90'
        }`}
      >
        {paused === true ? unpauseLabel : pauseLabel}
      </button>
      <TxStatus
        hash={tx.data}
        isPending={tx.isPending}
        isConfirming={receipt.isLoading}
        isConfirmed={receipt.isSuccess}
        error={tx.error}
        isReverted={receipt.isError}
        receiptError={receipt.error}
      />
    </div>
  );
}

/**
 * Genesis monitoring on the Admin page: read-only live rows for the
 * three Genesis contracts plus pause controls for the NFT and the
 * presale. Controls render only when the contracts are deployed and
 * the connected wallet is the OWNER wallet (ADM-1, 30 Nov 2026:
 * ownership transferred to the admin wallet, so the admin wallet
 * is the owner and its pause transactions succeed).
 * The ReferralManager has no pause function by design, so no control
 * exists for it. No multisig is planned (decision D3).
 */
export function GenesisAdminSection({ isOwnerWallet }: { isOwnerWallet: boolean }) {
  const { t } = useLanguage();
  const mintLive = useGenesisMintLive();
  const presaleLive = useGenesisPresaleLive();
  const referralLive = useReferralLive();
  const vesting = useGenesisVestingLive();

  const boolText = (value: boolean | undefined): string =>
    value === undefined ? '—' : value ? t('admin.session.yes') : t('admin.session.no');

  const rows: { label: string; value: string }[] = [
    { label: t('admin.genesis.rows.claimsOpen'), value: boolText(presaleLive.claimsEnabled.data) },
    { label: t('admin.genesis.rows.launched'), value: boolText(presaleLive.launched.data) },
    { label: t('admin.genesis.rows.nftPaused'), value: boolText(mintLive.mintPaused.data) },
    { label: t('admin.genesis.rows.presalePaused'), value: boolText(presaleLive.presalePaused.data) },
    { label: t('admin.genesis.rows.totalClaims'), value: genesisValue(presaleLive.totalClaims.data) },
    {
      label: t('admin.genesis.rows.totalAllocated'),
      value: `${formatTokenAmount(presaleLive.totalAllocated.data)} $AETHR`,
    },
    {
      label: t('admin.genesis.rows.totalReleased'),
      value: `${formatTokenAmount(presaleLive.totalReleased.data)} $AETHR`,
    },
    {
      label: t('admin.genesis.rows.totalRaised'),
      value: `${formatBnb(presaleLive.totalRaised.data)} BNB`,
    },
    { label: t('admin.genesis.rows.totalReferrals'), value: genesisValue(referralLive.totalReferrals.data) },
    {
      label: t('admin.genesis.rows.commissionsPaid'),
      value: `${formatBnb(referralLive.totalCommissionsPaid.data)} BNB`,
    },
    {
      label: t('admin.genesis.rows.schedules'),
      value: genesisValue(vesting.scheduleCount.data),
    },
  ];

  const nftAddress = CONTRACT_ADDRESSES.AethrionGenesisNFT as `0x${string}` | undefined;
  const presaleAddress = CONTRACT_ADDRESSES.GenesisPresale as `0x${string}` | undefined;

  return (
    <div>
      <h2 className="mt-12 text-3xl">{t('admin.genesis.title')}</h2>
      <p className="mt-3 max-w-3xl text-sm text-muted">{t('admin.genesis.intro')}</p>
      {!GENESIS_CONTRACTS_DEPLOYED ? (
        <p className="mt-6 rounded-[14px] border border-line bg-panel px-5 py-4 text-sm text-muted">
          {t('admin.genesis.notDeployed')}
        </p>
      ) : null}

      <div className="mt-6 rounded-[14px] border border-line bg-panel p-6">
        <dl className="space-y-2 text-sm">
          {rows.map((row, i) => (
            <div
              key={row.label}
              className={`flex justify-between gap-4 pb-2 ${i < rows.length - 1 ? 'border-b border-line' : ''}`}
            >
              <dt className="text-muted">{row.label}</dt>
              <dd className="font-mono text-platinum-bright">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <h2 className="mt-12 text-3xl">{t('admin.genesis.controls.title')}</h2>
      <p className="mt-3 max-w-3xl text-sm text-muted">{t('admin.genesis.controls.intro')}</p>
      {GENESIS_CONTRACTS_DEPLOYED && isOwnerWallet ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <PauseControl
            address={nftAddress}
            abi={CONTRACT_ABIS.AethrionGenesisNFT}
            paused={mintLive.mintPaused.data}
            pauseLabel={t('admin.genesis.controls.pauseNft')}
            unpauseLabel={t('admin.genesis.controls.unpauseNft')}
          />
          <PauseControl
            address={presaleAddress}
            abi={CONTRACT_ABIS.GenesisPresale}
            paused={presaleLive.presalePaused.data}
            pauseLabel={t('admin.genesis.controls.pausePresale')}
            unpauseLabel={t('admin.genesis.controls.unpausePresale')}
          />
        </div>
      ) : (
        <p className="mt-6 rounded-[14px] border border-line bg-panel px-5 py-4 text-sm text-muted">
          {!GENESIS_CONTRACTS_DEPLOYED
            ? t('admin.genesis.controls.notDeployedNote')
            : t('admin.genesis.controls.hidden')}
        </p>
      )}
      <p className="mt-4 max-w-3xl text-sm text-muted">
        {t('admin.genesis.controls.multisigNote')}
      </p>
    </div>
  );
}
