import { useAccount } from 'wagmi';
import { PageHeader, NotDeployed } from '../components/ui';
import { GENESIS_CONTRACTS_DEPLOYED, OWNER_ADDRESS } from '../config/contracts';
import { GenesisAdminSection } from '../components/GenesisAdminSection';
import {
  formatBnb,
  formatTokenAmount,
  useGenesisMintLive,
  useGenesisPresaleLive,
} from '../hooks/useLiveChain';
import { useLanguage } from '../i18n';

// Admin gate — config-based, frontend first layer only.
// VITE_ADMIN_ADDRESS is a PUBLIC wallet address from the deployment
// environment (never a secret, key, seed phrase or password). Empty means
// admin access is not configured yet: no wallet is treated as admin.
// This gate decides what the page SHOWS. It is not the enforcement for
// a live admin action — the on-chain enforcement is the contract owner:
// pause calls revert unless the connected wallet is the owner wallet
// (the admin wallet 0xFB92c7612444d69f9C03d1a2bE937D64B21035E8, decision
// D3; ownership transferred to the admin wallet 30 Nov 2026, ADM-1).
// The Genesis pause controls are therefore gated on the owner wallet,
// which is the admin wallet: connecting the admin wallet shows them.
// Ownership is never transferred by this page.
const ADMIN_ADDRESS = (import.meta.env.VITE_ADMIN_ADDRESS ?? '').trim().toLowerCase();
const IS_ADMIN_CONFIGURED = ADMIN_ADDRESS !== '';

