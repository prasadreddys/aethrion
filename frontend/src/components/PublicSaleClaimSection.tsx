import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAccount, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi';
import { bscTestnet } from 'wagmi/chains';
import { isAddress, parseEther } from 'viem';
import { GENESIS_PUBLIC_SALE } from '../data/collection';
import { useLanguage } from '../i18n';
import { CONTRACT_ABIS, CONTRACT_ADDRESSES, PUBLIC_SALE_DEPLOYED } from '../config/contracts';
import { BSC_TESTNET_EXPLORER } from '../config/wagmi';
import {
  formatTokenAmount,
  useChainGate,
  useContractLogs,
  useOwnedGenesisTokens,
  usePublicSaleLive,
  useTokenClaimStates,
  type ChainLog,
} from '../hooks/useLiveChain';
import { LiveReadError } from './LiveReadError';
import { TxStatus } from './TxStatus';
import { useResetTxOnAccountChange } from '../hooks/useResetTxOnAccountChange';
import { GenesisDetailRow } from './GenesisSections';

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000' as const;

function shortAddress(value: string): string {
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

function HistoryRow({ log, kind }: { log: ChainLog; kind: 'claim' | 'release' }) {
  const { t } = useLanguage();
  const tokenId = log.args.tokenId as bigint | undefined;
  const referrer = log.args.referrer as string | undefined;
  const tokens = log.args.tokens as bigint | undefined;
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line/60 py-3 text-sm last:border-0">
      <span className="text-platinum">
        {kind === 'claim' ? (
          <>
            {t('publicsale.history.token')}{' '}
            #{tokenId === undefined ? '—' : tokenId.toString()}
            {referrer && referrer !== ZERO_ADDRESS ? (
              <span className="text-muted">
                {' · '}
                {t('publicsale.history.referrer')} {shortAddress(referrer)}
              </span>
            ) : null}
          </>
        ) : (
          t('publicsale.history.released', {
            amount: formatTokenAmount(tokens),
          })
        )}
      </span>
      <span className="font-mono text-xs text-muted">
        {t('publicsale.history.block')} {log.blockNumber.toString()} ·{' '}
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
 * Public-sale claim section on the Public Sale page. Shows the
 * connected wallet's owned Standard NFTs (the priority-window proof;
 * a Genesis Pass never qualifies), the claim form with a referral
 * code prefilled from ?ref=, the release panel, and claim history
 * from Claim/Release events. Mirrors GenesisClaimSection: the write
 * goes to the deployed v5 PublicSale contract with exactly 0.015
 * BNB, the button is disabled with an honest reason until every
 * condition holds, and a wallet that already claimed sees its claim
 * and release state instead of the form.
 */
export function PublicSaleClaimSection() {
  const { t } = useLanguage();
  const { address, isConnected } = useAccount();
  const { isCorrectChain } = useChainGate();
  // W4-02: the switch error is surfaced under the switch button
  // (previously a rejected switch failed silently).
  const { switchChain, isPending: isSwitching, error: switchError } = useSwitchChain();
  const [searchParams] = useSearchParams();
  const refParam = searchParams.get('ref') ?? '';
  const [referrerInput, setReferrerInput] = useState(() => refParam);
  const [selectedTokenId, setSelectedTokenId] = useState<number | undefined>(undefined);

  const live = usePublicSaleLive();
  const owned = useOwnedGenesisTokens();
  const claimStates = useTokenClaimStates(owned.tokenIds);

  const liveError =
    live.claimsEnabled.isError ||
    live.launched.isError ||
    live.salePaused.isError ||
    live.totalClaims.isError ||
    live.totalAllocated.isError ||
    live.totalReleased.isError ||
    live.totalRaised.isError ||
    live.remainingClaims.isError ||
    live.reservedTokens.isError ||
    live.releasedTokens.isError ||
    live.hasClaimed.isError;

  const claimsEnabled = live.claimsEnabled.data;
  const launched = live.launched.data;
  const salePaused = live.salePaused.data;
  const priorityWindowOpen = live.priorityWindowOpen.data === true;
  const claimsStateKnown = claimsEnabled !== undefined;
  const claimsOpen = claimsEnabled === true && salePaused !== true;
  const hasClaimed = live.hasClaimed.data === true;

  const publicSale = CONTRACT_ADDRESSES.PublicSale as `0x${string}` | undefined;
  const wrongNetwork = isConnected && !isCorrectChain;

  // Owned Standard NFTs: the priority-window proof. isGenesis is
  // read per token from the NFT contract; a token whose flag is
  // still loading is never offered, so a Genesis Pass can never
  // slip into the selector.
  const standardTokens = useMemo(
    () => claimStates.states.filter((s) => s.isGenesis === false),
    [claimStates.states],
  );

  // Default the claim selector to the first Standard token.
  useEffect(() => {
    if (selectedTokenId === undefined && standardTokens.length > 0) {
      setSelectedTokenId(standardTokens[0].tokenId);
    }
    if (
      selectedTokenId !== undefined &&
      !standardTokens.some((s) => s.tokenId === selectedTokenId)
    ) {
      setSelectedTokenId(standardTokens[0]?.tokenId);
    }
    // Only the Standard list drives this; the selected id is the target.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [standardTokens]);

  const selectedState = standardTokens.find((s) => s.tokenId === selectedTokenId);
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

  // Claim write. In the public window the contract ignores the token
  // ID, so 0 is passed; in the priority window the selected Standard
  // token ID is the proof of holding.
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
  const claimReason = !isConnected
    ? t('publicsale.reasons.connect')
    : !isCorrectChain
      ? t('publicsale.reasons.wrongNetwork')
      : !claimsStateKnown
        ? t('publicsale.checking.eyebrow')
        : !claimsOpen
          ? t('publicsale.reasons.closed')
          : claimBusy
            ? t('publicsale.reasons.pending')
            : hasClaimed
              ? t('publicsale.reasons.alreadyClaimed')
              : priorityWindowOpen
                ? owned.tokenIds === undefined || claimStates.isLoading
                  ? t('publicsale.eligibility.loading')
                  : standardTokens.length === 0
                    ? t('publicsale.eligibility.noneDuringWindow')
                    : selectedState === undefined
                      ? t('publicsale.claim.buttonSelect')
                      : !referrerValid
                        ? t('publicsale.reasons.invalidReferrer')
                        : isSelfReferral
                          ? t('publicsale.reasons.selfReferral')
                          : null
                : !referrerValid
                  ? t('publicsale.reasons.invalidReferrer')
                  : isSelfReferral
                    ? t('publicsale.reasons.selfReferral')
                    : null;

  // Release write (the wallet's single reserved claim, at launch).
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
  const releaseReason = !isConnected
    ? t('publicsale.reasons.connect')
    : !isCorrectChain
      ? t('publicsale.reasons.wrongNetwork')
      : launched !== true
        ? t('publicsale.release.notLaunched')
        : releaseBusy
          ? t('publicsale.reasons.pending')
          : reservedTokens === undefined || releasedTokens === undefined
            ? t('publicsale.eligibility.loading')
            : reservedTokens === 0n
              ? t('publicsale.release.nothingReserved')
              : releasedTokens >= reservedTokens
                ? t('publicsale.release.alreadyReleased')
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
    address: publicSale,
    abi: CONTRACT_ABIS.PublicSale,
    eventName: 'Claim',
    args: address ? { buyer: address } : undefined,
    enabled: PUBLIC_SALE_DEPLOYED && !!address,
  });
  const releaseLogs = useContractLogs({
    address: publicSale,
    abi: CONTRACT_ABIS.PublicSale,
    eventName: 'Release',
    args: address ? { buyer: address } : undefined,
    enabled: PUBLIC_SALE_DEPLOYED && !!address,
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
    <div>
      {/* Your Standard NFTs */}
      <div className="mt-14">
        <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
          <h3 className="text-2xl sm:text-3xl">{t('publicsale.eligibility.title')}</h3>
        </div>
        {!isConnected ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('publicsale.eligibility.notConnected')}
          </p>
        ) : owned.isError ? (
          <LiveReadError onRetry={owned.refetch} />
        ) : owned.tokenIds === undefined || claimStates.isLoading ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('publicsale.eligibility.loading')}
          </p>
        ) : standardTokens.length === 0 ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {priorityWindowOpen
              ? t('publicsale.eligibility.noneDuringWindow')
              : t('publicsale.eligibility.none')}
          </p>
        ) : (
          <>
            <p className="mt-6 text-base leading-relaxed text-platinum">
              {t('publicsale.eligibility.held', { count: standardTokens.length })}
            </p>
            <div className="mt-4">
              {standardTokens.map((s) => (
                <div
                  key={s.tokenId}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line/60 py-3 text-sm last:border-0"
                >
                  <span className="text-platinum">
                    {t('publicsale.history.token')} #{s.tokenId}
                  </span>
                  <span className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-gold">
                    Standard NFT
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
          <h3 className="text-2xl sm:text-3xl">{t('publicsale.claim.title')}</h3>
          {hasClaimed ? (
            <>
              <p className="mt-3 leading-relaxed text-muted">
                {t('publicsale.claim.claimedBody')}
              </p>
              <div className="mt-6">
                <GenesisDetailRow
                  label={t('publicsale.release.reservedLabel')}
                  value={`${formatTokenAmount(reservedTokens)} $AETHR`}
                />
                <GenesisDetailRow
                  label={t('publicsale.release.releasedLabel')}
                  value={`${formatTokenAmount(releasedTokens)} $AETHR`}
                />
              </div>
            </>
          ) : (
            <>
              {priorityWindowOpen ? (
                <div className="mt-6">
                  <label
                    htmlFor="public-sale-claim-token"
                    className="font-mono text-xs font-bold uppercase tracking-wider text-muted"
                  >
                    {t('publicsale.claim.tokenLabel')}
                  </label>
                  <select
                    id="public-sale-claim-token"
                    value={selectedTokenId ?? ''}
                    onChange={(e) =>
                      setSelectedTokenId(e.target.value ? Number(e.target.value) : undefined)
                    }
                    disabled={owned.tokenIds === undefined || standardTokens.length === 0}
                    className="mt-2 w-full rounded-[4px] border border-line bg-surface px-4 py-3 text-base text-platinum-bright outline-none focus:border-gold disabled:opacity-50"
                  >
                    {standardTokens.length === 0 ? (
                      <option value="">{t('publicsale.claim.buttonSelect')}</option>
                    ) : (
                      standardTokens.map((s) => (
                        <option key={s.tokenId} value={s.tokenId}>
                          {t('publicsale.history.token')} #{s.tokenId}
                        </option>
                      ))
                    )}
                  </select>
                  <p className="mt-2 text-xs text-muted">{t('publicsale.claim.tokenHint')}</p>
                </div>
              ) : (
                <p className="mt-6 text-base leading-relaxed text-muted">
                  {t('publicsale.claim.publicNote')}
                </p>
              )}
              <div className="mt-6">
                <label
                  htmlFor="public-sale-claim-referrer"
                  className="font-mono text-xs font-bold uppercase tracking-wider text-muted"
                >
                  {t('publicsale.claim.referralLabel')}
                </label>
                <input
                  id="public-sale-claim-referrer"
                  type="text"
                  value={referrerInput}
                  onChange={(e) => setReferrerInput(e.target.value)}
                  placeholder={t('publicsale.claim.referralPlaceholder')}
                  spellCheck={false}
                  autoComplete="off"
                  className="mt-2 w-full rounded-[4px] border border-line bg-surface px-4 py-3 font-mono text-sm text-platinum-bright outline-none focus:border-gold"
                />
                <p className="mt-2 text-xs text-muted">{t('publicsale.claim.referralHint')}</p>
                {referrerTrimmed !== '' && !referrerValid ? (
                  <p className="mt-2 text-xs text-platinum">
                    {t('publicsale.reasons.invalidReferrer')}
                  </p>
                ) : null}
                {isSelfReferral ? (
                  <p className="mt-2 text-xs text-platinum">
                    {t('publicsale.reasons.selfReferral')}
                  </p>
                ) : null}
              </div>
              <div className="mt-6">
                <GenesisDetailRow
                  label={t('publicsale.claim.paymentLabel')}
                  value={GENESIS_PUBLIC_SALE.claimPriceBnb.toFixed(3) + ' BNB'}
                />
                <GenesisDetailRow
                  label={t('publicsale.claim.tokensLabel')}
                  value={`${GENESIS_PUBLIC_SALE.tokensPerClaim.toLocaleString()} $AETHR`}
                />
              </div>
              {/* Action area pinned to the card bottom so both cards' buttons align. */}
              <div className="mt-auto pt-6">
                <button
                  type="button"
                  disabled={claimReason !== null}
                  onClick={() => {
                    if (claimInFlight.current) return;
                    if (publicSale) {
                      const tokenId = priorityWindowOpen ? selectedTokenId : 0;
                      if (tokenId === undefined) return;
                      claimInFlight.current = true;
                      claimTx.writeContract({
                        address: publicSale,
                        abi: CONTRACT_ABIS.PublicSale,
                        functionName: 'claim',
                        args: [BigInt(tokenId), effectiveReferrer as `0x${string}`],
                        value: parseEther('0.015'),
                      });
                    }
                  }}
                  className={`w-full rounded-full px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider transition ${
                    claimReason !== null
                      ? 'cursor-not-allowed bg-line text-muted'
                      : 'bg-gradient-to-r from-gold to-gold-deep text-white hover:opacity-90'
                  }`}
                >
                  {priorityWindowOpen && selectedState === undefined
                    ? t('publicsale.claim.buttonSelect')
                    : t('publicsale.claim.button')}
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
            </>
          )}
        </div>

        {/* Release panel */}
        <div className="flex flex-col rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h3 className="text-2xl sm:text-3xl">{t('publicsale.release.title')}</h3>
          <p className="mt-3 leading-relaxed text-muted">{t('publicsale.release.body')}</p>
          <div className="mt-6">
            <GenesisDetailRow
              label={t('publicsale.release.reservedLabel')}
              value={`${formatTokenAmount(reservedTokens)} $AETHR`}
            />
            <GenesisDetailRow
              label={t('publicsale.release.releasedLabel')}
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
                if (publicSale) {
                  releaseInFlight.current = true;
                  releaseTx.writeContract({
                    address: publicSale,
                    abi: CONTRACT_ABIS.PublicSale,
                    functionName: 'release',
                  });
                }
              }}
              className={`w-full rounded-full px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider transition ${
                releaseReason !== null
                  ? 'cursor-not-allowed bg-line text-muted'
                  : 'bg-gradient-to-r from-gold to-gold-deep text-white hover:opacity-90'
              }`}
            >
              {t('publicsale.release.button')}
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
          <h3 className="text-2xl sm:text-3xl">{t('publicsale.history.title')}</h3>
        </div>
        {!isConnected ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('publicsale.history.notConnected')}
          </p>
        ) : claimLogs.isLoading || releaseLogs.isLoading ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('publicsale.history.loading')}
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
            {t('publicsale.history.empty')}
          </p>
        ) : (
          <div className="mt-4">
            {history.map((row) => (
              <HistoryRow
                key={`${row.log.transactionHash}-${row.log.logIndex}`}
                log={row.log}
                kind={row.kind}
              />
            ))}
          </div>
        )}
      </div>

      {liveError ? (
        <div className="mt-10">
          <LiveReadError onRetry={live.refetchAll} />
        </div>
      ) : null}
    </div>
  );
}
