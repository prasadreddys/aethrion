import { useEffect, useRef, useState } from 'react';
import {
  useAccount,
  useConnect,
  useDisconnect,
  useSwitchChain,
} from 'wagmi';
import { bscTestnet } from 'wagmi/chains';
import { isBinanceW3WInstalled, isWalletConnectConfigured } from '../config/wagmi';
import { useLanguage } from '../i18n';

function shortAddress(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function WalletButton() {
  const { t } = useLanguage();
  const { address, isConnected, chainId } = useAccount();
  const { connect, connectors, error, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  // W4-02: the switch error is surfaced next to the switch button
  // (previously a rejected switch failed silently).
  const { switchChain, isPending: isSwitching, error: switchError } = useSwitchChain();
  const [chooserOpen, setChooserOpen] = useState(false);
  const chooserRef = useRef<HTMLDivElement>(null);

  const wrongNetwork = isConnected && chainId !== bscTestnet.id;

  // Close the chooser on Escape or a click outside it.
  useEffect(() => {
    if (!chooserOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setChooserOpen(false);
    };
    const onPointer = (e: MouseEvent) => {
      if (chooserRef.current && !chooserRef.current.contains(e.target as Node)) {
        setChooserOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [chooserOpen]);

  if (!isConnected) {
    return (
      <div className="relative" ref={chooserRef}>
        <button
          onClick={() => setChooserOpen((v) => !v)}
          disabled={isPending}
          aria-expanded={chooserOpen}
          aria-haspopup="menu"
          className="whitespace-nowrap rounded-full bg-gradient-to-r from-gold to-gold-deep px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? t('common.wallet.connecting') : t('common.wallet.connect')}
        </button>
        {chooserOpen ? (
          <div
            role="menu"
            className="absolute right-0 z-50 mt-2 w-72 rounded-[14px] border border-line bg-surface p-2 shadow-xl"
          >
            <p className="px-3 pb-2 pt-1 text-xs font-bold uppercase tracking-[0.18em] text-muted">
              {t('common.wallet.chooseWallet')}
            </p>
            {connectors.map((connector) => {
              // W4-06: the Binance Web3 Wallet entry is always in the
              // connector list, but its provider exists only when the
              // extension/app is installed. Disable the entry (with a
              // "Not installed" label) instead of letting the click
              // fail with a raw connector error.
              const binanceMissing =
                connector.id === 'binance-w3w' && !isBinanceW3WInstalled();
              return (
                <button
                  key={connector.id}
                  role="menuitem"
                  onClick={() => {
                    setChooserOpen(false);
                    connect({ connector });
                  }}
                  disabled={isPending || binanceMissing}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold text-platinum transition hover:bg-gold/20 hover:text-white disabled:opacity-50"
                >
                  <span>
                    {connector.name}
                    {binanceMissing ? ` (${t('common.wallet.notInstalled')})` : ''}
                  </span>
                  <span className="text-xs text-muted">{t('common.wallet.connectAction')}</span>
                </button>
              );
            })}
            {error ? (
              <p className="px-3 pb-1 pt-2 text-xs text-red-400">
                {t('common.wallet.connectionFailed')}
                {error.message}
              </p>
            ) : null}
            {!isWalletConnectConfigured ? (
              <p
                className="border-t border-line px-3 pb-1 pt-2 text-xs text-muted"
                title="Add VITE_WALLETCONNECT_PROJECT_ID to enable WalletConnect. Binance Web3 Wallet and other injected wallets (MetaMask, Trust Wallet) work now."
              >
                {t('common.wallet.walletConnectNotConfigured')}
              </p>
            ) : null}
          </div>
        ) : null}
        {error && !chooserOpen ? (
          <p className="absolute right-0 mt-2 w-72 text-right text-xs text-red-400">
            {t('common.wallet.connectionFailed')}
            {error.message}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-line bg-surface px-3 py-2 text-sm font-semibold text-platinum-bright">
          {address ? shortAddress(address) : t('common.wallet.connected')}
        </span>
        <button
          onClick={() => disconnect()}
          className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-platinum transition hover:border-gold"
        >
          {t('common.wallet.disconnect')}
        </button>
      </div>
      {wrongNetwork ? (
        <div className="flex flex-col items-end gap-1">
          <p className="text-xs text-amber-300">
            {t('common.wallet.wrongNetwork')}
          </p>
          <button
            onClick={() => switchChain({ chainId: bscTestnet.id })}
            disabled={isSwitching}
            className="rounded-full bg-amber-500/20 border border-amber-500/40 px-3 py-1 text-xs font-semibold text-amber-200 disabled:opacity-50"
          >
            {isSwitching ? t('common.wallet.switching') : t('common.wallet.switchToTestnet')}
          </button>
          {switchError ? (
            <p className="text-xs text-red-400">{t('common.wallet.switchFailed')}</p>
          ) : null}
        </div>
      ) : (
        <p className="text-xs text-muted">{t('common.wallet.testnetLabel')}</p>
      )}
    </div>
  );
}
