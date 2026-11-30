import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  useAccount,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi';
import { parseEther } from 'viem';
import { useLanguage } from '../i18n';
import { CONTRACT_ABIS, CONTRACT_ADDRESSES } from '../config/contracts';
import {
  formatBnb,
  formatChainDate,
  useChainGate,
  useMarketplaceListings,
  useMarketplaceLive,
  useMarketplaceOffers,
  useMarketplacePendingBalance,
  useMarketplaceRoyalties,
  useNftMarketplaceApproval,
  useOwnedGenesisTokens,
  type MarketplaceListing,
  type MarketplaceOffer,
  type MarketplaceRoyalty,
} from '../hooks/useLiveChain';
import { TxStatus } from '../components/TxStatus';
import { useResetTxOnAccountChange } from '../hooks/useResetTxOnAccountChange';

/**
 * Marketplace page (/marketplace). BNB-only trading for Genesis
 * NFTs: list, buy, update price, cancel, make / accept / cancel
 * offers. The activation gate is CLOSED (activated false, 30 Nov
 * 2026): until the owner closes the NFT mint and the token presale
 * and activates the marketplace, every trading action reverts with
 * NotActivated, so the buttons stay disabled with the gate reason.
 * The owner is the admin wallet (ADM-1, 30 Nov 2026); activation
 * happens from that wallet, never from this page. All live values
 * read on-chain; a read that has not returned yet renders "—".
 */

function shortAddress(value: string | undefined): string {
  if (!value) return '—';
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

/** A BNB decimal string as wei, or undefined when it is not a positive amount. */
function parseBnbInput(value: string): bigint | undefined {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,18})?$/.test(trimmed)) return undefined;
  try {
    const wei = parseEther(trimmed);
    return wei > 0n ? wei : undefined;
  } catch {
    return undefined;
  }
}

function feeFor(price: bigint, feeBps: bigint | undefined): bigint | undefined {
  if (feeBps === undefined) return undefined;
  return (price * feeBps) / 10000n;
}

type MarketTx = {
  tx: ReturnType<typeof useWriteContract>;
  receipt: ReturnType<typeof useWaitForTransactionReceipt>;
  busy: boolean;
  submit: (fn: () => void) => void;
};

/**
 * One write transaction's state, following the Genesis claim
 * pattern: a synchronous in-flight ref blocks double submits, the
 * receipt hook surfaces an on-chain revert (W4-01), and the tx
 * state is discarded if the wallet changes mid-transaction
 * (W4-03). onConfirmed runs once, when the receipt succeeds.
 */
function useMarketTx(onConfirmed: () => void): MarketTx {
  const { address } = useAccount();
  const tx = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash: tx.data });
  const busy = tx.isPending || receipt.isLoading;
  const inFlight = useRef(false);
  useEffect(() => {
    if (receipt.isSuccess || receipt.isError || tx.isError) {
      inFlight.current = false;
    }
  }, [receipt.isSuccess, receipt.isError, tx.isError]);
  useEffect(() => {
    if (receipt.isSuccess) onConfirmed();
    // Only the confirmation flag drives this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receipt.isSuccess]);
  useResetTxOnAccountChange(address, () => {
    tx.reset();
    inFlight.current = false;
  });
  const submit = useCallback(
    (fn: () => void) => {
      if (inFlight.current || busy) return;
      inFlight.current = true;
      fn();
    },
    [busy],
  );
  return { tx, receipt, busy, submit };
}

function MarketButton({
  label,
  reason,
  onClick,
}: {
  label: string;
  reason: string | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={reason !== null}
      onClick={onClick}
      className={`w-full rounded-full px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider transition ${
        reason !== null
          ? 'cursor-not-allowed bg-line text-muted'
          : 'bg-gradient-to-r from-gold to-gold-deep text-white hover:opacity-90'
      }`}
    >
      {label}
    </button>
  );
}

function TxBlock({ m }: { m: MarketTx }) {
  return (
    <TxStatus
      hash={m.tx.data}
      isPending={m.tx.isPending}
      isConfirming={m.receipt.isLoading}
      isConfirmed={m.receipt.isSuccess}
      error={m.tx.error}
      isReverted={m.receipt.isError}
      receiptError={m.receipt.error}
    />
  );
}

function ReasonLine({ reason }: { reason: string | null }) {
  return <p className="mt-3 min-h-8 text-xs text-muted">{reason}</p>;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-4 border-b border-line py-3 last:border-0">
      <dt className="text-muted">{label}</dt>
      <dd className="font-mono">{value}</dd>
    </div>
  );
}

