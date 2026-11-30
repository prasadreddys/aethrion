import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount, useBalance } from 'wagmi';
import { NotDeployed } from '../components/ui';
import { useLanguage } from '../i18n';
import {
  formatBnb,
  formatTokenAmount,
  useGenesisMintLive,
  useGenesisPresaleLive,
  useGenesisTokenBalance,
  useOwnedGenesisTokens,
  useReferralLive,
} from '../hooks/useLiveChain';
import { bscTestnet } from 'wagmi/chains';
import { GenesisHoldingsSection } from '../components/GenesisHoldingsSection';
import { LiveReadError } from '../components/LiveReadError';
import { GenesisStatRow, genesisValue } from '../components/GenesisSections';

// Civilization Achievements: each unlocks only when its named event is
// verified on-chain. Before launch every achievement is LOCKED — none is
// shown as earned, and no holder or date is invented. The unlock
// conditions in the dictionary are the exact on-chain events that will be
// checked after deployment; the check itself does not exist yet because the
// contracts are not deployed. The list lives in the i18n dictionary
// (dict.dashboard.achievements) so names and conditions translate.

const FILTERS = ['All', 'Minting', 'Holding', 'Presale', 'Trading'] as const;
type Filter = (typeof FILTERS)[number];

const UNLOCKED_COUNT = 0;

function RecordRow({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line/60 py-2.5 text-sm last:border-0">
      <span className="text-muted">{label}</span>
      <span className="text-right">
        <span className="font-semibold text-platinum-bright">{value}</span>
        {note ? <span className="block text-xs text-muted">{note}</span> : null}
      </span>
    </div>
  );
}

