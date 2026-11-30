import { http, createConfig, type CreateConnectorFn } from 'wagmi';
import { bscTestnet } from 'wagmi/chains';
import { injected, walletConnect } from 'wagmi/connectors';
import { fallback, type EIP1193Provider } from 'viem';

// Target network: BSC Testnet (chain 97) first. Mainnet only after
// Phase 10 review and the user's explicit approval.
export const TARGET_CHAIN = bscTestnet;

export const WALLETCONNECT_PROJECT_ID =
  import.meta.env.VITE_WALLETCONNECT_PROJECT_ID ?? '';

export const isWalletConnectConfigured = WALLETCONNECT_PROJECT_ID.length > 0;

const connectors: CreateConnectorFn[] = [
  // Binance Web3 Wallet first, same pattern as AURUM: its injected
  // provider lives at `window.binancew3w.ethereum`. Note this is the
  // Binance Web3 Wallet (browser extension/app), NOT the Binance
  // Agentic Wallet, which has no browser provider and no website
  // connect flow at all, so it cannot appear in a connect menu.
  injected({
    target: {
      id: 'binance-w3w',
      name: 'Binance Web3 Wallet',
      provider: binanceW3WProvider,
    },
  }),
  injected(),
];

/** EIP-1193 provider exposed by Binance Web3 Wallet, when present. */
function binanceW3WProvider(): EIP1193Provider | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { binancew3w?: { ethereum?: EIP1193Provider } };
  return w.binancew3w?.ethereum;
}

/**
 * W4-06: the Binance entry in the connect menu is static, but the
 * extension is commonly absent — clicking it then fails with a raw
 * connector error. The menu disables the entry (with a "Not
 * installed" label) when no Binance provider is present.
 */
export function isBinanceW3WInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as { binancew3w?: { ethereum?: unknown } };
  return w.binancew3w?.ethereum !== undefined;
}

// WalletConnect is wired only when a project ID is supplied through
// VITE_WALLETCONNECT_PROJECT_ID. Without it the app still builds and
// injected wallets (MetaMask, Trust Wallet) keep working, and the UI
// shows a clear "WalletConnect not configured" state.
if (isWalletConnectConfigured) {
  connectors.push(
    // W4-07: pass dApp metadata so the pairing modal shows AETHRION
    // (name, icon, URL) instead of Reown defaults.
    walletConnect({
      projectId: WALLETCONNECT_PROJECT_ID,
      metadata: {
        name: 'AETHRION — The Genesis Protocol',
        description:
          'Genesis NFT collection and $AETHR token on BSC Testnet.',
        url: 'https://aethrion.pages.dev',
        icons: ['https://aethrion.pages.dev/aethrion-insignia.svg'],
      },
    }),
  );
}

export const wagmiConfig = createConfig({
  chains: [bscTestnet],
  connectors,
  ssr: false,
  transports: {
    // One endpoint is not enough: binance.org seed nodes are
    // unreliable from some networks, and a single hanging endpoint
    // leaves every live number stuck on "—". The fallback tries each
    // endpoint in order and moves on after 8 seconds, so a dead or
    // slow node fails fast to the next one. PublicNode and the
    // bnbchain.org gateway lead because they answer reliably outside
    // the Binance seed network.
    [bscTestnet.id]: fallback(
      [
        'https://bsc-testnet-rpc.publicnode.com',
        'https://bsc-testnet.bnbchain.org',
        'https://data-seed-prebsc-1-s1.binance.org:8545',
        'https://data-seed-prebsc-2-s1.binance.org:8545',
        'https://data-seed-prebsc-1-s2.binance.org:8545',
      ].map((url) => http(url, { timeout: 8_000 })),
    ),
  },
});

export const BSC_TESTNET_EXPLORER = 'https://testnet.bscscan.com';