function marketAddress(): `0x${string}` | undefined {
  const a = CONTRACT_ADDRESSES.Marketplace;
  return a ? (a as `0x${string}`) : undefined;
}

function nftAddress(): `0x${string}` | undefined {
  const a = CONTRACT_ADDRESSES.AethrionGenesisNFT;
  return a ? (a as `0x${string}`) : undefined;
}

/** Approve the marketplace to move one token (setApprovalForAll). */
function ApproveButton({
  tokenId,
  onConfirmed,
}: {
  tokenId: number;
  onConfirmed: () => void;
}) {
  const { t } = useLanguage();
  const { isConnected, isCorrectChain } = useChainGate();
  const nft = nftAddress();
  const market = marketAddress();
  const m = useMarketTx(onConfirmed);
  const reason = !isConnected
    ? t('marketplace.reasons.connect')
    : !isCorrectChain
      ? t('marketplace.reasons.wrongNetwork')
      : m.busy
        ? t('marketplace.reasons.pending')
        : null;
  return (
    <div>
      <MarketButton
        label={t('marketplace.myNfts.approveButton')}
        reason={reason}
        onClick={() =>
          m.submit(() => {
            if (nft && market) {
              m.tx.writeContract({
                address: nft,
                abi: CONTRACT_ABIS.AethrionGenesisNFT,
                functionName: 'setApprovalForAll',
                args: [market, true],
              });
            }
          })
        }
      />
      <TxBlock m={m} />
      <ReasonLine reason={reason} />
      <p className="text-xs text-muted">
        {t('marketplace.myNfts.approveNote')}
      </p>
      <p className="mt-1 text-xs text-muted">Token #{tokenId}</p>
    </div>
  );
}

function BuyButton({
  listing,
  activated,
  paused,
  onConfirmed,
}: {
  listing: MarketplaceListing;
  activated: boolean | undefined;
  paused: boolean | undefined;
  onConfirmed: () => void;
}) {
  const { t } = useLanguage();
  const { address } = useAccount();
  const { isConnected, isCorrectChain } = useChainGate();
  const market = marketAddress();
  const m = useMarketTx(onConfirmed);
  const isSeller =
    address !== undefined &&
    listing.seller.toLowerCase() === address.toLowerCase();
  const reason = !isConnected
    ? t('marketplace.reasons.connect')
    : !isCorrectChain
      ? t('marketplace.reasons.wrongNetwork')
      : activated !== true
        ? t('marketplace.reasons.notActivated')
        : paused === true
          ? t('marketplace.reasons.paused')
          : isSeller
            ? t('marketplace.reasons.yourListing')
            : m.busy
              ? t('marketplace.reasons.pending')
              : null;
  return (
    <div className="mt-6">
      <MarketButton
        label={t('marketplace.listings.buyButton', {
          price: formatBnb(listing.price),
        })}
        reason={reason}
        onClick={() =>
          m.submit(() => {
            if (market) {
              m.tx.writeContract({
                address: market,
                abi: CONTRACT_ABIS.Marketplace,
                functionName: 'buy',
                args: [BigInt(listing.tokenId)],
                value: listing.price,
              });
            }
          })
        }
      />
      <TxBlock m={m} />
      <ReasonLine reason={reason} />
    </div>
  );
}

function ListForm({
  tokenId,
  approved,
  activated,
  paused,
  onConfirmed,
  onApproved,
}: {
  tokenId: number;
  approved: boolean;
  activated: boolean | undefined;
  paused: boolean | undefined;
  onConfirmed: () => void;
  onApproved: () => void;
}) {
  const { t } = useLanguage();
  const { isConnected, isCorrectChain } = useChainGate();
  const market = marketAddress();
  const [priceInput, setPriceInput] = useState('');
  const price = parseBnbInput(priceInput);
  const m = useMarketTx(onConfirmed);
  const reason = !isConnected
    ? t('marketplace.reasons.connect')
    : !isCorrectChain
      ? t('marketplace.reasons.wrongNetwork')
      : activated !== true
        ? t('marketplace.reasons.notActivated')
        : paused === true
          ? t('marketplace.reasons.paused')
          : !approved
            ? t('marketplace.reasons.notApproved')
            : price === undefined
              ? t('marketplace.reasons.invalidPrice')
              : m.busy
                ? t('marketplace.reasons.pending')
                : null;
  return (
    <div className="mt-6">
      <h4 className="text-lg">{t('marketplace.myNfts.listHeading')}</h4>
      <label className="mt-3 block text-sm text-muted">
        {t('marketplace.myNfts.pricePlaceholder')}
        <input
          type="text"
          inputMode="decimal"
          value={priceInput}
          onChange={(e) => setPriceInput(e.target.value)}
          className="mt-2 w-full rounded-[4px] border border-line bg-ink px-4 py-3 font-mono text-sm text-platinum-bright outline-none focus:border-gold"
        />
      </label>
      {!approved ? (
        <div className="mt-4">
          <ApproveButton tokenId={tokenId} onConfirmed={onApproved} />
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted">
          {t('marketplace.myNfts.approvedNote')}
        </p>
      )}
      <div className="mt-4">
        <MarketButton
          label={t('marketplace.myNfts.listButton', {
            price: price === undefined ? '—' : formatBnb(price),
          })}
          reason={reason}
          onClick={() =>
            m.submit(() => {
              if (market && price !== undefined) {
                m.tx.writeContract({
                  address: market,
                  abi: CONTRACT_ABIS.Marketplace,
                  functionName: 'list',
                  args: [BigInt(tokenId), price],
                });
              }
            })
          }
        />
        <TxBlock m={m} />
        <ReasonLine reason={reason} />
      </div>
    </div>
  );
}

