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
// Smart Chain Testnet (chain 97) on 2026-11-30 (v6, Variant A, fresh
// token — the AETHRION 2.0 deployment with the audit fixes: 9-way
// allocation, PublicSale contract, ReferralManager extended to both
// sales, pull-payment Marketplace, no controller mint).
// Deployment record: repo/contracts/deployments/testnet-97-v6.json
//
// The v5 deployment stays live on BSC Testnet as history; its
// record is preserved at repo/contracts/deployments/testnet-97.json,
// and the v4 (333) record at testnet-97-v4.json, but nothing in the
// active site reads them.
//
// The 2.0 PublicSale contract is DEPLOYED at the address below
// (Phase 3, v6, 30 Nov 2026); every public-sale live value now reads
// on-chain.
export const PUBLIC_SALE_NOT_DEPLOYED =
  '0x0000000000000000000000000000000000000000' as const;

export const CONTRACT_ADDRESSES = {
  AethrionGenesisNFT: '0xfe33606322423d7ef69363dE9003B6e8Ed030594' as string | null,
  GenesisPresale: '0x9bB9382AFd64897F5C7F30b615F15c0FE0808F3D' as string | null,
  ReferralManager: '0x3EA06B964Bf6C87C815d01d919cb7522645c11e5' as string | null,
  AethrionGenesisToken: '0x847Af717710F469EdC488db8ef8C9bf1E881d5F8' as string | null,
  GenesisVestingTreasury: '0xd9931cC3fb6dA2E6c48C4E7770Cb6DF3d0c38041' as string | null,
  PublicSale: '0xcb5FCb7c39Ac947C2800CD4E57626C49229447eE' as string | null,
  // Marketplace (P9-1 wiring, v6, 30 Nov 2026): redeployed 30 Nov 2026
  // for the Genesis NFT, fee 2.5%, feeRecipient the admin wallet.
  // Activation gate is CLOSED (activated false). The Marketplace UI
  // (/marketplace, N° 22) was built, deployed and verified live the
  // same day; trading opens 10 December 2026.
  // Deploy tx 0xe961f4cbcbeb86d9a6759745501843c26e35d9d5f530294a2a766b8a1ba8a829.
  Marketplace: '0xEBfC66533529FBE82eF70289a166a0cC0405cF84' as string | null,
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
 * Block the Genesis v6 contracts were deployed at (AethrionToken
 * deploy tx, BSC Testnet). Event-log scans start here instead of
 * genesis: every configured RPC endpoint rejects an eth_getLogs query
 * from block 0, so 0n is not a usable floor for any log read.
 */
export const GENESIS_DEPLOY_BLOCK = 145711483n;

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
