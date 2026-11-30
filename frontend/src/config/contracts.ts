import AethrionGenesisNFTAbi from '../abis/AethrionGenesisNFT.json';
import GenesisPresaleAbi from '../abis/GenesisPresale.json';
import ReferralManagerAbi from '../abis/ReferralManager.json';
import PublicSaleAbi from '../abis/PublicSale.json';
// The Genesis token is the AethrionToken contract deployed fresh with
// the Genesis 9-way allocation constants (2.0, Phase 1); its ABI is
// the same contract ABI, so it reuses the AethrionToken JSON. The
// Genesis vesting treasury is the VestingTreasury contract deployed
// fresh; same ABI.
import AethrionGenesisTokenAbi from '../abis/AethrionToken.json';
import GenesisVestingTreasuryAbi from '../abis/VestingTreasury.json';
import MarketplaceAbi from '../abis/Marketplace.json';

// ABIs are taken from the compiled contract output in
// repo/contracts/out/. They are never hand-written here.
//
// Contract addresses: the seven Genesis contracts, redeployed to BNB
// Smart Chain Testnet (chain 97) on 2026-11-28 (v5, Variant A, fresh
// token — the AETHRION 2.0 deployment: 9-way allocation, PublicSale
// contract, ReferralManager extended to both sales).
// Deployment record: repo/contracts/deployments/testnet-97.json
//
// The v4 (333) deployment stays live on BSC Testnet as history; its
// record is preserved at repo/contracts/deployments/testnet-97-v4.json,
// but nothing in the active site reads it.
//
// The 2.0 PublicSale contract is DEPLOYED at the address below
// (Phase 3, 28 Nov 2026); every public-sale live value now reads
// on-chain.
export const PUBLIC_SALE_NOT_DEPLOYED =
  '0x0000000000000000000000000000000000000000' as const;

export const CONTRACT_ADDRESSES = {
  AethrionGenesisNFT: '0x24622fa2f68D704cF293530d821F94F6524abca6' as string | null,
  GenesisPresale: '0x3a56a3218e386d73a0B5Fb8F416c941E942D7B3a' as string | null,
  ReferralManager: '0xfE0C2cce40C0D68FF3d1F3aA377CEab65b8Ac059' as string | null,
  AethrionGenesisToken: '0xC26437FA1f94a05c776CB92f54E186d083B42cC6' as string | null,
  GenesisVestingTreasury: '0x6C0ce0f848855642d97B3D2a62895Be274a2315b' as string | null,
  PublicSale: '0x278ED98a9A44D7a4740F7d899795d4e3679748f5' as string | null,
  // Marketplace (P9-1 wiring, 30 Nov 2026): redeployed 30 Nov 2026 for
  // the Genesis NFT, fee 2.5%, feeRecipient the deployer. Activation
  // gate is CLOSED (activated false). The Marketplace UI
  // (/marketplace, N° 22) was built, deployed and verified live the
  // same day; trading opens 10 December 2026.
  // Deploy tx 0x4545a5da429213c3b2f592a354da6c2007cd348eff1e3333cbe13f968f8dcd2b.
  Marketplace: '0x50374cdFd6f8F71A521F493259E13DFaf9B8Fa61' as string | null,
} as const;

export type ContractName = keyof typeof CONTRACT_ADDRESSES;

export const CONTRACT_ABIS = {
  AethrionGenesisNFT: AethrionGenesisNFTAbi,
  GenesisPresale: GenesisPresaleAbi,
  ReferralManager: ReferralManagerAbi,
  PublicSale: PublicSaleAbi,
  AethrionGenesisToken: AethrionGenesisTokenAbi,
  GenesisVestingTreasury: GenesisVestingTreasuryAbi,
  Marketplace: MarketplaceAbi,
} as const;

/**
 * Block the Genesis v5 contracts were deployed at (AethrionToken
 * deploy tx, BSC Testnet). Event-log scans start here instead of
 * genesis: every configured RPC endpoint rejects an eth_getLogs query
 * from block 0, so 0n is not a usable floor for any log read.
 */
export const GENESIS_DEPLOY_BLOCK = 145220682n;

/**
 * The owner wallet (decision D3, 28 Nov 2026): one wallet owns every
 * Genesis contract. No multisig is planned. Ownership moved from the
 * deployer to the admin wallet (main wallet) on 30 Nov 2026 (ADM-1),
 * so the admin wallet is now the sole owner. On-chain pause calls
 * revert for any other wallet, so the Admin page gates its pause
 * controls on this address.
 */
export const OWNER_ADDRESS =
  '0xFB92c7612444d69f9C03d1a2bE937D64B21035E8' as const;

/** True only once all seven Genesis contracts have real addresses. */
export const GENESIS_CONTRACTS_DEPLOYED =
  CONTRACT_ADDRESSES.AethrionGenesisNFT !== null &&
  CONTRACT_ADDRESSES.GenesisPresale !== null &&
  CONTRACT_ADDRESSES.ReferralManager !== null &&
  CONTRACT_ADDRESSES.AethrionGenesisToken !== null &&
  CONTRACT_ADDRESSES.GenesisVestingTreasury !== null &&
  CONTRACT_ADDRESSES.PublicSale !== null &&
  CONTRACT_ADDRESSES.Marketplace !== null;

/**
 * True only once the 2.0 PublicSale contract is deployed on-chain.
 * True since Phase 3 (28 Nov 2026). Every public-sale read is gated
 * on this: while false, no wallet call is made and every live value
 * is "—".
 */
export const PUBLIC_SALE_DEPLOYED =
  CONTRACT_ADDRESSES.PublicSale !== null &&
  CONTRACT_ADDRESSES.PublicSale !== PUBLIC_SALE_NOT_DEPLOYED;