function UpdatePriceForm({
  tokenId,
  currentPrice,
  activated,
  paused,
  onConfirmed,
}: {
  tokenId: number;
  currentPrice: bigint;
  activated: boolean | undefined;
  paused: boolean | undefined;
  onConfirmed: () => void;
}) {
  const { t } = useLanguage();
  const { isConnected, isCorrectChain } = useChainGate();
  const market = marketAddress();
  const [priceInput, setPriceInput] = useState(formatBnb(currentPrice));
  const price = parseBnbInput(priceInput);
  const m = useMarketTx(onConfirmed);
  const reason = !isConnected
    ? t('marketplace.reasons.connect')
    : !isCorrectChain
      ? t('marketplace.reasons.wrongNetwork')
      : activated !== true
        ? t('marketplace.reasons.notActivated')
        : paused === true
          ? t('marketplace.reasons.paused')
          : price === undefined
            ? t('marketplace.reasons.invalidPrice')
            : m.busy
              ? t('marketplace.reasons.pending')
              : null;
  return (
    <div className="mt-6">
      <h4 className="text-lg">{t('marketplace.myNfts.updateHeading')}</h4>
      <label className="mt-3 block text-sm text-muted">
        {t('marketplace.myNfts.pricePlaceholder')}
        <input
          type="text"
          inputMode="decimal"
          value={priceInput}
          onChange={(e) => setPriceInput(e.target.value)}
          className="mt-2 w-full rounded-[4px] border border-line bg-ink px-4 py-3 font-mono text-sm text-platinum-bright outline-none focus:border-gold"
        />
      </label>
      <div className="mt-4">
        <MarketButton
          label={t('marketplace.myNfts.updateButton')}
          reason={reason}
          onClick={() =>
            m.submit(() => {
              if (market && price !== undefined) {
                m.tx.writeContract({
                  address: market,
                  abi: CONTRACT_ABIS.Marketplace,
                  functionName: 'updatePrice',
                  args: [BigInt(tokenId), price],
                });
              }
            })
          }
        />
        <TxBlock m={m} />
        <ReasonLine reason={reason} />
      </div>
    </div>
  );
}

function CancelListingButton({
  tokenId,
  activated,
  paused,
  onConfirmed,
}: {
  tokenId: number;
  activated: boolean | undefined;
  paused: boolean | undefined;
  onConfirmed: () => void;
}) {
  const { t } = useLanguage();
  const { isConnected, isCorrectChain } = useChainGate();
  const market = marketAddress();
  const m = useMarketTx(onConfirmed);
  const reason = !isConnected
    ? t('marketplace.reasons.connect')
    : !isCorrectChain
      ? t('marketplace.reasons.wrongNetwork')
      : activated !== true
        ? t('marketplace.reasons.notActivated')
        : paused === true
          ? t('marketplace.reasons.paused')
          : m.busy
            ? t('marketplace.reasons.pending')
            : null;
  return (
    <div className="mt-4">
      <MarketButton
        label={t('marketplace.myNfts.cancelButton')}
        reason={reason}
        onClick={() =>
          m.submit(() => {
            if (market) {
              m.tx.writeContract({
                address: market,
                abi: CONTRACT_ABIS.Marketplace,
                functionName: 'cancel',
                args: [BigInt(tokenId)],
              });
            }
          })
        }
      />
      <TxBlock m={m} />
      <ReasonLine reason={reason} />
    </div>
  );
}

