import { useEffect, useRef, useState } from 'react';
import { useAccount, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi';
import { bscTestnet } from 'wagmi/chains';
import { parseEther } from 'viem';
import { GENESIS_COLLECTION } from '../data/collection';
import { useLanguage } from '../i18n';
import { CONTRACT_ABIS, CONTRACT_ADDRESSES, GENESIS_CONTRACTS_DEPLOYED } from '../config/contracts';
import { useChainGate, useGenesisMintLive } from '../hooks/useLiveChain';
import { useResetTxOnAccountChange } from '../hooks/useResetTxOnAccountChange';
import { LiveReadError } from './LiveReadError';
import { TxStatus } from './TxStatus';
import {
  GenesisBand,
  GenesisDetailRow,
  GenesisNotDeployedCard,
  GenesisSectionHeader,
  GenesisStatRow,
  GenesisStatusPill,
  genesisValue,
} from './GenesisSections';

const QUICK_QTY = [1, 5, 10, 25];

/**
 * Genesis mint section on the Mint page. The Mint page is Genesis only:
 * a hairline stat row, a gold state band, a status line, then free
 * and paid panels. Every value is a live chain read once the Genesis
 * NFT contract is deployed; until then the section shows "—" and the
 * panels stay disabled with the not-deployed reason.
 * The Genesis NFT's freeClaimed is a uint256 counter, not a bool.
 */
export function GenesisMintSection() {
  const { t, dict } = useLanguage();
  const { address, isConnected } = useAccount();
  const { isCorrectChain } = useChainGate();
  // W4-02: the switch error is surfaced under the switch button
  // (previously a rejected switch failed silently).
  const { switchChain, isPending: isSwitching, error: switchError } = useSwitchChain();
  const [qty, setQty] = useState(1);

  const live = useGenesisMintLive();
  // The error banner covers only the reads that feed displayed values.
  // A balanceOf read used to sit in this list: its data was displayed
  // nowhere, and it reverts for the zero address (ERC721InvalidOwner),
  // so while no wallet was connected it failed on every poll and the
  // banner stuck on next to correct values. It is gone now.
  const liveError =
    live.genesisMinted.isError ||
    live.standardMinted.isError ||
    live.totalMinted.isError ||
    live.remainingGenesis.isError ||
    live.remainingStandard.isError ||
    live.mintingEnabled.isError ||
    live.mintClosed.isError ||
    live.mintPaused.isError ||
    live.freeClaimed.isError ||
    live.mintedPerWallet.isError;

  const totalMinted = live.totalMinted.data;
  const mintingEnabled = live.mintingEnabled.data;
  const mintClosed = live.mintClosed.data;
  const mintPaused = live.mintPaused.data;
  const mintLive = mintingEnabled === true && mintPaused !== true && mintClosed !== true;
  const mintStateKnown = mintingEnabled !== undefined;
  const band = !GENESIS_CONTRACTS_DEPLOYED
    ? 'locked'
    : !mintStateKnown
      ? 'checking'
      : mintLive
        ? 'live'
        : 'closed';
  const bandCopy = dict.mint.genesis[band];

  const nft = CONTRACT_ADDRESSES.AethrionGenesisNFT as `0x${string}` | undefined;
  const wrongNetwork = isConnected && !isCorrectChain;

  const freeClaimedCount = live.freeClaimed.data;
  const hasFreeClaim = freeClaimedCount !== undefined && freeClaimedCount > 0n;
  const mintedPerWallet = live.mintedPerWallet.data;
  const remainingGenesis = live.remainingGenesis.data;

  // Free mint write.
  const freeTx = useWriteContract();
  const freeReceipt = useWaitForTransactionReceipt({ hash: freeTx.data });
  const freeBusy = freeTx.isPending || freeReceipt.isLoading;
  // W4-05: the free mint had no double-submit guard (paid mint does).
  // Same synchronous ref pattern: the button's disabled state only
  // updates after a re-render, so a double click inside one render
  // cycle could dispatch twice.
  const freeInFlight = useRef(false);
  useEffect(() => {
    if (freeReceipt.isSuccess || freeReceipt.isError || freeTx.isError) {
      freeInFlight.current = false;
    }
  }, [freeReceipt.isSuccess, freeReceipt.isError, freeTx.isError]);
  const freeReason = !GENESIS_CONTRACTS_DEPLOYED
    ? t('mint.genesis.reasons.notDeployed')
    : !isConnected
      ? t('mint.genesis.reasons.connect')
      : !isCorrectChain
        ? t('mint.genesis.reasons.wrongNetwork')
        : !mintStateKnown
          ? t('mint.genesis.checking.eyebrow')
          : !mintLive
            ? t('mint.genesis.reasons.closed')
            : freeBusy
              ? t('mint.genesis.reasons.pending')
              : hasFreeClaim
                ? t('mint.genesis.reasons.alreadyClaimed')
                : freeClaimedCount === undefined
                  ? t('mint.genesis.status.loading')
                  : remainingGenesis !== undefined && remainingGenesis === 0n
                    ? t('mint.genesis.reasons.noneLeft')
                    : null;

  // Paid mint write. Free and paid mints share one 25-per-wallet cap.
  const paidTx = useWriteContract();
  const paidReceipt = useWaitForTransactionReceipt({ hash: paidTx.data });
  const paidBusy = paidTx.isPending || paidReceipt.isLoading;
  // The button's disabled state only updates after a re-render, so a
  // double click inside one render cycle could dispatch the mint
  // twice and charge twice. The ref closes that gap synchronously and
  // clears once the transaction settles or the write fails.
  const paidInFlight = useRef(false);
  useEffect(() => {
    if (paidReceipt.isSuccess || paidReceipt.isError || paidTx.isError) {
      paidInFlight.current = false;
    }
  }, [paidReceipt.isSuccess, paidReceipt.isError, paidTx.isError]);
  // W4-03: if the wallet disconnects or switches accounts while a
  // mint is in flight, discard the in-flight tx state so the old
  // account's mint is never shown as the new account's.
  useResetTxOnAccountChange(address, () => {
    freeTx.reset();
    paidTx.reset();
    freeInFlight.current = false;
    paidInFlight.current = false;
  });
  const maxQty =
    mintedPerWallet !== undefined
      ? Math.max(1, GENESIS_COLLECTION.maxPerWallet - Number(mintedPerWallet))
      : GENESIS_COLLECTION.maxPerWallet;
  const clampQty = (n: number) => Math.min(maxQty, Math.max(1, n));
  const costBnb = (qty * GENESIS_COLLECTION.standardPriceBnb).toFixed(3);
  const paidReason = !GENESIS_CONTRACTS_DEPLOYED
    ? t('mint.genesis.reasons.notDeployed')
    : !isConnected
      ? t('mint.genesis.reasons.connect')
      : !isCorrectChain
        ? t('mint.genesis.reasons.wrongNetwork')
        : !mintStateKnown
          ? t('mint.genesis.checking.eyebrow')
          : !mintLive
            ? t('mint.genesis.reasons.closed')
            : paidBusy
              ? t('mint.genesis.reasons.pending')
              : mintedPerWallet === undefined
                ? t('mint.genesis.status.loading')
                : mintedPerWallet + BigInt(qty) > BigInt(GENESIS_COLLECTION.maxPerWallet)
                  ? t('mint.genesis.reasons.exceedsLimit')
                  : live.remainingStandard.data !== undefined &&
                      BigInt(qty) > live.remainingStandard.data
                    ? t('mint.genesis.reasons.noneLeft')
                    : null;

  // After a confirmed mint, re-read the live counters.
  const freeConfirmed = freeReceipt.isSuccess;
  const paidConfirmed = paidReceipt.isSuccess;
  useEffect(() => {
    if (freeConfirmed || paidConfirmed) {
      live.refetchAll();
    }
    // Only the confirmation flags drive this; the live object is
    // rebuilt every render and must not be a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freeConfirmed, paidConfirmed]);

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

  const statusLine = !isConnected
    ? t('mint.genesis.status.notConnected')
    : !GENESIS_CONTRACTS_DEPLOYED
      ? t('mint.genesis.reasons.notDeployed')
      : freeClaimedCount === undefined || mintedPerWallet === undefined
        ? t('mint.genesis.status.loading')
        : `${hasFreeClaim ? t('mint.genesis.status.freeClaimed') : t('mint.genesis.status.freeAvailable')} · ${t(
            'mint.genesis.status.mintedUsed',
            { count: Number(mintedPerWallet) },
          )}`;

  return (
    <section className="mt-20" aria-label={t('mint.genesis.title')}>
      <GenesisSectionHeader
        title={t('mint.genesis.title')}
        subtitle={t('mint.genesis.subtitle')}
        intro={t('mint.genesis.intro')}
      />

      <GenesisStatRow
        items={[
          {
            label: t('mint.genesis.supply.totalLabel'),
            value: GENESIS_COLLECTION.totalSupply.toLocaleString(),
            sub: t('mint.genesis.supply.totalSub'),
          },
          {
            label: t('mint.genesis.supply.genesisLabel'),
            value: GENESIS_COLLECTION.genesisSupply.toLocaleString(),
            sub: t('mint.genesis.supply.genesisSub'),
          },
          {
            label: t('mint.genesis.supply.standardLabel'),
            value: GENESIS_COLLECTION.standardSupply.toLocaleString(),
            sub: t('mint.genesis.supply.standardSub'),
          },
          {
            label: t('mint.genesis.supply.mintedLabel'),
            value: genesisValue(totalMinted),
            sub: t('mint.genesis.supply.mintedSub'),
          },
        ]}
      />

      <GenesisBand
        eyebrow={bandCopy.eyebrow}
        body={bandCopy.body}
        note={liveError ? <LiveReadError onRetry={live.refetchAll} /> : undefined}
      />

      {!GENESIS_CONTRACTS_DEPLOYED ? (
        <div className="mt-10">
          <GenesisNotDeployedCard
            title={t('mint.genesis.notDeployed.title')}
            body={t('mint.genesis.notDeployed.body')}
          />
        </div>
      ) : null}

      {/* Your Genesis status */}
      <div className="mt-10 rounded-[4px] border border-line bg-panel p-6">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-muted">
          {t('mint.genesis.status.title')}
        </p>
        <p className="mt-3 text-base text-platinum">{statusLine}</p>
      </div>

      {/* Genesis phase panels */}
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {/* Phase 01 — free Genesis Pass */}
        <div className="flex flex-col rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <p className="whitespace-nowrap font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
              {t('mint.genesis.free.phase')}
            </p>
            <GenesisStatusPill
              text={mintLive ? t('mint.ceremony.statusLive') : t('common.status.locked')}
            />
          </div>
          <h3 className="mt-4 text-2xl sm:text-3xl">{t('mint.genesis.free.title')}</h3>
          <p className="mt-3 leading-relaxed text-muted">
            {t('mint.genesis.free.bodyStart')}
            {t('mint.genesis.free.bodyEnd')}
          </p>
          <div className="mt-6">
            <GenesisDetailRow label={t('mint.labels.price')} value={t('mint.genesis.free.priceValue')} />
            <GenesisDetailRow label={t('mint.labels.limit')} value={t('mint.genesis.free.limitValue')} />
            <GenesisDetailRow label={t('mint.labels.reward')} value={t('mint.genesis.free.rewardValue')} />
          </div>
          {/* Action area pinned to the card bottom so both cards' buttons align. */}
          <div className="mt-auto pt-6">
          <button
            type="button"
            disabled={freeReason !== null}
            onClick={() => {
              if (freeInFlight.current) return;
              if (nft) {
                freeInFlight.current = true;
                freeTx.writeContract({
                  address: nft,
                  abi: CONTRACT_ABIS.AethrionGenesisNFT,
                  functionName: 'freeMint',
                });
              }
            }}
            className={`w-full rounded-full px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider transition ${
              freeReason !== null
                ? 'cursor-not-allowed bg-line text-muted'
                : 'bg-gradient-to-r from-gold to-gold-deep text-white hover:opacity-90'
            }`}
          >
            {hasFreeClaim ? t('mint.genesis.free.buttonClaimed') : t('mint.genesis.free.button')}
          </button>
          <TxStatus
            hash={freeTx.data}
            isPending={freeTx.isPending}
            isConfirming={freeReceipt.isLoading}
            isConfirmed={freeReceipt.isSuccess}
            error={freeTx.error}
            isReverted={freeReceipt.isError}
            receiptError={freeReceipt.error}
          />
          <p className="mt-3 text-xs text-muted">
            {freeReason ??
              (hasFreeClaim
                ? t('mint.genesis.status.freeClaimed')
                : t('mint.genesis.status.freeAvailable'))}
          </p>
          {wrongNetwork ? switchAction : null}
          </div>
        </div>

        {/* Phase 02 — paid Standard mint */}
        <div className="flex flex-col rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <p className="whitespace-nowrap font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
              {t('mint.genesis.paid.phase')}
            </p>
            <GenesisStatusPill
              text={mintLive ? t('mint.ceremony.statusLive') : t('common.status.locked')}
            />
          </div>
          <h3 className="mt-4 text-2xl sm:text-3xl">{t('mint.genesis.paid.title')}</h3>
          <p className="mt-3 leading-relaxed text-muted">
            {t('mint.genesis.paid.bodyStart')}
            {t('mint.genesis.paid.bodyEnd')}
          </p>
          <div className="mt-6">
            <GenesisDetailRow label={t('mint.labels.price')} value={t('mint.genesis.paid.priceValue')} />
            <GenesisDetailRow label={t('mint.labels.limit')} value={t('mint.genesis.paid.limitValue')} />
            <GenesisDetailRow
              label={t('mint.labels.batching')}
              value={t('mint.genesis.paid.batchingValue')}
            />
          </div>

          {/* Quantity stepper + total-cost display */}
          <div className="mt-6 border-t border-line pt-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
                {t('mint.genesis.paid.quantity')}
              </span>
              <div className="flex items-center rounded-full border border-line bg-surface">
                <button
                  type="button"
                  onClick={() => setQty((q) => clampQty(q - 1))}
                  disabled={qty <= 1}
                  aria-label={t('mint.genesis.paid.decreaseQuantity')}
                  className="px-4 py-2 font-display text-lg font-extrabold text-platinum-bright transition disabled:cursor-not-allowed disabled:text-muted/50"
                >
                  −
                </button>
                <span
                  aria-live="polite"
                  className="min-w-10 text-center font-display text-lg font-extrabold text-platinum-bright"
                >
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => clampQty(q + 1))}
                  disabled={qty >= maxQty}
                  aria-label={t('mint.genesis.paid.increaseQuantity')}
                  className="px-4 py-2 font-display text-lg font-extrabold text-platinum-bright transition disabled:cursor-not-allowed disabled:text-muted/50"
                >
                  +
                </button>
              </div>
              <div className="flex gap-2">
                {QUICK_QTY.filter((n) => n <= maxQty).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQty(n)}
                    className={`rounded-full border px-3 py-1.5 font-mono text-xs font-bold transition ${
                      qty === n
                        ? 'border-gold bg-gold/15 text-platinum-bright'
                        : 'border-line text-muted hover:text-platinum'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-4 font-display text-xl font-extrabold text-platinum-bright">
              {costBnb} BNB
            </p>
            <p className="mt-2 text-xs text-muted">
              {qty === 1
                ? t('mint.genesis.paid.previewNoteOne', { cost: costBnb })
                : t('mint.genesis.paid.previewNote', { cost: costBnb, qty })}
            </p>
          </div>

          {/* Action area pinned to the card bottom so both cards' buttons align. */}
          <div className="mt-auto pt-6">
          <button
            type="button"
            disabled={paidReason !== null}
            onClick={() => {
              if (paidInFlight.current) return;
              if (nft) {
                paidInFlight.current = true;
                paidTx.writeContract({
                  address: nft,
                  abi: CONTRACT_ABIS.AethrionGenesisNFT,
                  functionName: 'paidMint',
                  args: [BigInt(qty)],
                  value: parseEther('0.002') * BigInt(qty),
                });
              }
            }}
            className={`w-full rounded-full px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider transition ${
              paidReason !== null
                ? 'cursor-not-allowed bg-line text-muted'
                : 'bg-gradient-to-r from-gold to-gold-deep text-white hover:opacity-90'
            }`}
          >
            {t('mint.genesis.paid.button', { qty, cost: costBnb })}
          </button>
          <TxStatus
            hash={paidTx.data}
            isPending={paidTx.isPending}
            isConfirming={paidReceipt.isLoading}
            isConfirmed={paidReceipt.isSuccess}
            error={paidTx.error}
            isReverted={paidReceipt.isError}
            receiptError={paidReceipt.error}
          />
          {/* The note always renders one line, mirroring the left card: when
              paidReason is null the right card used to render nothing here,
              so its action block was one line shorter and its button sat
              lower than the left button while a wallet was connected. */}
          <p className="mt-3 text-xs text-muted">
            {paidReason ??
              (mintedPerWallet !== undefined
                ? t('mint.genesis.status.mintedUsed', { count: Number(mintedPerWallet) })
                : t('mint.genesis.status.loading'))}
          </p>
          {wrongNetwork ? switchAction : null}
          </div>
        </div>
      </div>
    </section>
  );
}