export function AdminPage() {
  const { t } = useLanguage();
  const { address, isConnected } = useAccount();
  const isAdminWallet =
    IS_ADMIN_CONFIGURED && isConnected && address?.toLowerCase() === ADMIN_ADDRESS;
  // ADM-1: the pause controls need the OWNER wallet. Ownership moved
  // to the admin wallet (0xFB92…) on 30 Nov 2026, so the admin wallet
  // is the owner and its pause transactions succeed on-chain.
  const isOwnerWallet =
    isConnected && address?.toLowerCase() === OWNER_ADDRESS.toLowerCase();
  // Live status reads from the Genesis contracts. Every row below has a
  // live Genesis read; there is no legacy panel on this page.
  const mintLive = useGenesisMintLive();
  const presaleLive = useGenesisPresaleLive();
  const mintedValue =
    mintLive.totalMinted.data === undefined
      ? '—'
      : mintLive.totalMinted.data.toString();
  const claimsValue =
    presaleLive.totalClaims.data === undefined
      ? '—'
      : presaleLive.totalClaims.data.toString();
  const allocatedValue =
    presaleLive.totalAllocated.data === undefined
      ? '—'
      : `${formatTokenAmount(presaleLive.totalAllocated.data)} $AETHR`;
  const presaleProceedsValue =
    presaleLive.totalRaised.data === undefined
      ? '—'
      : `${formatBnb(presaleLive.totalRaised.data)} BNB`;
  const reserveValue =
    presaleLive.unallocatedReserve.data === undefined
      ? '—'
      : `${formatTokenAmount(presaleLive.unallocatedReserve.data)} $AETHR`;

  return (
    <div>
      <PageHeader
        eyebrow={t('admin.header.eyebrow')}
        title={
          <>
            {t('admin.header.titlePrefix')}{' '}
            <span className="text-gradient">
              {t('admin.header.titleHighlight')}
            </span>
          </>
        }
        intro={t('admin.header.intro')}
      />

      <div className="mx-auto max-w-6xl px-5 pb-16">
        <div className="rounded-[14px] border border-red-500/40 bg-red-500/10 px-5 py-4">
          <p className="font-display text-sm font-extrabold uppercase tracking-[0.18em] text-red-300">
            {t('admin.restricted.title')}
          </p>
          <p className="mt-2 text-sm text-platinum">
            {t('admin.restricted.body')}
          </p>
        </div>

        {!IS_ADMIN_CONFIGURED ? (
          <div className="mt-6 rounded-[14px] border border-amber-500/40 bg-amber-500/10 px-5 py-4">
            <p className="font-display text-sm font-extrabold uppercase tracking-[0.18em] text-amber-300">
              {t('admin.notConfigured.title')}
            </p>
            <p className="mt-2 text-sm text-platinum">
              {t('admin.notConfigured.body')}
            </p>
          </div>
        ) : isAdminWallet ? (
          <div className="mt-6 rounded-[14px] border border-gold/40 bg-gold/10 px-5 py-4">
            <p className="font-display text-sm font-extrabold uppercase tracking-[0.18em] text-gold">
              {t('admin.recognised.title')}
            </p>
            <p className="mt-2 text-sm text-platinum">
              {t('admin.recognised.body')}
            </p>
          </div>
        ) : (
          <div className="mt-6 rounded-[14px] border border-amber-500/40 bg-amber-500/10 px-5 py-4">
            <p className="font-display text-sm font-extrabold uppercase tracking-[0.18em] text-amber-300">
              {t('admin.notAdmin.title')}
            </p>
            <p className="mt-2 text-sm text-platinum">
              {isConnected
                ? t('admin.notAdmin.bodyConnected')
                : t('admin.notAdmin.bodyNotConnected')}
            </p>
          </div>
        )}

        <div className="mt-8">
          <NotDeployed title={t('common.deployedTitle')}>
            <p>{t('admin.notDeployedBody')}</p>
          </NotDeployed>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-[14px] border border-line bg-panel p-6">
            <h2 className="text-xl">{t('admin.session.title')}</h2>
            {isConnected ? (
              <div className="mt-3 space-y-2 text-sm">
                <p>
                  {t('admin.session.connectedWallet')}{' '}
                  <span className="break-all font-mono">{address}</span>
                </p>
                <p className="text-muted">
                  {!IS_ADMIN_CONFIGURED
                    ? t('admin.session.roleNotConfigured')
                    : isAdminWallet
                      ? t('admin.session.roleRecognised')
                      : t('admin.session.roleNotAdmin')}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">
                {t('admin.session.noWallet')}
              </p>
            )}
            <p className="mt-4 text-sm text-muted">
              {t('admin.session.contractsDeployed', {
                value: GENESIS_CONTRACTS_DEPLOYED
                  ? t('admin.session.yes')
                  : t('admin.session.no'),
              })}
            </p>
          </div>

          <div className="rounded-[14px] border border-line bg-panel p-6">
            <h2 className="text-xl">{t('admin.liveStatus.title')}</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between border-b border-line pb-2">
                <dt className="text-muted">{t('admin.liveStatus.minted')}</dt>
                <dd className="font-mono">{mintedValue}</dd>
              </div>
              <div className="flex justify-between border-b border-line pb-2">
                <dt className="text-muted">
                  {t('admin.liveStatus.presaleClaims')}
                </dt>
                <dd className="font-mono">{claimsValue}</dd>
              </div>
              <div className="flex justify-between border-b border-line pb-2">
                <dt className="text-muted">
                  {t('admin.liveStatus.presaleAllocated')}
                </dt>
                <dd className="font-mono">{allocatedValue}</dd>
              </div>
              <div className="flex justify-between border-b border-line pb-2">
                <dt className="text-muted">
                  {t('admin.liveStatus.presaleProceeds')}
                </dt>
                <dd className="font-mono">{presaleProceedsValue}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">
                  {t('admin.liveStatus.presaleReserve')}
                </dt>
                <dd className="font-mono">{reserveValue}</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Genesis monitoring + pause controls */}
        <GenesisAdminSection isOwnerWallet={isOwnerWallet} />

        <h2 className="mt-12 text-3xl">{t('admin.events.title')}</h2>
        <div className="mt-6 rounded-[14px] border border-line bg-panel p-6">
          <p className="text-sm text-muted">{t('admin.events.body')}</p>
        </div>
      </div>
    </div>
  );
}