const OFFER_DURATIONS_DAYS = [1, 3, 7, 14, 30];

function OfferForm({
  tokenId,
  isSeller,
  activated,
  paused,
  onConfirmed,
}: {
  tokenId: number;
  isSeller: boolean;
  activated: boolean | undefined;
  paused: boolean | undefined;
  onConfirmed: () => void;
}) {
  const { t } = useLanguage();
  const { isConnected, isCorrectChain } = useChainGate();
  const market = marketAddress();
  const [amountInput, setAmountInput] = useState('');
  const [days, setDays] = useState(7);
  const amount = parseBnbInput(amountInput);
  const m = useMarketTx(onConfirmed);
  const reason = !isConnected
    ? t('marketplace.reasons.connect')
    : !isCorrectChain
      ? t('marketplace.reasons.wrongNetwork')
      : activated !== true
        ? t('marketplace.reasons.notActivated')
        : paused === true
          ? t('marketplace.reasons.paused')
          : isSeller
            ? t('marketplace.reasons.yourListing')
            : amount === undefined
              ? t('marketplace.reasons.invalidAmount')
              : m.busy
                ? t('marketplace.reasons.pending')
                : null;
  return (
    <div className="mt-6 border-t border-line pt-6">
      <h4 className="text-lg">{t('marketplace.offers.makeHeading')}</h4>
      <label className="mt-3 block text-sm text-muted">
        {t('marketplace.offers.amountLabel')}
        <input
          type="text"
          inputMode="decimal"
          value={amountInput}
          onChange={(e) => setAmountInput(e.target.value)}
          placeholder={t('marketplace.offers.amountPlaceholder')}
          className="mt-2 w-full rounded-[4px] border border-line bg-ink px-4 py-3 font-mono text-sm text-platinum-bright outline-none focus:border-gold"
        />
      </label>
      <label className="mt-3 block text-sm text-muted">
        {t('marketplace.offers.durationLabel')}
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="mt-2 w-full rounded-[4px] border border-line bg-ink px-4 py-3 text-sm text-platinum-bright outline-none focus:border-gold"
        >
          {OFFER_DURATIONS_DAYS.map((d) => (
            <option key={d} value={d}>
              {t('marketplace.offers.durationDays', { days: d })}
            </option>
          ))}
        </select>
      </label>
      <div className="mt-4">
        <MarketButton
          label={t('marketplace.offers.makeButton', {
            amount: amount === undefined ? '—' : formatBnb(amount),
          })}
          reason={reason}
          onClick={() =>
            m.submit(() => {
              if (market && amount !== undefined) {
                m.tx.writeContract({
                  address: market,
                  abi: CONTRACT_ABIS.Marketplace,
                  functionName: 'makeOffer',
                  args: [BigInt(tokenId), BigInt(days * 86400)],
                  value: amount,
                });
              }
            })
          }
        />
        <TxBlock m={m} />
        <ReasonLine reason={reason} />
      </div>
      <p className="text-xs text-muted">
        {t('marketplace.offers.escrowNote')}
      </p>
      <p className="mt-1 text-xs text-muted">Token #{tokenId}</p>
    </div>
  );
}

