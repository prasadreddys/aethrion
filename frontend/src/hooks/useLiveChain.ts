// Live chain reads for the deployed contracts on BSC Testnet (chain 97).
// Every live value on Transparency, Mint and Presale comes from these
// reads. Nothing here is hardcoded: a read that has not returned yet
// yields undefined, and the pages render "—" for it, never a fabricated
// number.
import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  useAccount,
  usePublicClient,
  useReadContract,
  useReadContracts,
} from 'wagmi';
import { bscTestnet } from 'wagmi/chains';
import { formatEther, formatUnits } from 'viem';
import {
  CONTRACT_ABIS,
  CONTRACT_ADDRESSES,
  GENESIS_CONTRACTS_DEPLOYED,
  GENESIS_DEPLOY_BLOCK,
  PUBLIC_SALE_DEPLOYED,
} from '../config/contracts';

export const LIVE_CHAIN_ID = bscTestnet.id;

// Reads refresh on a slow poll so the numbers stay live without a
// reload. 30 seconds is gentle on the public testnet endpoint.
const REFETCH_MS = 30_000;

// Event-log scans fetch in chunks of this many blocks. Every
// configured RPC endpoint caps eth_getLogs ranges (Binance nodes
// reject even small ranges from block 0; publicnode caps at 50,000
// blocks), so a single fromBlock-0 query never returns. 10,000 stays
// safely under the strictest cap.
const LOG_CHUNK_BLOCKS = 10_000n;

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000' as const;

type Address = `0x${string}`;

function contractAddress(
  name: keyof typeof CONTRACT_ADDRESSES,
): Address | undefined {
  const a = CONTRACT_ADDRESSES[name];
  return a ? (a as Address) : undefined;
}

/** Genesis reads run only once the three Genesis contracts are deployed. */
function genesisReadQuery() {
  return {
    enabled: GENESIS_CONTRACTS_DEPLOYED,
    refetchInterval: REFETCH_MS,
  } as const;
}

/** Public-sale reads run only once the 2.0 PublicSale contract is
    deployed. While PUBLIC_SALE_DEPLOYED is false every read is
    disabled, data stays undefined, and the pages render "—". */
function publicSaleReadQuery() {
  return {
    enabled: PUBLIC_SALE_DEPLOYED,
    refetchInterval: REFETCH_MS,
  } as const;
}

export function useChainGate() {
  // Read the chain from the connection, NOT from useChainId().
  // useChainId() returns wagmi's configured default chain, and wagmi
  // deliberately never updates it for a chain outside config.chains
  // (createConfig skips unconfigured chains when syncing). With only
  // BSC Testnet configured, a wallet on Base still read as chain 97,
  // so every gate reported the correct chain, the mint/claim buttons
  // stayed enabled, and the wallet showed Base while the header
  // claimed BSC Testnet. useAccount().chainId is the connection's
  // real chain, so the gate now reflects what the wallet is on.
  const { isConnected, chainId } = useAccount();
  return { isConnected, chainId, isCorrectChain: chainId === LIVE_CHAIN_ID };
}

/** A bigint token amount (18 decimals) as a grouped integer string, or "—" while loading. */
export function formatTokenAmount(value: bigint | undefined): string {
  if (value === undefined) return '—';
  return Number(formatUnits(value, 18)).toLocaleString();
}

/** A bigint wei amount as a BNB string, or "—" while loading. */
export function formatBnb(value: bigint | undefined): string {
  if (value === undefined) return '—';
  return formatEther(value);
}

/** A unix timestamp from the chain as a short date, or "—" while loading. */
export function formatChainDate(
  value: bigint | undefined,
  lang: 'en' | 'zh',
): string {
  if (value === undefined) return '—';
  return new Date(Number(value) * 1000).toLocaleDateString(
    lang === 'zh' ? 'zh-CN' : 'en-GB',
    { day: 'numeric', month: 'short', year: 'numeric' },
  );
}

// The JSON ABIs do not give wagmi a precise return type, so each read
// is narrowed at runtime into a small typed shape the pages can rely
// on. `data` is undefined until the read returns (or while it errors).
export type LiveRead<T> = {
  data: T | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
};

function narrowBigint(value: unknown): bigint | undefined {
  return typeof value === 'bigint' ? value : undefined;
}

