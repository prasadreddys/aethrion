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
// Contract addresses: the seven Genesis contracts, deployed to BNB
// Smart Chain Mainnet (chain 56) on 2026-12-02 (mainnet launch,
// Variant A, fresh token — the AETHRION 2.0 deployment with the
// audit fixes: 9-way allocation, PublicSale contract,
// ReferralManager extended to both sales, pull-payment Marketplace,
// no controller mint, Genesis Pass whitelist: freeMint requires
// whitelisting, paidMint requires holding a Genesis Pass).
// Deployment record: repo/contracts/deployments/mainnet-56.json
// (the v7 testnet deployment stays live on BNB Smart Chain Mainnet as history;
// its record is at repo/contracts/deployments/testnet-97-v7.json)
//
// The v5 and v6 deployments stay live on BNB Smart Chain Mainnet as history; their
// record is preserved at repo/contracts/deployments/testnet-97.json,
// and the v4 (333) record at testnet-97-v4.json, but nothing in the
// active site reads them.
//
// The 2.0 PublicSale contract is DEPLOYED at the address below
// (Phase 3, v7, 30 Nov 2026); every public-sale live value now reads
// on-chain.
export const PUBLIC_SALE_NOT_DEPLOYED =
  '0x0000000000000000000000000000000000000000' as const;

export const CONTRACT_ADDRESSES = {
  AethrionGenesisNFT: '0x50120bCa517EcD39134A64156E2F7BdC0eD7d72e' as string | null,
  GenesisPresale: '0x73DE99AF92fA37e7f8f639d05F53bF9D9EDAcE85' as string | null,
  ReferralManager: '0xB3933a90e0500613d68e8513d3a1247E8dACCBD2' as string | null,
  AethrionGenesisToken: '0x9648239F768B2A02495d5180E7733aAa0Fe33ffE' as string | null,
  GenesisVestingTreasury: '0xBC8ac1c5b4d311A124B0889829FC554fFb183321' as string | null,
  PublicSale: '0x19b684E6Ff31DA3ade474C63489EffcBdB0a46D0' as string | null,
  // Marketplace (P9-1 wiring, v7, 30 Nov 2026): redeployed 30 Nov 2026
  // for the Genesis NFT, fee 2.5%, feeRecipient the admin wallet.
  // Activation gate is CLOSED (activated false). The Marketplace UI
  // (/marketplace, N° 22) was built, deployed and verified live the
  // Marketplace trading opens after mint and presale close (deferred 10 Dec 2026).
  // Deploy tx 0x18d0735da218f823da307d67b6456ef5784deb231a6da754e8faf5fc16ead290.
  Marketplace: '0x78DC5f64763b349493D799e80fD7C40f864b5464' as string | null,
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
 * Block the Genesis mainnet contracts were deployed at (AethrionToken
 * deploy tx, BSC Mainnet, 2 Dec 2026). Event-log scans start here
 * instead of genesis: every configured RPC endpoint rejects an
 * eth_getLogs query from block 0, so 0n is not a usable floor for any
 * log read.
 */
export const GENESIS_DEPLOY_BLOCK = 136898988n;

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