function OfferRow({
  tokenId,
  offer,
  isSeller,
  approved,
  activated,
  paused,
  onConfirmed,
  onApproved,
}: {
  tokenId: number;
  offer: MarketplaceOffer;
  isSeller: boolean;
  approved: boolean;
  activated: boolean | undefined;
  paused: boolean | undefined;
  onConfirmed: () => void;
  onApproved: () => void;
}) {
  const { t, lang } = useLanguage();
  const { address } = useAccount();
  const { isConnected, isCorrectChain } = useChainGate();
  const market = marketAddress();
  // Expiry is time-dependent: read the clock into state (ticking every
  // 30 s) instead of calling Date.now() during render, which the
  // react-hooks/purity rule forbids and which would go stale.
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const id = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 30_000);
    return () => clearInterval(id);
  }, []);
  const expired = offer.expiresAt > 0n && offer.expiresAt <= BigInt(nowSec);
  const isOfferer =
    address !== undefined &&
    offer.offerer.toLowerCase() === address.toLowerCase();

  const acceptTx = useMarketTx(onConfirmed);
  const acceptReason = !isSeller
    ? null
    : !isConnected
      ? t('marketplace.reasons.connect')
      : !isCorrectChain
        ? t('marketplace.reasons.wrongNetwork')
        : activated !== true
          ? t('marketplace.reasons.notActivated')
          : paused === true
            ? t('marketplace.reasons.paused')
            : expired
              ? t('marketplace.reasons.expired')
              : !approved
                ? t('marketplace.reasons.notApproved')
                : acceptTx.busy
                  ? t('marketplace.reasons.pending')
                  : null;

  const cancelTx = useMarketTx(onConfirmed);
  // cancelOffer is deliberately NOT gated by activation or pause:
  // escrowed funds must always be reclaimable.
  const cancelReason = !isOfferer
    ? null
    : !isConnected
      ? t('marketplace.reasons.connect')
      : !isCorrectChain
        ? t('marketplace.reasons.wrongNetwork')
        : cancelTx.busy
          ? t('marketplace.reasons.pending')
          : null;

  return (
    <div className="rounded-[4px] border border-line bg-ink p-4">
      <dl>
        <DetailRow
          label={t('marketplace.offers.offererLabel')}
          value={shortAddress(offer.offerer)}
        />
        <DetailRow
          label={t('marketplace.offers.amountLabelShort')}
          value={`${formatBnb(offer.amount)} BNB`}
        />
        <DetailRow
          label={t('marketplace.offers.expiresLabel')}
          value={
            expired
              ? `${formatChainDate(offer.expiresAt, lang)} (${t('marketplace.offers.expiredLabel')})`
              : formatChainDate(offer.expiresAt, lang)
          }
        />
      </dl>
      {expired && isOfferer ? (
        <p className="mt-3 text-xs text-muted">
          {t('marketplace.offers.expiredNote')}
        </p>
      ) : null}
      {isSeller ? (
        <div className="mt-4">
          {!approved ? (
            <div className="mb-4">
              <ApproveButton tokenId={tokenId} onConfirmed={onApproved} />
            </div>
          ) : null}
          <MarketButton
            label={t('marketplace.offers.acceptButton')}
            reason={acceptReason}
            onClick={() =>
              acceptTx.submit(() => {
                if (market) {
                  acceptTx.tx.writeContract({
                    address: market,
                    abi: CONTRACT_ABIS.Marketplace,
                    functionName: 'acceptOffer',
                    args: [
                      BigInt(tokenId),
                      offer.offerer as `0x${string}`,
                    ],
                  });
                }
              })
            }
          />
          <TxBlock m={acceptTx} />
          <ReasonLine reason={acceptReason} />
        </div>
      ) : null}
      {isOfferer ? (
        <div className="mt-4">
          <MarketButton
            label={t('marketplace.offers.cancelButton')}
            reason={cancelReason}
            onClick={() =>
              cancelTx.submit(() => {
                if (market) {
                  cancelTx.tx.writeContract({
                    address: market,
                    abi: CONTRACT_ABIS.Marketplace,
                    functionName: 'cancelOffer',
                    args: [BigInt(tokenId)],
                  });
                }
              })
            }
          />
          <TxBlock m={cancelTx} />
          <ReasonLine reason={cancelReason} />
        </div>
      ) : null}
    </div>
  );
}