function ProgressRing({ unlocked, total }: { unlocked: number; total: number }) {
  const { t } = useLanguage();
  const r = 52;
  const c = 2 * Math.PI * r;
  const filled = (unlocked / total) * c;
  return (
    <div
      className="relative h-[140px] w-[140px] shrink-0"
      role="img"
      aria-label={t('dashboard.progress.ariaLabel', { unlocked, total })}
    >
      <svg width="140" height="140" viewBox="0 0 140 140" aria-hidden="true">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#23272f" strokeWidth="10" />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="#d4af37"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - filled}
          transform="rotate(-90 70 70)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="font-display text-4xl font-black text-platinum-bright">
          {unlocked}
          <span className="text-2xl text-muted"> / {total}</span>
        </p>
        <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
          {t('dashboard.progress.unlockedLabel')}
        </p>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { t, dict } = useLanguage();
  const { address, isConnected } = useAccount();
  const { data: balance, isError: balanceError } = useBalance({
    address,
    chainId: bscTestnet.id,
    query: { enabled: isConnected },
  });
  // Per-wallet Genesis mint counts read live from the Genesis NFT
  // contract: freeClaimed is a count (0 or 1), mintedPerWallet is the
  // combined free-plus-paid count against the 25-per-wallet cap.
  // The $AETHR balance is read live from the Genesis token contract
  // (balanceOf) by useGenesisTokenBalance.
  const genesisMint = useGenesisMintLive();
  const genesisToken = useGenesisTokenBalance();
  const aethrionValue =
    genesisToken.balance.data === undefined
      ? '—'
      : `${formatTokenAmount(genesisToken.balance.data)} $AETHR`;
  const freeMintValue =
    genesisMint.freeClaimed.data === undefined
      ? '—'
      : genesisMint.freeClaimed.data > 0n
        ? '1'
        : '0';
  const mintedValue =
    genesisMint.mintedPerWallet.data === undefined
      ? '—'
      : genesisMint.mintedPerWallet.data.toString();
  // Per-wallet Genesis presale state, read live from the Genesis
  // Presale contract.
  const genesisPresale = useGenesisPresaleLive();
  const reservedValue =
    genesisPresale.reservedTokens.data === undefined
      ? '—'
      : `${formatTokenAmount(genesisPresale.reservedTokens.data)} $AETHR`;
  const releasedValue =
    genesisPresale.releasedTokens.data === undefined
      ? '—'
      : `${formatTokenAmount(genesisPresale.releasedTokens.data)} $AETHR`;
  // Identity status, read live from the same Transfer-log ownership
  // the holdings section uses: verified while the wallet owns at
  // least one Genesis NFT, none held when the list loads empty, and
  // "not verified yet" only while the logs are still loading.
  const ownedTokens = useOwnedGenesisTokens();
  const identityStatus =
    ownedTokens.tokenIds === undefined
      ? t('dashboard.identity.statusValue')
      : ownedTokens.tokenIds.length > 0
        ? t('dashboard.identity.statusVerified')
        : t('dashboard.identity.statusNone');
  const [filter, setFilter] = useState<Filter>('All');
  // Referrals summary, read live from the ReferralManager: link,
  // count, lifetime earnings and withdrawable commission. Withdraw
  // and history live on the Referrals page.
  const referralLive = useReferralLive();
  const referralLiveError =
    referralLive.withdrawable.isError ||
    referralLive.totalEarned.isError ||
    referralLive.referralCount.isError;
  const referralLink =
    address !== undefined ? `${window.location.origin}/presale?ref=${address}` : undefined;
  const [copied, setCopied] = useState(false);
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

  const achievements = dict.dashboard.achievements.list;
  const visibleAchievements =
    filter === 'All' ? achievements : achievements.filter((a) => a.group === filter);
  const countFor = (f: Filter) =>
    f === 'All' ? achievements.length : achievements.filter((a) => a.group === f).length;

  return (
    <div>
      {/* Museum header — same language as the Marketplace and Mint pages */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('dashboard.crestAlt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('dashboard.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">{t('dashboard.hero.deckLabel')}</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('dashboard.hero.titlePrefix')} <span className="text-gradient">{t('dashboard.hero.titleAccent')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('dashboard.hero.intro')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        <NotDeployed title={t('common.deployedTitle')}>
          <p>{t('dashboard.notDeployedBody')}</p>
        </NotDeployed>

        {/* Command deck */}
        <div className="mt-8 rounded-[4px] border border-line bg-panel">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-8">
            <p className="font-display text-sm font-extrabold uppercase tracking-[0.22em] text-platinum-bright">
              {t('dashboard.deck.title')}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs text-muted">{t('dashboard.deck.network')}</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/60 bg-gold/10 px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-platinum-bright">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-gold" />
                {t('dashboard.deck.awaitingDeployment')}
              </span>
            </div>
          </div>

          <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-3">
            {/* Progress ring */}
            <div className="rounded-[4px] border border-line bg-surface p-6">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
                {t('dashboard.progress.title')}
              </p>
              <div className="mt-5 flex flex-col items-center gap-4 text-center">
                <ProgressRing unlocked={UNLOCKED_COUNT} total={achievements.length} />
                <p className="text-sm leading-relaxed text-muted">
                  {t('dashboard.progress.empty')}
                </p>
              </div>
            </div>

            {/* Identity credential */}
            <div className="rounded-[4px] border border-line bg-surface p-6">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
                {t('dashboard.identity.title')}
              </p>
              {isConnected ? (
                <div className="mt-4">
                  <div className="flex items-center gap-4">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-gold bg-gold/15 font-display text-xl font-black text-gold">
                      A
                    </span>
                    <div className="min-w-0">
                      <p className="font-display font-extrabold">{t('dashboard.identity.genesisHolder')}</p>
                      <p className="break-all font-mono text-xs text-muted">{address}</p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <RecordRow label={t('dashboard.identity.networkLabel')} value={t('dashboard.identity.networkValue')} />
                    <RecordRow label={t('dashboard.identity.statusLabel')} value={identityStatus} note={t('dashboard.identity.statusNote')} />
                    <RecordRow label={t('dashboard.identity.freeMintLabel')} value={freeMintValue} note={t('dashboard.wallet.liveReadNote')} />
                    <RecordRow label={t('dashboard.identity.paidMintsLabel')} value={mintedValue} note={t('dashboard.wallet.liveReadNote')} />
                  </div>
                </div>
              ) : (
                <div className="mt-4">
                  <div className="flex items-center gap-4">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-line bg-panel font-display text-xl font-black text-muted">
                      ?
                    </span>
                    <div>
                      <p className="font-display font-extrabold">{t('dashboard.identity.noIdentity')}</p>
                      <p className="text-sm text-muted">{t('dashboard.identity.connectPrompt')}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm text-muted">
                    {t('dashboard.identity.identityNote')}
                  </p>
                </div>
              )}
            </div>

            {/* Integrated wallet */}
            <div className="rounded-[4px] border border-line bg-surface p-6">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
                {t('dashboard.wallet.title')}
              </p>
              {isConnected ? (
                <div className="mt-4">
                  <RecordRow
                    label={t('dashboard.wallet.bnbLabel')}
                    value={
                      balanceError
                        ? t('dashboard.wallet.balanceError')
                        : balance
                          ? `${formatBnb(balance.value)} ${balance.symbol}`
                          : t('dashboard.wallet.loading')
                    }
                    note={t('dashboard.wallet.liveReadNote')}
                  />
                  <RecordRow
                    label={t('dashboard.wallet.aethrionLabel')}
                    value={genesisToken.balance.isError ? t('dashboard.wallet.balanceError') : aethrionValue}
                    note={t('dashboard.wallet.liveReadNote')}
                  />
                  <RecordRow label={t('dashboard.wallet.presaleReservedLabel')} value={reservedValue} note={t('dashboard.wallet.liveReadNote')} />
                  <RecordRow label={t('dashboard.wallet.presaleReleasedLabel')} value={releasedValue} note={t('dashboard.wallet.liveReadNote')} />
                  <RecordRow label={t('dashboard.wallet.networkLabel')} value={t('dashboard.wallet.networkValue')} note={t('dashboard.wallet.targetNetwork')} />
                </div>
              ) : (
                <p className="mt-4 text-sm text-muted">
                  {t('dashboard.wallet.notConnected')}
                </p>
              )}
            </div>
          </div>

          {/* Living record — hairline index row */}
          <div className="grid gap-px border-t border-line bg-line lg:grid-cols-2">
            <div className="bg-surface p-6 sm:p-8">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
                {t('dashboard.holdings.title')}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-muted">
                {t('dashboard.holdings.body')}
              </p>
            </div>
            <div className="bg-surface p-6 sm:p-8">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
                {t('dashboard.history.title')}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-muted">
                {t('dashboard.history.body')}
              </p>
            </div>
          </div>
        </div>

        {/* Referrals summary — live from the ReferralManager */}
        <div className="mt-14 rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('dashboard.referrals.title')}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted">
            {t('dashboard.referrals.intro')}
          </p>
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
            </>
          ) : (
            <p className="mt-6 text-base text-muted">{t('referrals.link.connectFirst')}</p>
          )}
          <GenesisStatRow
            items={[
              {
                label: t('referrals.stats.countLabel'),
                value: genesisValue(referralLive.referralCount.data),
                sub: t('referrals.stats.countSub'),
              },
              {
                label: t('referrals.stats.earnedLabel'),
                value: formatBnb(referralLive.totalEarned.data),
                sub: t('referrals.stats.earnedSub'),
              },
              {
                label: t('referrals.stats.withdrawableLabel'),
                value: formatBnb(referralLive.withdrawable.data),
                sub: t('referrals.stats.withdrawableSub'),
              },
            ]}
          />
          {referralLiveError ? <LiveReadError onRetry={referralLive.refetchAll} /> : null}
          <Link
            to="/referrals"
            className="mt-6 inline-block text-sm font-bold text-gold-bright hover:underline"
          >
            {t('dashboard.referrals.viewAll')} →
          </Link>
        </div>

        {/* Achievement wall — filterable */}
        <div className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
            <div>
              <p className="eyebrow">{t('dashboard.achievements.eyebrow')}</p>
              <h2 className="mt-3 text-3xl sm:text-4xl">{t('dashboard.achievements.title')}</h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {t('dashboard.achievements.intro')}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={t('dashboard.achievements.filterLabel')}>
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={`rounded-full border px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] transition ${
                  filter === f
                    ? 'border-gold bg-gold/15 text-platinum-bright'
                    : 'border-line bg-surface text-muted hover:text-platinum'
                }`}
              >
                {dict.dashboard.achievements.filters[f]} · {countFor(f)}
              </button>
            ))}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {visibleAchievements.map((a) => (
              <div
                key={a.name}
                className="rounded-[4px] border border-line bg-panel p-5 sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-extrabold text-platinum-bright">{a.name}</h3>
                  <span className="shrink-0 rounded-full border border-gold/60 bg-gold/10 px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-platinum-bright">
                    {t('common.status.locked')}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted">{a.condition}</p>
                <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-wider text-gold">
                  {t('dashboard.achievements.unlocksWhen')}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">
            {t('dashboard.achievements.showing', {
              shown: visibleAchievements.length,
              total: achievements.length,
            })}
          </p>
        </div>

        {/* Public profile */}
        <div className="mt-14 rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
            {t('dashboard.publicProfile.title')}
          </p>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
            {t('dashboard.publicProfile.body')}
          </p>
        </div>

        {/* Genesis holdings — the new 50,000 collection */}
        <GenesisHoldingsSection />
      </div>
    </div>
  );
}