function narrowBool(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

function norm<T>(
  q: {
    data: unknown;
    isLoading: boolean;
    isError: boolean;
    refetch: () => Promise<unknown>;
  },
  narrow: (value: unknown) => T | undefined,
): LiveRead<T> {
  return {
    data: narrow(q.data),
    isLoading: q.isLoading,
    isError: q.isError,
    refetch: () => {
      void q.refetch();
    },
  };
}

export function useGenesisVestingLive() {
  const vesting = contractAddress('GenesisVestingTreasury');
  const token = contractAddress('AethrionGenesisToken');

  const scheduleCount = norm(
    useReadContract({
      address: vesting,
      abi: CONTRACT_ABIS.GenesisVestingTreasury,
      functionName: 'scheduleCount',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );

  // Tokens still owed to beneficiaries across all live schedules.
  // Zero while no schedule exists (the 2.0 state: beneficiaries TBD).
  const totalUnreleased = norm(
    useReadContract({
      address: vesting,
      abi: CONTRACT_ABIS.GenesisVestingTreasury,
      functionName: 'totalUnreleased',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );

  // $AETHR actually funded into the vesting contract (100M team on
  // the v4 deployment; the 2.0 deployment funds the same amount).
  const vestingBalance = norm(
    useReadContract({
      address: token,
      abi: CONTRACT_ABIS.AethrionGenesisToken,
      functionName: 'balanceOf',
      args: [vesting ?? ZERO_ADDRESS],
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );

  const refetchAll = () => {
    scheduleCount.refetch();
    totalUnreleased.refetch();
    vestingBalance.refetch();
  };

  return {
    scheduleCount,
    totalUnreleased,
    vestingBalance,
    refetchAll,
  };
}

/**
 * Live $AETHR balance of a known address (a treasury placeholder,
 * the owner wallet, a sale contract). Pass undefined to disable the
 * read: unknown destinations render "—" and are never read.
 */
export function useTokenBalanceOf(holder: Address | undefined) {
  const token = contractAddress('AethrionGenesisToken');

  const balance = norm(
    useReadContract({
      address: token,
      abi: CONTRACT_ABIS.AethrionGenesisToken,
      functionName: 'balanceOf',
      args: [holder ?? ZERO_ADDRESS],
      chainId: LIVE_CHAIN_ID,
      query: {
        enabled: GENESIS_CONTRACTS_DEPLOYED && holder !== undefined,
        refetchInterval: REFETCH_MS,
      },
    }),
    narrowBigint,
  );

  return {
    balance,
    refetch: () => {
      balance.refetch();
    },
  };
}

/**
 * The connected wallet's $AETHR balance, read live from the Genesis
 * token contract (balanceOf). The Dashboard showed "Data unavailable"
 * here because no hook read it; this closes that gap.
 */
export function useGenesisTokenBalance() {
  const { address } = useAccount();
  const token = contractAddress('AethrionGenesisToken');

  const balance = norm(
    useReadContract({
      address: token,
      abi: CONTRACT_ABIS.AethrionGenesisToken,
      functionName: 'balanceOf',
      args: [address ?? ZERO_ADDRESS],
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );

  return {
    balance,
    refetch: () => {
      balance.refetch();
    },
  };
}

// ---------------------------------------------------------------------------
// Genesis contracts (AethrionGenesisNFT, GenesisPresale, ReferralManager).
// Deployed to BSC Testnet (chain 97) on 2026-11-26 as the Genesis v3
// deployment; GENESIS_CONTRACTS_DEPLOYED is true, so every read below
// is live. The reads stay disabled (data undefined, pages render "—")
// only while a contract address is missing from the config.
// ---------------------------------------------------------------------------

export function useGenesisMintLive() {
  const { address } = useAccount();
  const wallet = address ?? ZERO_ADDRESS;
  const nft = contractAddress('AethrionGenesisNFT');

  const genesisMinted = norm(
    useReadContract({
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'genesisMinted',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const standardMinted = norm(
    useReadContract({
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'standardMinted',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const totalMinted = norm(
    useReadContract({
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'totalMinted',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const remainingGenesis = norm(
    useReadContract({
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'remainingGenesis',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const remainingStandard = norm(
    useReadContract({
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'remainingStandard',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const mintingEnabled = norm(
    useReadContract({
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'mintingEnabled',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBool,
  );
  const mintClosed = norm(
    useReadContract({
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'mintClosed',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBool,
  );
  const mintPaused = norm(
    useReadContract({
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'paused',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBool,
  );
  const freeClaimed = norm(
    useReadContract({
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'freeClaimed',
      args: [wallet],
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const mintedPerWallet = norm(
    useReadContract({
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'mintedPerWallet',
      args: [wallet],
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const refetchAll = () => {
    genesisMinted.refetch();
    standardMinted.refetch();
    totalMinted.refetch();
    remainingGenesis.refetch();
    remainingStandard.refetch();
    mintingEnabled.refetch();
    mintClosed.refetch();
    mintPaused.refetch();
    freeClaimed.refetch();
    mintedPerWallet.refetch();
  };

  return {
    genesisMinted,
    standardMinted,
    totalMinted,
    remainingGenesis,
    remainingStandard,
    mintingEnabled,
    mintClosed,
    mintPaused,
    freeClaimed,
    mintedPerWallet,
    refetchAll,
  };
}

export function useGenesisPresaleLive() {
  const { address } = useAccount();
  const wallet = address ?? ZERO_ADDRESS;
  const presale = contractAddress('GenesisPresale');

  const claimsEnabled = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'claimsEnabled',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBool,
  );
  const launched = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'launched',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBool,
  );
  const presalePaused = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'paused',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBool,
  );
  const totalClaims = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'totalClaims',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const totalAllocated = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'totalAllocated',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const totalReleased = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'totalReleased',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const totalRaised = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'totalRaised',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const remainingClaims = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'remainingClaims',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const unallocatedReserve = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'unallocatedReserve',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const isFunded = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'isFunded',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBool,
  );
  const reservedTokens = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'reservedTokens',
      args: [wallet],
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const releasedTokens = norm(
    useReadContract({
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'releasedTokens',
      args: [wallet],
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );

  const refetchAll = () => {
    claimsEnabled.refetch();
    launched.refetch();
    presalePaused.refetch();
    totalClaims.refetch();
    totalAllocated.refetch();
    totalReleased.refetch();
    totalRaised.refetch();
    remainingClaims.refetch();
    unallocatedReserve.refetch();
    isFunded.refetch();
    reservedTokens.refetch();
    releasedTokens.refetch();
  };

  return {
    claimsEnabled,
    launched,
    presalePaused,
    totalClaims,
    totalAllocated,
    totalReleased,
    totalRaised,
    remainingClaims,
    unallocatedReserve,
    isFunded,
    reservedTokens,
    releasedTokens,
    refetchAll,
  };
}

/**
 * The 2.0 PublicSale contract (667 claims, 0.015 BNB, 50,000 per
 * claim), deployed 28 Nov 2026 (Phase 3, v5). Every read below is
 * live against the deployed contract; the pages render live values
 * and the claim UI is enabled when the wallet is eligible.
 */
export function usePublicSaleLive() {
  const { address } = useAccount();
  const wallet = address ?? ZERO_ADDRESS;
  const sale = contractAddress('PublicSale');

  const read = (functionName: string, args?: unknown[]) =>
    norm(
      useReadContract({
        address: sale,
        abi: CONTRACT_ABIS.PublicSale,
        functionName,
        ...(args ? { args } : {}),
        chainId: LIVE_CHAIN_ID,
        query: publicSaleReadQuery(),
      }),
      narrowBigint,
    );
  const readBool = (functionName: string) =>
    norm(
      useReadContract({
        address: sale,
        abi: CONTRACT_ABIS.PublicSale,
        functionName,
        chainId: LIVE_CHAIN_ID,
        query: publicSaleReadQuery(),
      }),
      narrowBool,
    );

  const claimsEnabled = readBool('claimsEnabled');
  const launched = readBool('launched');
  const salePaused = readBool('paused');
  const priorityWindowOpen = readBool('priorityWindowOpen');
  const isFunded = readBool('isFunded');
  const totalClaims = read('totalClaims');
  const totalAllocated = read('totalAllocated');
  const totalReleased = read('totalReleased');
  const totalRaised = read('totalRaised');
  const remainingClaims = read('remainingClaims');
  const priorityEnd = read('priorityEnd');
  const hasClaimed = norm(
    useReadContract({
      address: sale,
      abi: CONTRACT_ABIS.PublicSale,
      functionName: 'hasClaimed',
      args: [wallet],
      chainId: LIVE_CHAIN_ID,
      query: publicSaleReadQuery(),
    }),
    narrowBool,
  );
  const reservedTokens = read('reservedTokens', [wallet]);
  const releasedTokens = read('releasedTokens', [wallet]);

  const refetchAll = () => {
    claimsEnabled.refetch();
    launched.refetch();
    salePaused.refetch();
    priorityWindowOpen.refetch();
    isFunded.refetch();
    totalClaims.refetch();
    totalAllocated.refetch();
    totalReleased.refetch();
    totalRaised.refetch();
    remainingClaims.refetch();
    priorityEnd.refetch();
    hasClaimed.refetch();
    reservedTokens.refetch();
    releasedTokens.refetch();
  };

  return {
    claimsEnabled,
    launched,
    salePaused,
    priorityWindowOpen,
    isFunded,
    totalClaims,
    totalAllocated,
    totalReleased,
    totalRaised,
    remainingClaims,
    priorityEnd,
    hasClaimed,
    reservedTokens,
    releasedTokens,
    refetchAll,
  };
}

export function useReferralLive() {
  const { address } = useAccount();
  const wallet = address ?? ZERO_ADDRESS;
  const manager = contractAddress('ReferralManager');

  const withdrawable = norm(
    useReadContract({
      address: manager,
      abi: CONTRACT_ABIS.ReferralManager,
      functionName: 'withdrawable',
      args: [wallet],
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const totalEarned = norm(
    useReadContract({
      address: manager,
      abi: CONTRACT_ABIS.ReferralManager,
      functionName: 'totalEarned',
      args: [wallet],
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const referralCount = norm(
    useReadContract({
      address: manager,
      abi: CONTRACT_ABIS.ReferralManager,
      functionName: 'referralCount',
      args: [wallet],
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const referrerOf = norm(
    useReadContract({
      address: manager,
      abi: CONTRACT_ABIS.ReferralManager,
      functionName: 'referrerOf',
      args: [wallet],
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    (value: unknown) => (typeof value === 'string' ? value : undefined),
  );
  const totalReferrals = norm(
    useReadContract({
      address: manager,
      abi: CONTRACT_ABIS.ReferralManager,
      functionName: 'totalReferrals',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );
  const totalCommissionsPaid = norm(
    useReadContract({
      address: manager,
      abi: CONTRACT_ABIS.ReferralManager,
      functionName: 'totalCommissionsPaid',
      chainId: LIVE_CHAIN_ID,
      query: genesisReadQuery(),
    }),
    narrowBigint,
  );

  // Per-sale splits (Phase 1 ReferralManager). The presale split
  // reads live from the v4 manager; the public-sale split reads "—"
  // (undefined) until the public sale is deployed and wired, because
  // no public-sale claim can exist before then.
  const perSale = (functionName: string, perWallet: boolean) =>
    norm(
      useReadContract({
        address: manager,
        abi: CONTRACT_ABIS.ReferralManager,
        functionName,
        ...(perWallet ? { args: [wallet] } : {}),
        chainId: LIVE_CHAIN_ID,
        query: genesisReadQuery(),
      }),
      narrowBigint,
    );
  const presaleWithdrawable = perSale('presaleWithdrawable', true);
  const publicSaleWithdrawable = perSale('publicSaleWithdrawable', true);
  const presaleEarned = perSale('presaleEarned', true);
  const publicSaleEarned = perSale('publicSaleEarned', true);
  const presaleReferralCount = perSale('presaleReferralCount', true);
  const publicSaleReferralCount = perSale('publicSaleReferralCount', true);
  const totalPresaleReferrals = perSale('totalPresaleReferrals', false);
  const totalPublicSaleReferrals = perSale('totalPublicSaleReferrals', false);
  const totalPresaleCommissionsPaid = perSale('totalPresaleCommissionsPaid', false);
  const totalPublicSaleCommissionsPaid = perSale('totalPublicSaleCommissionsPaid', false);

  const refetchAll = () => {
    withdrawable.refetch();
    totalEarned.refetch();
    referralCount.refetch();
    referrerOf.refetch();
    totalReferrals.refetch();
    totalCommissionsPaid.refetch();
    presaleWithdrawable.refetch();
    publicSaleWithdrawable.refetch();
    presaleEarned.refetch();
    publicSaleEarned.refetch();
    presaleReferralCount.refetch();
    publicSaleReferralCount.refetch();
    totalPresaleReferrals.refetch();
    totalPublicSaleReferrals.refetch();
    totalPresaleCommissionsPaid.refetch();
    totalPublicSaleCommissionsPaid.refetch();
  };

  return {
    withdrawable,
    totalEarned,
    referralCount,
    referrerOf,
    totalReferrals,
    totalCommissionsPaid,
    presaleWithdrawable,
    publicSaleWithdrawable,
    presaleEarned,
    publicSaleEarned,
    presaleReferralCount,
    publicSaleReferralCount,
    totalPresaleReferrals,
    totalPublicSaleReferrals,
    totalPresaleCommissionsPaid,
    totalPublicSaleCommissionsPaid,
    refetchAll,
  };
}

// ---------------------------------------------------------------------------
// Event-log reads. The Genesis NFT is not ERC721Enumerable, so the tokens
// a wallet owns are found by netting its Transfer events, and claim /
// referral history comes from the presale and referral events. These
// queries only run once the Genesis contracts are deployed; until then
// they return undefined with isLoading false, and the pages show the
// honest "not deployed yet" state.
// The scan starts at GENESIS_DEPLOY_BLOCK and fetches in 10,000-block
// chunks: a single fromBlock-0 query is rejected by every configured
// RPC endpoint (Binance nodes: -32005 limit exceeded; publicnode:
// 50,000-block cap). Chunks run sequentially through the wagmi public
// client so the fallback transport applies per chunk, and a failed
// chunk fails the whole read (the pages show the error state with a
// Retry) instead of returning a partial log set.
// ---------------------------------------------------------------------------

export type ChainLog = {
  blockNumber: bigint;
  transactionHash: `0x${string}`;
  logIndex: number;
  args: Record<string, unknown>;
};

// PERF-05: module-level log-scan cache. A full scan from
// GENESIS_DEPLOY_BLOCK costs ~42 sequential eth_getLogs chunks, and
// the Dashboard mounts useOwnedGenesisTokens twice, so every mount
// re-scanned (~172 RPC calls per mount). The cache is keyed by
// address + event + args and stores the logs plus the last scanned
// block: a remount seeds from the cache instantly and fetches only
// blocks after the cached toBlock. logScanInFlight dedupes two mounts
// that start the same scan at the same time (the Dashboard double
// mount): the second mount waits for the first mount's scan instead
// of issuing a duplicate one. The cache is append-only per key and
// never served past its toBlock, so a manual refetch still picks up
// new blocks.
type LogScanCacheEntry = { logs: ChainLog[]; toBlock: bigint };
const logScanCache = new Map<string, LogScanCacheEntry>();
const logScanInFlight = new Map<string, Promise<LogScanCacheEntry>>();

export function useContractLogs(opts: {
  address: Address | undefined;
  abi: unknown;
  eventName: string;
  args?: Record<string, unknown>;
  enabled: boolean;
}): { logs: ChainLog[] | undefined; isLoading: boolean; isError: boolean; refetch: () => void } {
  const client = usePublicClient({ chainId: LIVE_CHAIN_ID });
  const [logs, setLogs] = useState<ChainLog[] | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [nonce, setNonce] = useState(0);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);

  // viem v2 getLogs takes `event` (the ABI item), not `eventName`:
  // passing eventName is silently ignored, so the call used to send
  // NO topics filter and return every log from the contract address
  // undecoded (args undefined). That is why claim, referral and
  // transfer history rows showed "—" for every field and counts that
  // did not reconcile. Resolve the event from the ABI and pass it.
  const eventAbi = useMemo(() => {
    const abi = opts.abi as { type?: string; name?: string }[];
    return Array.isArray(abi)
      ? abi.find((item) => item.type === 'event' && item.name === opts.eventName)
      : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.abi, opts.eventName]);

  useEffect(() => {
    if (!opts.enabled || !opts.address || !client) {
      setLogs(undefined);
      setIsLoading(false);
      setIsError(false);
      return;
    }
    if (!eventAbi) {
      // The named event is not in the ABI: fail honestly instead of
      // returning an unfiltered, undecoded log set.
      setLogs(undefined);
      setIsLoading(false);
      setIsError(true);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setIsError(false);
    // Cache key: one scan per contract + event + filter args. The
    // args are addresses (strings), so JSON.stringify is stable here.
    const cacheKey = `${opts.address}:${opts.eventName}:${JSON.stringify(opts.args ?? {})}`;
    const fetchLogs = async () => {
      try {
        // Seed from the cache so a remount (or the Dashboard's second
        // useOwnedGenesisTokens mount) shows the previous scan at once.
        const cached = logScanCache.get(cacheKey);
        if (cached && !cancelled) setLogs(cached.logs);
        // Another mount is already scanning this exact key: wait for
        // its result instead of issuing a duplicate scan.
        const inFlight = logScanInFlight.get(cacheKey);
        if (inFlight) {
          const entry = await inFlight;
          if (cancelled) return;
          setLogs(entry.logs);
          setIsLoading(false);
          return;
        }
        const latest = await client.getBlockNumber();
        const fromBlock = cached ? cached.toBlock + 1n : GENESIS_DEPLOY_BLOCK;
        if (fromBlock > latest) {
          // The cache is already current; nothing new to fetch.
          setIsLoading(false);
          return;
        }
        const scanPromise = (async (): Promise<LogScanCacheEntry> => {
          const fresh: ChainLog[] = [];
          for (
            let from = fromBlock;
            from <= latest;
            from += LOG_CHUNK_BLOCKS
          ) {
            const to =
              from + LOG_CHUNK_BLOCKS - 1n > latest
                ? latest
                : from + LOG_CHUNK_BLOCKS - 1n;
            const chunk = await client.getLogs({
              address: opts.address,
              event: eventAbi,
              args: opts.args,
              fromBlock: from,
              toBlock: to,
            } as never);
            for (const l of chunk) {
              fresh.push({
                blockNumber: l.blockNumber,
                transactionHash: l.transactionHash,
                logIndex: l.logIndex,
                args: ((l as unknown as { args?: Record<string, unknown> }).args ??
                  {}) as Record<string, unknown>,
              });
            }
          }
          return { logs: [...(cached?.logs ?? []), ...fresh], toBlock: latest };
        })();
        logScanInFlight.set(cacheKey, scanPromise);
        let entry: LogScanCacheEntry;
        try {
          entry = await scanPromise;
        } finally {
          logScanInFlight.delete(cacheKey);
        }
        if (cancelled) return;
        logScanCache.set(cacheKey, entry);
        setLogs(entry.logs);
        setIsLoading(false);
      } catch {
        if (cancelled) return;
        setIsError(true);
        setIsLoading(false);
      }
    };
    void fetchLogs();
    return () => {
      cancelled = true;
    };
    // Re-run on nonce (manual refetch) or when the inputs change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.enabled, opts.address, client, nonce, JSON.stringify(opts.args ?? {}), opts.eventName, eventAbi]);

  return { logs, isLoading, isError, refetch };
}

export type OwnedToken = {
  tokenId: number;
  transfers: ChainLog[];
};

/**
 * The Genesis NFTs a wallet currently owns, found by netting Transfer
 * events (the contract has no ERC721Enumerable). Returns undefined
 * until the logs have loaded; an empty array once loaded means the
 * wallet owns none. Also returns the wallet's transfer entries for the
 * transfer-history view.
 */
export function useOwnedGenesisTokens(): {
  tokenIds: number[] | undefined;
  transfers: ChainLog[] | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
} {
  const { address } = useAccount();
  const nft = contractAddress('AethrionGenesisNFT');
  const enabled = GENESIS_CONTRACTS_DEPLOYED && !!address;
  const incoming = useContractLogs({
    address: nft,
    abi: CONTRACT_ABIS.AethrionGenesisNFT,
    eventName: 'Transfer',
    args: address ? { to: address } : undefined,
    enabled,
  });
  const outgoing = useContractLogs({
    address: nft,
    abi: CONTRACT_ABIS.AethrionGenesisNFT,
    eventName: 'Transfer',
    args: address ? { from: address } : undefined,
    enabled,
  });

  const [tokenIds, setTokenIds] = useState<number[] | undefined>(undefined);
  const [transfers, setTransfers] = useState<ChainLog[] | undefined>(undefined);

  // W4-04: the previous wallet's tokenIds stayed on screen after a
  // disconnect or account switch, because the netting effect below
  // returns early while the new logs load. Clear them the moment the
  // wallet changes (or disconnects) instead.
  const prevAddress = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (prevAddress.current !== address) {
      prevAddress.current = address;
      setTokenIds(undefined);
      setTransfers(undefined);
    }
  }, [address]);

  useEffect(() => {
    if (!enabled) {
      setTokenIds(undefined);
      setTransfers(undefined);
      return;
    }
    if (incoming.isLoading || outgoing.isLoading) return;
    if (incoming.isError || outgoing.isError) return;
    if (!incoming.logs || !outgoing.logs) return;
    const owned = new Map<number, ChainLog[]>();
    const all = [...incoming.logs, ...outgoing.logs].sort(
      (a, b) =>
        Number(a.blockNumber - b.blockNumber) || a.logIndex - b.logIndex,
    );
    for (const log of all) {
      const id = Number(log.args.tokenId as bigint);
      const from = (log.args.from as string)?.toLowerCase();
      const to = (log.args.to as string)?.toLowerCase();
      const mine = address?.toLowerCase();
      if (to === mine) {
        const list = owned.get(id) ?? [];
        list.push(log);
        owned.set(id, list);
      } else if (from === mine) {
        owned.delete(id);
      }
    }
    setTokenIds([...owned.keys()].sort((a, b) => a - b));
    setTransfers(all);
  }, [
    enabled,
    address,
    incoming.logs,
    incoming.isLoading,
    incoming.isError,
    outgoing.logs,
    outgoing.isLoading,
    outgoing.isError,
  ]);

  const refetch = useCallback(() => {
    incoming.refetch();
    outgoing.refetch();
  }, [incoming, outgoing]);

  return {
    tokenIds,
    transfers,
    isLoading: incoming.isLoading || outgoing.isLoading,
    isError: incoming.isError || outgoing.isError,
    refetch,
  };
}

export type TokenClaimState = {
  tokenId: number;
  isGenesis: boolean | undefined;
  consumed: boolean | undefined;
  claimedBy: string | undefined;
  released: boolean | undefined;
  tokenURI: string | undefined;
};

/**
 * Per-token claim state for a list of owned token IDs: Genesis flag,
 * consumed flag, claimer, and release flag. Batched into one
 * multicall via useReadContracts. Returns an empty array (not
 * undefined) when there is nothing to check.
 */
export function useTokenClaimStates(tokenIds: number[] | undefined): {
  states: TokenClaimState[];
  isLoading: boolean;
  isError: boolean;
} {
  const nft = contractAddress('AethrionGenesisNFT');
  const presale = contractAddress('GenesisPresale');
  const ids = tokenIds ?? [];
  const enabled = GENESIS_CONTRACTS_DEPLOYED && ids.length > 0;

  const contracts = ids.flatMap((id) => [
    {
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'isGenesis',
      args: [BigInt(id)],
      chainId: LIVE_CHAIN_ID,
    },
    {
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'consumed',
      args: [BigInt(id)],
      chainId: LIVE_CHAIN_ID,
    },
    {
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'claimedBy',
      args: [BigInt(id)],
      chainId: LIVE_CHAIN_ID,
    },
    {
      address: presale,
      abi: CONTRACT_ABIS.GenesisPresale,
      functionName: 'releasedForToken',
      args: [BigInt(id)],
      chainId: LIVE_CHAIN_ID,
    },
    {
      address: nft,
      abi: CONTRACT_ABIS.AethrionGenesisNFT,
      functionName: 'tokenURI',
      args: [BigInt(id)],
      chainId: LIVE_CHAIN_ID,
    },
  ]);

  const { data, isLoading, isError } = useReadContracts({
    contracts: contracts as never,
    query: { enabled, refetchInterval: REFETCH_MS },
  });

  const states: TokenClaimState[] = ids.map((id, i) => {
    const base = i * 5;
    const pick = (offset: number) => {
      const r = data?.[base + offset] as
        | { status: string; result?: unknown }
        | undefined;
      return r?.status === 'success' ? r.result : undefined;
    };
    const boolAt = (offset: number) => {
      const v = pick(offset);
      return typeof v === 'boolean' ? v : undefined;
    };
    const addrAt = (offset: number) => {
      const v = pick(offset);
      return typeof v === 'string' ? v : undefined;
    };
    return {
      tokenId: id,
      isGenesis: boolAt(0),
      consumed: boolAt(1),
      claimedBy: addrAt(2),
      released: boolAt(3),
      tokenURI: addrAt(4),
    };
  });

  return { states, isLoading: enabled && isLoading, isError };
}