function ListingCard({
  listing,
  royalty,
  feeBps,
  offers,
  approval,
  activated,
  paused,
  onConfirmed,
  onApproved,
}: {
  listing: MarketplaceListing;
  royalty: MarketplaceRoyalty | undefined;
  feeBps: bigint | undefined;
  offers: MarketplaceOffer[];
  approval: Map<number, boolean>;
  activated: boolean | undefined;
  paused: boolean | undefined;
  onConfirmed: () => void;
  onApproved: () => void;
}) {
  const { t } = useLanguage();
  const { address } = useAccount();
  const fee = feeFor(listing.price, feeBps);
  const proceeds =
    fee !== undefined && royalty !== undefined
      ? listing.price - fee - royalty.amount
      : undefined;
  const tokenOffers = offers.filter((o) => o.tokenId === listing.tokenId);
  const isSeller =
    address !== undefined &&
    listing.seller.toLowerCase() === address.toLowerCase();
  return (
    <div className="flex flex-col rounded-[4px] border border-line bg-panel p-6 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h3 className="text-2xl">
          {t('marketplace.listings.tokenLabel')} #{listing.tokenId}
        </h3>
        <p className="font-mono text-xl text-gold-bright">
          {formatBnb(listing.price)} BNB
        </p>
      </div>
      <dl className="mt-4">
        <DetailRow
          label={t('marketplace.listings.sellerLabel')}
          value={shortAddress(listing.seller)}
        />
        <DetailRow
          label={t('marketplace.listings.feeLabel')}
          value={
            fee === undefined ? '—' : `${formatBnb(fee)} BNB`
          }
        />
        <DetailRow
          label={t('marketplace.listings.royaltyLabel')}
          value={
            royalty === undefined
              ? '—'
              : `${formatBnb(royalty.amount)} BNB`
          }
        />
        <DetailRow
          label={t('marketplace.listings.proceedsLabel')}
          value={
            proceeds === undefined
              ? '—'
              : `${formatBnb(proceeds)} BNB`
          }
        />
      </dl>
      {isSeller ? (
        <p className="mt-3 text-xs font-bold uppercase tracking-[0.18em] text-gold">
          {t('marketplace.listings.yourListing')}
        </p>
      ) : null}
      <BuyButton
        listing={listing}
        activated={activated}
        paused={paused}
        onConfirmed={onConfirmed}
      />
      <OfferForm
        tokenId={listing.tokenId}
        isSeller={isSeller}
        activated={activated}
        paused={paused}
        onConfirmed={onConfirmed}
      />
      <div className="mt-6">
        <h4 className="text-lg">
          {t('marketplace.offers.incomingHeading')}
        </h4>
        {tokenOffers.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            {t('marketplace.offers.none')}
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {tokenOffers.map((o) => (
              <OfferRow
                key={`${o.tokenId}:${o.offerer}`}
                tokenId={listing.tokenId}
                offer={o}
                isSeller={isSeller}
                approved={approval.get(listing.tokenId) === true}
                activated={activated}
                paused={paused}
                onConfirmed={onConfirmed}
                onApproved={onApproved}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MyNftCard({
  tokenId,
  listing,
  approved,
  activated,
  paused,
  onConfirmed,
  onApproved,
}: {
  tokenId: number;
  listing: MarketplaceListing | undefined;
  approved: boolean;
  activated: boolean | undefined;
  paused: boolean | undefined;
  onConfirmed: () => void;
  onApproved: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col rounded-[4px] border border-line bg-panel p-6 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h3 className="text-2xl">
          {t('marketplace.listings.tokenLabel')} #{tokenId}
        </h3>
        {listing ? (
          <p className="font-mono text-xl text-gold-bright">
            {formatBnb(listing.price)} BNB
          </p>
        ) : null}
      </div>
      {listing ? (
        <div>
          <p className="mt-3 text-sm text-muted">
            {t('marketplace.myNfts.listedNote')}
          </p>
          <dl className="mt-4">
            <DetailRow
              label={t('marketplace.myNfts.listedLabel')}
              value={`${formatBnb(listing.price)} BNB`}
            />
          </dl>
          <UpdatePriceForm
            tokenId={tokenId}
            currentPrice={listing.price}
            activated={activated}
            paused={paused}
            onConfirmed={onConfirmed}
          />
          <CancelListingButton
            tokenId={tokenId}
            activated={activated}
            paused={paused}
            onConfirmed={onConfirmed}
          />
        </div>
      ) : (
        <ListForm
          tokenId={tokenId}
          approved={approved}
          activated={activated}
          paused={paused}
          onConfirmed={onConfirmed}
          onApproved={onApproved}
        />
      )}
    </div>
  );
}

/**
 * The seller's pending withdrawal balance (pull pattern, F6). Sale
 * proceeds and cancelled-offer refunds are credited to
 * pendingWithdrawals instead of being pushed, and the seller withdraws
 * them with withdraw(). withdraw() is not gated by the activation gate
 * or the pause, so the button needs no activated/paused reason. Against
 * the deployed v5 Marketplace the read reverts (v5 has no
 * pendingWithdrawals): the balance renders "—" with a note that this
 * needs a redeploy, and the button stays disabled. That note shows
 * ONLY for a genuine contract revert (isPredeploy): an RPC/transport
 * failure shows a generic "could not load" note instead (isLoadError),
 * and on the wrong network the read does not run at all, so the
 * wrong-network reason is what the button shows. Both flags come from
 * the read result alone, so after a redeploy the note disappears on
 * its own, with no code change.
 */
function PendingBalanceSection({ onConfirmed }: { onConfirmed: () => void }) {
  const { t } = useLanguage();
  const { isConnected, isCorrectChain } = useChainGate();
  const market = marketAddress();
  const pending = useMarketplacePendingBalance();
  const m = useMarketTx(() => {
    pending.refetch();
    onConfirmed();
  });
  const balance = pending.data;
  const reason = !isConnected
    ? t('marketplace.reasons.connect')
    : !isCorrectChain
      ? t('marketplace.reasons.wrongNetwork')
      : pending.isPredeploy
        ? t('marketplace.reasons.pendingUnavailable')
        : pending.isLoadError
          ? t('marketplace.reasons.pendingLoadError')
          : m.busy
            ? t('marketplace.reasons.pending')
            : balance === undefined || balance === 0n
              ? t('marketplace.reasons.noPendingBalance')
              : null;
  const label =
    balance !== undefined && balance > 0n
      ? t('marketplace.pending.withdrawButton', {
          amount: formatBnb(balance),
        })
      : t('marketplace.pending.withdrawButtonPlain');
  return (
    <div className="mt-14">
      <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
        <h2 className="text-2xl sm:text-3xl">
          {t('marketplace.pending.title')}
        </h2>
      </div>
      {!isConnected ? (
        <p className="mt-8 text-sm text-muted">
          {t('marketplace.pending.connect')}
        </p>
      ) : (
        <div className="mt-8">
          <dl>
            <DetailRow
              label={t('marketplace.pending.balanceLabel')}
              value={
                pending.isError
                  ? '—'
                  : `${formatBnb(balance)} BNB`
              }
            />
          </dl>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">
            {t('marketplace.pending.note')}
          </p>
          {pending.isPredeploy ? (
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
              {t('marketplace.pending.predeployNote')}
            </p>
          ) : null}
          {pending.isLoadError ? (
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
              {t('marketplace.pending.loadErrorNote')}
            </p>
          ) : null}
          <div className="mt-6 max-w-md">
            <MarketButton
              label={label}
              reason={reason}
              onClick={() =>
                m.submit(() => {
                  if (market) {
                    m.tx.writeContract({
                      address: market,
                      abi: CONTRACT_ABIS.Marketplace,
                      functionName: 'withdraw',
                      args: [],
                    });
                  }
                })
              }
            />
            <TxBlock m={m} />
            <ReasonLine reason={reason} />
          </div>
        </div>
      )}
    </div>
  );
}

export function MarketplacePage() {
  const { t } = useLanguage();
  const { address, isConnected } = useAccount();
  const live = useMarketplaceLive();
  const listings = useMarketplaceListings();
  const offers = useMarketplaceOffers();
  const royalties = useMarketplaceRoyalties(listings.listings);
  const owned = useOwnedGenesisTokens();
  const approval = useNftMarketplaceApproval(owned.tokenIds);

  const refetchAll = () => {
    live.refetchAll();
    listings.refetch();
    offers.refetch();
    owned.refetch();
    approval.refetch();
  };

  const activated = live.activated.data;
  const paused = live.paused.data;
  const feeBps = live.feeBps.data;
  const boolText = (v: boolean | undefined): string =>
    v === undefined
      ? '—'
      : v
        ? t('marketplace.state.yes')
        : t('marketplace.state.no');
  const feeText =
    feeBps === undefined ? '—' : `${Number(feeBps) / 100}%`;
  const myAddress = address?.toLowerCase();
  const myListings = useMemo(
    () =>
      new Map(
        (listings.listings ?? [])
          .filter((l) => myAddress !== undefined && l.seller.toLowerCase() === myAddress)
          .map((l) => [l.tokenId, l]),
      ),
    [listings.listings, myAddress],
  );

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('marketplace.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('marketplace.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 22</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('marketplace.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('marketplace.hero.titleAfter')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('marketplace.hero.intro')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Live marketplace state */}
        <div className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('marketplace.state.title')}</h2>
          <dl className="mt-6">
            <DetailRow
              label={t('marketplace.state.activatedLabel')}
              value={boolText(activated)}
            />
            <DetailRow
              label={t('marketplace.state.mintClosedLabel')}
              value={boolText(live.mintClosed.data)}
            />
            <DetailRow
              label={t('marketplace.state.presaleClosedLabel')}
              value={boolText(live.presaleClosed.data)}
            />
            <DetailRow
              label={t('marketplace.state.pausedLabel')}
              value={boolText(paused)}
            />
            <DetailRow
              label={t('marketplace.state.feeLabel')}
              value={feeText}
            />
            <DetailRow
              label={t('marketplace.state.feeRecipientLabel')}
              value={shortAddress(live.feeRecipient.data)}
            />
            <DetailRow
              label={t('marketplace.state.ownerLabel')}
              value={shortAddress(live.owner.data)}
            />
          </dl>
          <p className="mt-4 text-xs text-muted">
            {t('marketplace.state.note')}
          </p>
        </div>

        {/* Activation gate */}
        {activated !== true ? (
          <div className="mt-14 rounded-[4px] border border-gold-bright/40 bg-gold-bright/10 p-6 sm:p-8">
            <h2 className="text-2xl sm:text-3xl">{t('marketplace.gate.title')}</h2>
            <p className="mt-3 text-lg font-semibold text-gold-bright">
              {t('marketplace.gate.launchDate')}
            </p>
            <p className="mt-3 max-w-3xl leading-relaxed text-muted">
              {t('marketplace.gate.body')}
            </p>
            <h3 className="mt-6 text-lg">
              {t('marketplace.gate.stepsTitle')}
            </h3>
            <dl className="mt-3">
              <DetailRow
                label={t('marketplace.gate.stepMint')}
                value={
                  live.mintClosed.data === undefined
                    ? '—'
                    : live.mintClosed.data
                      ? t('marketplace.gate.done')
                      : t('marketplace.gate.pending')
                }
              />
              <DetailRow
                label={t('marketplace.gate.stepPresale')}
                value={
                  live.presaleClosed.data === undefined
                    ? '—'
                    : live.presaleClosed.data
                      ? t('marketplace.gate.done')
                      : t('marketplace.gate.pending')
                }
              />
              <DetailRow
                label={t('marketplace.gate.stepActivated')}
                value={
                  activated === undefined
                    ? '—'
                    : activated
                      ? t('marketplace.gate.done')
                      : t('marketplace.gate.pending')
                }
              />
            </dl>
            <p className="mt-4 text-sm text-muted">
              {t('marketplace.gate.ownerNote')}
            </p>
          </div>
        ) : null}

        {/* Browse listings */}
        <div className="mt-14">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('marketplace.listings.title')}</h2>
          </div>
          {listings.isLoading && listings.listings === undefined ? (
            <p className="mt-8 text-sm text-muted">
              {t('marketplace.listings.loading')}
            </p>
          ) : listings.isError ? (
            <div className="mt-8">
              <p className="text-sm text-red-300">
                {t('marketplace.listings.error')}
              </p>
              <button
                type="button"
                onClick={() => listings.refetch()}
                className="mt-4 rounded-full border border-line bg-surface px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider transition hover:text-white"
              >
                {t('marketplace.listings.retry')}
              </button>
            </div>
          ) : (listings.listings ?? []).length === 0 ? (
            <div className="mt-8">
              <p className="text-sm text-muted">
                {t('marketplace.listings.empty')}
              </p>
              {activated !== true ? (
                <p className="mt-2 text-sm text-muted">
                  {t('marketplace.listings.emptyGate')}
                </p>
              ) : null}
            </div>
          ) : (
            <div>
              <p className="mt-8 max-w-3xl text-sm leading-relaxed text-muted">
                {t('marketplace.listings.howBody')}
              </p>
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                {(listings.listings ?? []).map((l) => (
                  <ListingCard
                    key={l.tokenId}
                    listing={l}
                    royalty={royalties.royalties.get(l.tokenId)}
                    feeBps={feeBps}
                    offers={offers.offers ?? []}
                    approval={approval.approved}
                    activated={activated}
                    paused={paused}
                    onConfirmed={refetchAll}
                    onApproved={() => approval.refetch()}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Your NFTs */}
        <div className="mt-14">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('marketplace.myNfts.title')}</h2>
          </div>
          {!isConnected ? (
            <p className="mt-8 text-sm text-muted">
              {t('marketplace.myNfts.connect')}
            </p>
          ) : owned.isLoading && owned.tokenIds === undefined ? (
            <p className="mt-8 text-sm text-muted">
              {t('marketplace.myNfts.loading')}
            </p>
          ) : owned.isError ? (
            <p className="mt-8 text-sm text-red-300">
              {t('marketplace.myNfts.error')}
            </p>
          ) : (owned.tokenIds ?? []).length === 0 ? (
            <p className="mt-8 text-sm text-muted">
              {t('marketplace.myNfts.none')}
            </p>
          ) : (
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {(owned.tokenIds ?? []).map((id) => (
                <MyNftCard
                  key={id}
                  tokenId={id}
                  listing={myListings.get(id)}
                  approved={approval.approved.get(id) === true}
                  activated={activated}
                  paused={paused}
                  onConfirmed={refetchAll}
                  onApproved={() => approval.refetch()}
                />
              ))}
            </div>
          )}
        </div>

        {/* Your pending balance (pull payments) */}
        <PendingBalanceSection onConfirmed={refetchAll} />

        {/* How trading works */}
        <div className="mt-14 rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('marketplace.how.title')}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted">
            {t('marketplace.how.body')}
          </p>
          <h3 className="mt-6 text-lg">
            {t('marketplace.listings.howTitle')}
          </h3>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted">
            {t('marketplace.listings.howBody')}
          </p>
        </div>
      </div>
    </div>
  );
}
