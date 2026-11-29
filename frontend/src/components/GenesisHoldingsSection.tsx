import { useEffect, useMemo, useState } from 'react';
import { useAccount } from 'wagmi';
import { useLanguage } from '../i18n';
import { GENESIS_CONTRACTS_DEPLOYED } from '../config/contracts';
import { BSC_TESTNET_EXPLORER } from '../config/wagmi';
import { useOwnedGenesisTokens, useTokenClaimStates } from '../hooks/useLiveChain';
import { LiveReadError } from './LiveReadError';
import {
  GenesisNotDeployedCard,
  GenesisSectionHeader,
  GenesisStatRow,
} from './GenesisSections';

function shortAddress(value: string): string {
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

/**
 * Artwork URL derived from a tokenURI without fetching metadata:
 * metadata lives at <base>/metadata/<id>.json, artwork at
 * <base>/images/<id>.jpg. Used as the fallback when the metadata
 * fetch fails, so the thumbnail still shows.
 */
function artworkUrlFromTokenURI(tokenURI: string): string | undefined {
  if (!tokenURI.includes('/metadata/') || !tokenURI.endsWith('.json')) {
    return undefined;
  }
  return tokenURI.replace('/metadata/', '/images/').replace(/\.json$/, '.jpg');
}

/**
 * Artwork thumbnail for one owned token. Fetches the token metadata
 * JSON from the on-chain tokenURI and renders its image field; falls
 * back to the derived artwork URL when the fetch fails. Shows a
 * gold "A" placeholder while loading or when no artwork resolves.
 */
function TokenArtwork({
  tokenURI,
  tokenId,
}: {
  tokenURI: string | undefined;
  tokenId: number;
}) {
  const [src, setSrc] = useState<string | undefined>(undefined);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!tokenURI) return;
    let cancelled = false;
    fetch(tokenURI)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((meta: unknown) => {
        if (cancelled) return;
        const image =
          meta !== null && typeof meta === 'object' && typeof (meta as { image?: unknown }).image === 'string'
            ? (meta as { image: string }).image
            : undefined;
        setSrc(image ?? artworkUrlFromTokenURI(tokenURI));
      })
      .catch(() => {
        if (cancelled) return;
        setSrc(artworkUrlFromTokenURI(tokenURI));
      });
    return () => {
      cancelled = true;
    };
  }, [tokenURI]);

  if (!src || failed) {
    return (
      <span
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[4px] border border-line bg-panel font-display text-xl font-black text-gold"
        aria-label={`Artwork for token ${tokenId} unavailable`}
      >
        A
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={`AETHRION NFT #${tokenId}`}
      width={64}
      height={64}
      loading="lazy"
      className="h-16 w-16 shrink-0 rounded-[4px] border border-line object-cover"
      onError={() => setFailed(true)}
    />
  );
}

/**
 * Genesis holdings section on the Dashboard page: the connected
 * wallet's Genesis Passes (with IDs and used/unused claim state) and
 * Standard NFTs, unused and used claim counts, presale eligibility,
 * and transfer history from Transfer events. All values come from
 * the chain; while the Genesis contracts are not deployed the
 * section shows "—" and the not-deployed card.
 */
