import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAccount, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi';
import { bscTestnet } from 'wagmi/chains';
import { isAddress, parseEther } from 'viem';
import { GENESIS_PRESALE } from '../data/collection';
import { useLanguage } from '../i18n';
import { CONTRACT_ABIS, CONTRACT_ADDRESSES, GENESIS_CONTRACTS_DEPLOYED } from '../config/contracts';
import { BSC_TESTNET_EXPLORER } from '../config/wagmi';
import {
  formatTokenAmount,
  useChainGate,
  useContractLogs,
  useGenesisPresaleLive,
  useOwnedGenesisTokens,
  useTokenClaimStates,
  type ChainLog,
} from '../hooks/useLiveChain';
import { LiveReadError } from './LiveReadError';
import { TxStatus } from './TxStatus';
import { useResetTxOnAccountChange } from '../hooks/useResetTxOnAccountChange';
import {
  GenesisBand,
  GenesisDetailRow,
  GenesisNotDeployedCard,
  GenesisSectionHeader,
  GenesisStatRow,
  genesisValue,
} from './GenesisSections';

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000' as const;

function shortAddress(value: string): string {
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

function HistoryRow({ log }: { log: ChainLog }) {
  const { t } = useLanguage();
  const tokenId = log.args.tokenId as bigint | undefined;
  const referrer = log.args.referrer as string | undefined;
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line/60 py-3 text-sm last:border-0">
      <span className="text-platinum">
        {t('presale.genesis.history.token')}{' '}
        #{tokenId === undefined ? '—' : tokenId.toString()}
        {referrer && referrer !== ZERO_ADDRESS ? (
          <span className="text-muted">
            {' · '}
            {t('presale.genesis.history.referrer')} {shortAddress(referrer)}
          </span>
        ) : null}
      </span>
      <span className="font-mono text-xs text-muted">
        {t('presale.genesis.history.block')} {log.blockNumber.toString()} ·{' '}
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
}

/**
 * Genesis claim section on the Presale page. Shows the connected
 * wallet's owned Genesis Passes with per-token claim state (read from
 * the chain, never invented), the claim form with a referral code
 * prefilled from ?ref=, the release panel, and claim history from
 * Claim/Release events. Everything stays disabled with an honest
 * not-deployed reason until the Genesis contracts are deployed.
 */
export function GenesisClaimSection() {
  const { t, dict } = useLanguage();
  const { address, isConnected } = useAccount();
  const { isCorrectChain } = useChainGate();
  // W4-02: the switch error is surfaced under the switch button
  // (previously a rejected switch failed silently).
  const { switchChain, isPending: isSwitching, error: switchError } = useSwitchChain();
  const [searchParams] = useSearchParams();
  const refParam = searchParams.get('ref') ?? '';
  const [referrerInput, setReferrerInput] = useState(() => refParam);
  const [selectedTokenId, setSelectedTokenId] = useState<number | undefined>(undefined);

  const live = useGenesisPresaleLive();
  const owned = useOwnedGenesisTokens();
  const claimStates = useTokenClaimStates(owned.tokenIds);

  const liveError =
    live.claimsEnabled.isError ||
    live.launched.isError ||
    live.presalePaused.isError ||
    live.totalClaims.isError ||
    live.totalAllocated.isError ||
    live.totalReleased.isError ||
    live.totalRaised.isError ||
    live.remainingClaims.isError ||
    live.reservedTokens.isError ||
    live.releasedTokens.isError;

  const claimsEnabled = live.claimsEnabled.data;
  const launched = live.launched.data;
  const presalePaused = live.presalePaused.data;
  const claimsStateKnown = claimsEnabled !== undefined;
  const claimsOpen = claimsEnabled === true && presalePaused !== true;
  const band = !GENESIS_CONTRACTS_DEPLOYED
    ? 'locked'
    : !claimsStateKnown
      ? 'checking'
      : launched === true
        ? claimsOpen
          ? 'launchedOpen'
          : 'launched'
        : claimsOpen
          ? 'live'
          : 'closed';
  const bandCopy = dict.presale.genesis[band];

  const presale = CONTRACT_ADDRESSES.GenesisPresale as `0x${string}` | undefined;
  const wrongNetwork = isConnected && !isCorrectChain;

  // Owned Genesis Passes and their claim state.
  const genesisPasses = useMemo(
    () =>
      claimStates.states.filter((s) => s.isGenesis === true),
    [claimStates.states],
  );
  const unusedPasses = useMemo(
    () => genesisPasses.filter((s) => s.consumed !== true),
    [genesisPasses],
  );
  const usedPasses = useMemo(
    () => genesisPasses.filter((s) => s.consumed === true),
    [genesisPasses],
  );

  // Default the claim selector to the first unused pass.
  useEffect(() => {
    if (selectedTokenId === undefined && unusedPasses.length > 0) {
      setSelectedTokenId(unusedPasses[0].tokenId);
    }
    if (
      selectedTokenId !== undefined &&
      !unusedPasses.some((s) => s.tokenId === selectedTokenId)
    ) {
      setSelectedTokenId(unusedPasses[0]?.tokenId);
    }
    // Only the unused list drives this; the selected id is the target.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unusedPasses]);

  const selectedState = unusedPasses.find((s) => s.tokenId === selectedTokenId);
  const referrerTrimmed = referrerInput.trim();
  const referrerValid = referrerTrimmed === '' || isAddress(referrerTrimmed);
  const effectiveReferrer = referrerValid && referrerTrimmed !== '' ? referrerTrimmed : ZERO_ADDRESS;
  // A referral link to your own address is not a referral: the
  // contract reverts a self-referral, so the field must never hold
  // the connected wallet's own address from a prefill. The ?ref=
  // value is only a prefill until the user edits the field, so this
  // clears it only while the input still equals the link's value.
  // It is an effect, not the initializer, because the wallet usually
  // connects after the first render.
  useEffect(() => {
    if (
      address !== undefined &&
      referrerInput.trim() !== '' &&
      referrerInput.trim() === refParam &&
      refParam.toLowerCase() === address.toLowerCase()
    ) {
      setReferrerInput('');
    }
  }, [address, referrerInput, refParam]);
  // The contract reverts a self-referral; catching it here saves the
  // user a wasted gas fee. Compared case-insensitively: a checksummed
  // address typed in any case still matches the connected wallet.
  const isSelfReferral =
    referrerValid &&
    referrerTrimmed !== '' &&
    address !== undefined &&
    referrerTrimmed.toLowerCase() === address.toLowerCase();

  // Claim write.
  const claimTx = useWriteContract();
  const claimReceipt = useWaitForTransactionReceipt({ hash: claimTx.data });
  const claimBusy = claimTx.isPending || claimReceipt.isLoading;
  // The button's disabled state only updates after a re-render, so a
  // double click inside one render cycle could dispatch the claim
  // twice and charge twice. The ref closes that gap synchronously and
  // clears once the transaction settles or the write fails.
  const claimInFlight = useRef(false);
  useEffect(() => {
    if (claimReceipt.isSuccess || claimReceipt.isError || claimTx.isError) {
      claimInFlight.current = false;
    }
  }, [claimReceipt.isSuccess, claimReceipt.isError, claimTx.isError]);
  const claimReason = !GENESIS_CONTRACTS_DEPLOYED
    ? t('presale.genesis.reasons.notDeployed')
    : !isConnected
      ? t('presale.genesis.reasons.connect')
      : !isCorrectChain
        ? t('presale.genesis.reasons.wrongNetwork')
        : !claimsStateKnown
          ? t('presale.genesis.checking.eyebrow')
          : !claimsOpen
            ? t('presale.genesis.reasons.closed')
            : claimBusy
              ? t('presale.genesis.reasons.pending')
              : owned.tokenIds === undefined || claimStates.isLoading
                ? t('presale.genesis.eligibility.loading')
                : unusedPasses.length === 0
                  ? t('presale.genesis.reasons.notEligible')
                  : selectedState === undefined
                    ? t('presale.genesis.claim.buttonSelect')
                    : !referrerValid
                      ? t('presale.genesis.reasons.invalidReferrer')
                      : isSelfReferral
                        ? t('presale.genesis.reasons.selfReferral')
                        : null;

  // Release write (all reserved tokens, at launch).
  const releaseTx = useWriteContract();
  const releaseReceipt = useWaitForTransactionReceipt({ hash: releaseTx.data });
  const releaseBusy = releaseTx.isPending || releaseReceipt.isLoading;
  // W4-05: the release had no double-submit guard (the claim does).
  // Same synchronous ref pattern.
  const releaseInFlight = useRef(false);
  useEffect(() => {
    if (releaseReceipt.isSuccess || releaseReceipt.isError || releaseTx.isError) {
      releaseInFlight.current = false;
    }
  }, [releaseReceipt.isSuccess, releaseReceipt.isError, releaseTx.isError]);
  // W4-03: discard in-flight tx state if the wallet disconnects or
  // switches accounts mid-transaction (see useResetTxOnAccountChange).
  useResetTxOnAccountChange(address, () => {
    claimTx.reset();
    releaseTx.reset();
    claimInFlight.current = false;
    releaseInFlight.current = false;
  });
  const reservedTokens = live.reservedTokens.data;
  const releasedTokens = live.releasedTokens.data;
  const releaseReason = !GENESIS_CONTRACTS_DEPLOYED
    ? t('presale.genesis.reasons.notDeployed')
    : !isConnected
      ? t('presale.genesis.reasons.connect')
      : !isCorrectChain
        ? t('presale.genesis.reasons.wrongNetwork')
        : launched !== true
          ? t('presale.genesis.release.notLaunched')
          : releaseBusy
            ? t('presale.genesis.reasons.pending')
            : reservedTokens === undefined
              ? t('presale.genesis.eligibility.loading')
              : reservedTokens === 0n
                ? t('presale.genesis.release.nothingReserved')
                : null;

  // After a confirmed claim or release, re-read the live counters.
  const claimConfirmed = claimReceipt.isSuccess;
  const releaseConfirmed = releaseReceipt.isSuccess;
  useEffect(() => {
    if (claimConfirmed || releaseConfirmed) {
      live.refetchAll();
      owned.refetch();
    }
    // Only the confirmation flags drive this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claimConfirmed, releaseConfirmed]);

  // Claim history from Claim/Release events for this wallet.
  const claimLogs = useContractLogs({
    address: presale,
    abi: CONTRACT_ABIS.GenesisPresale,
    eventName: 'Claim',
    args: address ? { buyer: address } : undefined,
    enabled: GENESIS_CONTRACTS_DEPLOYED && !!address,
  });
  const releaseLogs = useContractLogs({
    address: presale,
    abi: CONTRACT_ABIS.GenesisPresale,
    eventName: 'Release',
    args: address ? { buyer: address } : undefined,
    enabled: GENESIS_CONTRACTS_DEPLOYED && !!address,
  });
  const history = useMemo(() => {
    const rows: { log: ChainLog; kind: 'claim' | 'release' }[] = [
      ...(claimLogs.logs ?? []).map((log) => ({ log, kind: 'claim' as const })),
      ...(releaseLogs.logs ?? []).map((log) => ({ log, kind: 'release' as const })),
    ];
    rows.sort(
      (a, b) =>
        Number(b.log.blockNumber - a.log.blockNumber) || b.log.logIndex - a.log.logIndex,
    );
    return rows;
  }, [claimLogs.logs, releaseLogs.logs]);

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
    <section className="mt-20" aria-label={t('presale.genesis.title')}>
      <GenesisSectionHeader
        title={t('presale.genesis.title')}
        subtitle={t('presale.genesis.subtitle')}
        intro={t('presale.genesis.intro')}
      />

      <GenesisStatRow
        items={[
          {
            label: t('presale.genesis.terms.priceLabel'),
            value: t('presale.genesis.terms.priceValue'),
            sub: t('presale.genesis.terms.priceSub'),
          },
          {
            label: t('presale.genesis.terms.tokensLabel'),
            value: t('presale.genesis.terms.tokensValue'),
            sub: t('presale.genesis.terms.tokensSub'),
          },
          {
            label: t('presale.genesis.terms.claimsLabel'),
            value: `${genesisValue(live.totalClaims.data)} / ${GENESIS_PRESALE.maxClaims.toLocaleString()}`,
            sub: t('presale.genesis.terms.claimsSub'),
          },
          {
            label: t('presale.genesis.terms.allocatedLabel'),
            value: formatTokenAmount(live.totalAllocated.data),
            sub: t('presale.genesis.terms.allocatedSub'),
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
            title={t('presale.genesis.notDeployed.title')}
            body={t('presale.genesis.notDeployed.body')}
          />
        </div>
      ) : null}

      {/* Your Genesis Passes */}
      <div className="mt-14">
        <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
          <h3 className="text-2xl sm:text-3xl">{t('presale.genesis.eligibility.title')}</h3>
        </div>
        {!isConnected ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('presale.genesis.eligibility.notConnected')}
          </p>
        ) : owned.isError ? (
          <LiveReadError onRetry={owned.refetch} />
        ) : owned.tokenIds === undefined || claimStates.isLoading ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('presale.genesis.eligibility.loading')}
          </p>
        ) : genesisPasses.length === 0 ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('presale.genesis.eligibility.none')}
          </p>
        ) : (
          <>
            <p className="mt-6 text-base leading-relaxed text-platinum">
              {t('presale.genesis.eligibility.unused', { count: unusedPasses.length })}
              {usedPasses.length > 0
                ? ` ${t('presale.genesis.eligibility.used', { count: usedPasses.length })}`
                : ''}
            </p>
            <div className="mt-4">
              {claimStates.states
                .filter((s) => s.isGenesis === true)
                .map((s) => (
                  <div
                    key={s.tokenId}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line/60 py-3 text-sm last:border-0"
                  >
                    <span className="text-platinum">
                      {t('presale.genesis.history.token')} #{s.tokenId}
                    </span>
                    <span className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-gold">
                      {s.consumed === true
                        ? s.released === true
                          ? t('presale.genesis.eligibility.tokenReleased')
                          : t('presale.genesis.eligibility.tokenUsed')
                        : t('presale.genesis.eligibility.tokenUnused')}
                    </span>
                  </div>
                ))}
            </div>
          </>
        )}
      </div>

      {/* Claim + release panels */}
      <div className="mt-14 grid gap-6 lg:grid-cols-2">
        {/* Claim panel */}
        <div className="flex flex-col rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h3 className="text-2xl sm:text-3xl">{t('presale.genesis.claim.title')}</h3>
          <div className="mt-6">
            <label
              htmlFor="genesis-claim-token"
              className="font-mono text-xs font-bold uppercase tracking-wider text-muted"
            >
              {t('presale.genesis.claim.selectLabel')}
            </label>
            <select
              id="genesis-claim-token"
              value={selectedTokenId ?? ''}
              onChange={(e) => setSelectedTokenId(e.target.value ? Number(e.target.value) : undefined)}
              disabled={owned.tokenIds === undefined || unusedPasses.length === 0}
              className="mt-2 w-full rounded-[4px] border border-line bg-surface px-4 py-3 text-base text-platinum-bright outline-none focus:border-gold disabled:opacity-50"
            >
              {unusedPasses.length === 0 ? (
                <option value="">{t('presale.genesis.claim.selectPlaceholder')}</option>
              ) : (
                unusedPasses.map((s) => (
                  <option key={s.tokenId} value={s.tokenId}>
                    {t('presale.genesis.history.token')} #{s.tokenId}
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="mt-6">
            <label
              htmlFor="genesis-claim-referrer"
              className="font-mono text-xs font-bold uppercase tracking-wider text-muted"
            >
              {t('presale.genesis.claim.referralLabel')}
            </label>
            <input
              id="genesis-claim-referrer"
              type="text"
              value={referrerInput}
              onChange={(e) => setReferrerInput(e.target.value)}
              placeholder={t('presale.genesis.claim.referralPlaceholder')}
              spellCheck={false}
              autoComplete="off"
              className="mt-2 w-full rounded-[4px] border border-line bg-surface px-4 py-3 font-mono text-sm text-platinum-bright outline-none focus:border-gold"
            />
            <p className="mt-2 text-xs text-muted">{t('presale.genesis.claim.referralHint')}</p>
            {referrerTrimmed !== '' && !referrerValid ? (
              <p className="mt-2 text-xs text-platinum">
                {t('presale.genesis.claim.referralInvalid')}
              </p>
            ) : null}
            {isSelfReferral ? (
              <p className="mt-2 text-xs text-platinum">
                {t('presale.genesis.reasons.selfReferral')}
              </p>
            ) : null}
          </div>
          <div className="mt-6">
            <GenesisDetailRow
              label={t('presale.genesis.claim.paymentLabel')}
              value={GENESIS_PRESALE.claimPriceBnb.toFixed(2) + ' BNB'}
            />
            <GenesisDetailRow
              label={t('presale.genesis.claim.tokensLabel')}
              value={`${GENESIS_PRESALE.tokensPerClaim.toLocaleString()} $AETHR`}
            />
          </div>
          {/* Action area pinned to the card bottom so both cards' buttons align. */}
          <div className="mt-auto pt-6">
          <button
            type="button"
            disabled={claimReason !== null}
            onClick={() => {
              if (claimInFlight.current) return;
              if (presale && selectedState) {
                claimInFlight.current = true;
                claimTx.writeContract({
                  address: presale,
                  abi: CONTRACT_ABIS.GenesisPresale,
                  functionName: 'claim',
                  args: [BigInt(selectedState.tokenId), effectiveReferrer as `0x${string}`],
                  value: parseEther('0.01'),
                });
              }
            }}
            className={`w-full rounded-full px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider transition ${
              claimReason !== null
                ? 'cursor-not-allowed bg-line text-muted'
                : 'bg-gradient-to-r from-gold to-gold-deep text-white hover:opacity-90'
            }`}
          >
            {selectedState === undefined
              ? t('presale.genesis.claim.buttonSelect')
              : t('presale.genesis.claim.button')}
          </button>
          <TxStatus
            hash={claimTx.data}
            isPending={claimTx.isPending}
            isConfirming={claimReceipt.isLoading}
            isConfirmed={claimReceipt.isSuccess}
            error={claimTx.error}
            isReverted={claimReceipt.isError}
            receiptError={claimReceipt.error}
          />
          {/* Note line always reserves two lines, so the buttons stay level even when one reason wraps and the other does not. */}
          <p className="mt-3 min-h-8 text-xs text-muted">{claimReason}</p>
          {wrongNetwork ? switchAction : null}
          </div>
        </div>

        {/* Release panel */}
        <div className="flex flex-col rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h3 className="text-2xl sm:text-3xl">{t('presale.genesis.release.title')}</h3>
          <p className="mt-3 leading-relaxed text-muted">{t('presale.genesis.release.body')}</p>
          <div className="mt-6">
            <GenesisDetailRow
              label={t('presale.genesis.release.reservedLabel')}
              value={`${formatTokenAmount(reservedTokens)} $AETHR`}
            />
            <GenesisDetailRow
              label={t('presale.genesis.release.releasedLabel')}
              value={`${formatTokenAmount(releasedTokens)} $AETHR`}
            />
          </div>
          {/* Action area pinned to the card bottom so both cards' buttons align. */}
          <div className="mt-auto pt-6">
          <button
            type="button"
            disabled={releaseReason !== null}
            onClick={() => {
              if (releaseInFlight.current) return;
              if (presale) {
                releaseInFlight.current = true;
                releaseTx.writeContract({
                  address: presale,
                  abi: CONTRACT_ABIS.GenesisPresale,
                  functionName: 'releaseAll',
                });
              }
            }}
            className={`w-full rounded-full px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider transition ${
              releaseReason !== null
                ? 'cursor-not-allowed bg-line text-muted'
                : 'bg-gradient-to-r from-gold to-gold-deep text-white hover:opacity-90'
            }`}
          >
            {t('presale.genesis.release.button')}
          </button>
          <TxStatus
            hash={releaseTx.data}
            isPending={releaseTx.isPending}
            isConfirming={releaseReceipt.isLoading}
            isConfirmed={releaseReceipt.isSuccess}
            error={releaseTx.error}
            isReverted={releaseReceipt.isError}
            receiptError={releaseReceipt.error}
          />
          {/* Note line always reserves two lines, so the buttons stay level even when one reason wraps and the other does not. */}
          <p className="mt-3 min-h-8 text-xs text-muted">{releaseReason}</p>
          {wrongNetwork ? switchAction : null}
          </div>
        </div>
      </div>

      {/* Claim history */}
      <div className="mt-14">
        <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
          <h3 className="text-2xl sm:text-3xl">{t('presale.genesis.history.title')}</h3>
        </div>
        {!isConnected || !GENESIS_CONTRACTS_DEPLOYED ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('presale.genesis.history.empty')}
          </p>
        ) : claimLogs.isLoading || releaseLogs.isLoading ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('presale.genesis.history.loading')}
          </p>
        ) : claimLogs.isError || releaseLogs.isError ? (
          <LiveReadError
            onRetry={() => {
              claimLogs.refetch();
              releaseLogs.refetch();
            }}
          />
        ) : history.length === 0 ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('presale.genesis.history.empty')}
          </p>
        ) : (
          <div className="mt-4">
            {history.map((row) => (
              <HistoryRow
                key={`${row.log.transactionHash}-${row.log.logIndex}`}
                log={row.log}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