export function GenesisHoldingsSection() {
  const { t } = useLanguage();
  const { isConnected } = useAccount();
  const owned = useOwnedGenesisTokens();
  const claimStates = useTokenClaimStates(owned.tokenIds);

  const loaded = owned.tokenIds !== undefined && !claimStates.isLoading;
  const states = claimStates.states;
  const genesisPasses = useMemo(
    () => states.filter((s) => s.isGenesis === true),
    [states],
  );
  const standardNfts = useMemo(
    () => states.filter((s) => s.isGenesis === false),
    [states],
  );
  const unusedClaims = useMemo(
    () => genesisPasses.filter((s) => s.consumed !== true).length,
    [genesisPasses],
  );
  const usedClaims = useMemo(
    () => genesisPasses.filter((s) => s.consumed === true).length,
    [genesisPasses],
  );

  const transfers = useMemo(() => {
    const all = [...(owned.transfers ?? [])];
    all.sort((a, b) => Number(b.blockNumber - a.blockNumber) || b.logIndex - a.logIndex);
    return all;
  }, [owned.transfers]);

  const countValue = (n: number | undefined): string =>
    n === undefined ? '—' : n.toLocaleString();

  return (
    <section className="mt-20" aria-label={t('dashboard.genesis.title')}>
      <GenesisSectionHeader
        title={t('dashboard.genesis.title')}
        subtitle={t('dashboard.genesis.subtitle')}
        intro={t('dashboard.genesis.intro')}
      />

      {!GENESIS_CONTRACTS_DEPLOYED ? (
        <div className="mt-10">
          <GenesisNotDeployedCard
            title={t('dashboard.genesis.notDeployed.title')}
            body={t('dashboard.genesis.notDeployed.body')}
          />
        </div>
      ) : null}

      <GenesisStatRow
        items={[
          {
            label: t('dashboard.genesis.genesisPassesLabel'),
            value: loaded ? countValue(genesisPasses.length) : '—',
            sub: t('dashboard.genesis.subtitle'),
          },
          {
            label: t('dashboard.genesis.standardLabel'),
            value: loaded ? countValue(standardNfts.length) : '—',
            sub: t('dashboard.genesis.subtitle'),
          },
          {
            label: t('dashboard.genesis.unusedClaimsLabel'),
            value: loaded ? countValue(unusedClaims) : '—',
            sub: t('dashboard.genesis.subtitle'),
          },
          {
            label: t('dashboard.genesis.usedClaimsLabel'),
            value: loaded ? countValue(usedClaims) : '—',
            sub: t('dashboard.genesis.subtitle'),
          },
        ]}
      />

      {!isConnected ? (
        <p className="mt-10 text-base leading-relaxed text-muted">
          {t('dashboard.genesis.notConnected')}
        </p>
      ) : owned.isError ? (
        <LiveReadError onRetry={owned.refetch} />
      ) : !loaded ? (
        <p className="mt-10 text-base leading-relaxed text-muted">
          {t('dashboard.genesis.loading')}
        </p>
      ) : genesisPasses.length === 0 && standardNfts.length === 0 ? (
        <p className="mt-10 text-base leading-relaxed text-muted">
          {t('dashboard.genesis.none')}
        </p>
      ) : (
        <>
          <p className="mt-10 text-base leading-relaxed text-platinum">
            {unusedClaims > 0
              ? t('dashboard.genesis.eligible')
              : t('dashboard.genesis.notEligible')}
          </p>
          <div className="mt-4">
            {states.map((s) => (
              <div
                key={s.tokenId}
                className="flex flex-wrap items-center gap-4 border-b border-line/60 py-3 text-sm last:border-0"
              >
                <TokenArtwork tokenURI={s.tokenURI} tokenId={s.tokenId} />
                <span className="min-w-0 flex-1 text-platinum">
                  #{s.tokenId}{' '}
                  <span className="text-muted">
                    {s.isGenesis === true
                      ? t('dashboard.genesis.genesisPassesLabel')
                      : t('dashboard.genesis.standardLabel')}
                  </span>
                </span>
                <span className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-gold">
                  {s.isGenesis === true
                    ? s.consumed === true
                      ? s.released === true
                        ? t('dashboard.genesis.tokenReleased')
                        : t('dashboard.genesis.tokenUsed')
                      : t('dashboard.genesis.tokenUnused')
                    : '—'}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Transfer history */}
      <div className="mt-14">
        <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
          <h3 className="text-2xl sm:text-3xl">{t('dashboard.genesis.transfers.title')}</h3>
        </div>
        {!isConnected || !GENESIS_CONTRACTS_DEPLOYED ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('dashboard.genesis.transfers.empty')}
          </p>
        ) : owned.isLoading ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('dashboard.genesis.transfers.loading')}
          </p>
        ) : transfers.length === 0 ? (
          <p className="mt-6 text-base leading-relaxed text-muted">
            {t('dashboard.genesis.transfers.empty')}
          </p>
        ) : (
          <div className="mt-4">
            {transfers.map((log) => {
              const from = (log.args.from as string) ?? '';
              const to = (log.args.to as string) ?? '';
              const tokenId = log.args.tokenId as bigint | undefined;
              return (
                <div
                  key={`${log.transactionHash}-${log.logIndex}`}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line/60 py-3 text-sm last:border-0"
                >
                  <span className="text-platinum">
                    {t('dashboard.genesis.transfers.token')} #
                    {tokenId === undefined ? '—' : tokenId.toString()}{' '}
                    <span className="font-mono text-xs text-muted">
                      {shortAddress(from)} → {shortAddress(to)}
                    </span>
                  </span>
                  <span className="font-mono text-xs text-muted">
                    {t('dashboard.genesis.transfers.block')} {log.blockNumber.toString()} ·{' '}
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
    </section>
  );
}
