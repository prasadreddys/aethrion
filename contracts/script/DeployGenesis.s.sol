// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {AethrionToken} from "../src/AethrionToken.sol";
import {AethrionGenesisNFT} from "../src/AethrionGenesisNFT.sol";
import {GenesisPresale} from "../src/GenesisPresale.sol";
import {PublicSale} from "../src/PublicSale.sol";
import {ReferralManager} from "../src/ReferralManager.sol";
import {VestingTreasury} from "../src/VestingTreasury.sol";

/// @title AETHRION Genesis testnet deployment (AETHRION 2.0)
/// @notice Deploys the Genesis contracts (plus a fresh token and
///         vesting treasury in the fresh-token variant), wires them
///         together, funds the presale reserve, the public sale reserve
///         and the allocation buckets from the token supply, and hands
///         ownership of every newly deployed contract to the owner
///         (multisig) address.
///
///         Two variants, selected by REUSE_V2_TOKEN:
///           A. REUSE_V2_TOKEN=0 (fresh token, default): deploys a fresh
///              AethrionToken (1B minted to the deployer) and a fresh
///              VestingTreasury, then funds ALL buckets per the
///              AETHRION 2.0 9-way allocation plan (50M presale +
///              33.35M public sale + 100M vesting + 666.65M treasury
///              wallet + 50M marketing + 100M liquidity = 1,000M;
///              deployer ends at 0).
///           B. REUSE_V2_TOKEN=1: reuses the deployed v2 AethrionToken
///              (0x986875668336C8e08Ef8991738AEe30eA1CED14f) and deploys
///              the Genesis contracts, funding ONLY the 50M presale
///              reserve from the deployer's on-chain balance
///              (650,080,000 v2 tokens at the Phase 4 check). The
///              multisig buckets are skipped in this variant: the
///              multisig addresses do not exist yet. The public sale
///              is deployed but left UNFUNDED in this variant: fund it
///              with 33.35M v2 tokens before its claims open.
///
///         2.0 funding note — the public sale's 33.35M is FRONTED from
///         the deployer's placeholder pool at deploy time (variant A):
///         the placeholder pool is 666.65M, not 700M, because 33.35M
///         of it already went to the public sale. The presale holds
///         the full 50M reserve although its max allocation is only
///         16.65M; after the presale launches, the owner recovers the
///         never-allocated remainder (33.35M when all 333 claims are
///         used) to the deployer/treasury via
///         GenesisPresale.recoverRemainder, which restores the fronted
///         amount. The two sale contracts together hold exactly the
///         50M public-sale bucket of allocated tokens; the extra
///         33.35M sitting in the presale is an unallocated funding
///         float that returns to the deployer, never to a buyer.
///         The alternative — funding the presale with only 16.65M —
///         was rejected: the presale's launch() requires the full 50M
///         reserve, so a 16.65M funding would brick the presale.
///
///         Launch sequence (same Option 1 rule as v2): the presale runs
///         BEFORE minting opens. Both variants deploy with minting
///         DISABLED and claims CLOSED — that is the contracts' default
///         state (mintingEnabled and claimsEnabled both start false),
///         and this script does not change it. The owner enables them
///         later, only when the launch sequence is approved:
///           1. Deploy (minting disabled, claims closed).
///           2. Owner opens claims with GenesisPresale.openClaims().
///           3. Presale smoke test: claim with a Genesis Pass, confirm
///              50,000 tokens reserved and the 0.001 / 0.009 BNB split.
///           4. Owner launches with GenesisPresale.launch() (requires
///              the full 50M reserve funded; callable once).
///           5. Owner recovers the presale remainder to the deployer/
///              treasury (restores the 33.35M fronted to the public sale).
///           6. Owner sets the public sale priority window with
///              PublicSale.setPriorityEnd() and opens claims with
///              PublicSale.openClaims().
///           7. Public sale smoke test: claim with a Standard NFT in
///              the priority window, confirm 50,000 tokens reserved
///              and the 0.0015 / 0.0135 BNB split.
///           8. Owner launches with PublicSale.launch() (requires the
///              full 33.35M reserve funded; callable once).
///           9. Owner enables minting with AethrionGenesisNFT.
///              enableMinting() when the mint is approved.
///
///         NOTE: unlike the v2 Presale, the Genesis presale and the
///         public sale have NO time window for claims — claims are
///         gated by claimsEnabled, not by start/end timestamps. The
///         public sale's priority window is a separate timestamp
///         (priorityEnd) that only gates WHO may claim, not whether
///         claims are open. There are no PRESALE_START / PRESALE_END
///         inputs.
///
///         PREP ONLY until the user gives the testnet go-ahead at the
///         Phase 5 gate. The script REFUSES chain 56 (mainnet): it runs
///         only on BSC Testnet (97) or a local anvil chain (31337).
///
///         Every input the user has not decided yet is an environment
///         variable — nothing is hardcoded. Required:
///           OWNER             multisig / owner address (receives
///                             ownership of all newly deployed contracts)
///           TREASURY          treasury address (mint + presale BNB
///                             proceeds; also the NFT contract's treasury)
///           ROYALTY_RECEIVER  NFT royalty receiver (EIP-2981, 5%)
///         Optional:
///           REUSE_V2_TOKEN    0 = fresh token, full funding (default);
///                             1 = reuse the v2 token, presale only.
///           V2_TOKEN_ADDRESS  v2 token address (default: the deployed
///                             v2 AethrionToken on BSC Testnet).
///           TREASURY_WALLET   multisig treasury wallet (default:
///                             deployer — placeholder until the multisig
///                             exists; variant A only).
///           MARKETING_WALLET  multisig marketing wallet (default:
///                             deployer; variant A only).
///           LIQUIDITY_WALLET  multisig liquidity wallet (default:
///                             deployer; variant A only).
///           BASE_URI          NFT metadata base URI, e.g. ipfs://<cid>/
///                             Empty = base URI is NOT set; metadata stays
///                             unrevealed until the owner sets it later.
///
///         Run (anvil dry run):
///           anvil --port 8545
///           OWNER=0x... TREASURY=0x... ROYALTY_RECEIVER=0x... \
///             forge script script/DeployGenesis.s.sol \
///             --rpc-url http://127.0.0.1:8545 --sender <deployer>
///         Run (BSC Testnet simulation, no broadcast):
///           ... forge script script/DeployGenesis.s.sol \
///             --rpc-url <testnet-rpc> --sender <deployer> \
///             --with-gas-price "1 gwei" --priority-gas-price 100000000
///         Run (BSC Testnet, after the user approves at the Phase 5 gate):
///           ... forge script script/DeployGenesis.s.sol --rpc-url <testnet-rpc> \
///             --broadcast --account <keystore> [--verify --etherscan-api-key <key>]
contract DeployGenesis is Script {
    // Deployed v2 AethrionToken on BSC Testnet (chain 97).
    address internal constant V2_TOKEN_ADDRESS_DEFAULT =
        0x986875668336C8e08Ef8991738AEe30eA1CED14f;

    uint256 internal constant PRESALE_RESERVE = 50_000_000 ether;
    uint256 internal constant PUBLIC_SALE_RESERVE = 33_350_000 ether;
    uint256 internal constant TEAM_ALLOCATION = 100_000_000 ether;
    // Placeholder pool: ecosystem 200M + treasury 120M + community 150M
    // + protocol utility 150M + strategic reserve 80M = 700M, minus the
    // 33.35M fronted to the public sale at deploy time (see the 2.0
    // funding note above). The presale remainder recovery after launch
    // restores the fronted 33.35M to the deployer/treasury.
    uint256 internal constant TREASURY_WALLET_ALLOCATION = 666_650_000 ether;
    uint256 internal constant MARKETING_ALLOCATION = 50_000_000 ether;
    uint256 internal constant LIQUIDITY_ALLOCATION = 100_000_000 ether;

    // State, not locals: run() is split across helpers so the compiler
    // never hits "stack too deep" with five contracts plus inputs.
    address internal _owner;
    address internal _treasury;
    address internal _royaltyReceiver;
    address internal _treasuryWallet;
    address internal _marketingWallet;
    address internal _liquidityWallet;
    string internal _baseURI;
    bool internal _reuseV2Token;
    address internal _v2Token;
    address internal _deployer;

    IERC20 internal _token;
    AethrionToken internal _freshToken;
    AethrionGenesisNFT internal _nft;
    ReferralManager internal _referrals;
    GenesisPresale internal _presale;
    PublicSale internal _publicSale;
    VestingTreasury internal _vesting;

    function run() external {
        uint256 chainId = block.chainid;
        require(
            chainId == 97 || chainId == 31337,
            "DeployGenesis: BSC Testnet (97) or anvil (31337) only - mainnet (56) refused"
        );

        _owner = vm.envAddress("OWNER");
        _treasury = vm.envAddress("TREASURY");
        _royaltyReceiver = vm.envAddress("ROYALTY_RECEIVER");
        _reuseV2Token = vm.envOr("REUSE_V2_TOKEN", uint256(0)) == 1;
        _v2Token = vm.envOr("V2_TOKEN_ADDRESS", V2_TOKEN_ADDRESS_DEFAULT);
        _baseURI = vm.envExists("BASE_URI") ? vm.envString("BASE_URI") : "";
        require(_owner != address(0), "DeployGenesis: OWNER is zero");
        require(_treasury != address(0), "DeployGenesis: TREASURY is zero");
        require(_royaltyReceiver != address(0), "DeployGenesis: ROYALTY_RECEIVER is zero");

        _deployer = msg.sender;
        // Multisig wallet placeholders default to the deployer until the
        // multisig exists (variant A only). They are read here so the
        // variant-B path never touches them.
        _treasuryWallet = vm.envOr("TREASURY_WALLET", _deployer);
        _marketingWallet = vm.envOr("MARKETING_WALLET", _deployer);
        _liquidityWallet = vm.envOr("LIQUIDITY_WALLET", _deployer);

        console.log("=== AETHRION Genesis deployment ===");
        console.log("chain id:", chainId);
        console.log("deployer:", _deployer);
        console.log("owner (multisig):", _owner);
        console.log("treasury:", _treasury);
        console.log("royalty receiver:", _royaltyReceiver);
        console.log("variant: reuse v2 token:", _reuseV2Token);
        if (_reuseV2Token) {
            console.log("v2 token:", _v2Token);
        } else {
            console.log("treasury wallet:", _treasuryWallet);
            console.log("marketing wallet:", _marketingWallet);
            console.log("liquidity wallet:", _liquidityWallet);
        }
        console.log("base URI set:", bytes(_baseURI).length > 0);

        vm.startBroadcast();
        _deployAll();
        _wireAndFund();
        _transferOwnership();
        vm.stopBroadcast();

        _printSummary(chainId);
    }

    function _deployAll() internal {
        if (_reuseV2Token) {
            // Variant B: the token already exists. Only the three
            // Genesis contracts are deployed, wired to the v2 token.
            _token = IERC20(_v2Token);
            console.log("Using v2 AethrionToken:", address(_token));
        } else {
            // Variant A: fresh token first — the deployer receives the
            // full 1B supply and funds every bucket from it below.
            _freshToken = new AethrionToken(_deployer);
            _token = IERC20(address(_freshToken));
            console.log("AethrionToken (fresh):", address(_token));

            // Fresh vesting treasury for the fresh token. Schedules are
            // created by the owner later, once beneficiaries are named.
            _vesting = new VestingTreasury(_token);
            console.log("VestingTreasury (fresh):", address(_vesting));
        }

        // NFT (royalty 5% to the receiver, treasury for paid-mint BNB).
        _nft = new AethrionGenesisNFT(_royaltyReceiver, _treasury);
        console.log("AethrionGenesisNFT:", address(_nft));

        // Referral manager (no constructor args; presale wired below).
        _referrals = new ReferralManager();
        console.log("ReferralManager:", address(_referrals));

        // Presale (token, NFT, treasury, referral manager).
        _presale = new GenesisPresale(_token, _nft, _treasury, address(_referrals));
        console.log("GenesisPresale:", address(_presale));

        // Public sale (token, NFT, treasury, referral manager).
        _publicSale = new PublicSale(_token, _nft, _treasury, address(_referrals));
        console.log("PublicSale:", address(_publicSale));
    }

    function _wireAndFund() internal {
        // Wire both sales into the referral manager. Without these
        // calls no claim on either sale can ever credit a referral
        // commission.
        _referrals.setPresale(address(_presale));
        _referrals.setPublicSale(address(_publicSale));

        if (_reuseV2Token) {
            // Variant B: fund ONLY the presale reserve from the
            // deployer's on-chain v2 balance. The multisig buckets are
            // skipped — the multisig addresses do not exist yet.
            require(
                _token.balanceOf(_deployer) >= PRESALE_RESERVE,
                "DeployGenesis: deployer lacks 50M v2 tokens for the presale reserve"
            );
            require(
                _token.transfer(address(_presale), PRESALE_RESERVE),
                "DeployGenesis: presale funding failed"
            );
            require(_presale.isFunded(), "DeployGenesis: presale not funded");
            console.log("NOTE: variant B funds the presale reserve only.");
            console.log("NOTE: multisig buckets skipped (no multisig yet).");
            console.log("NOTE: PublicSale deployed UNFUNDED: fund it with");
            console.log("NOTE: 33.35M v2 tokens before its claims open.");
        } else {
            // Variant A: fund every bucket per the 2.0 allocation plan.
            // 50M presale + 33.35M public sale + 100M vesting +
            // 666.65M treasury wallet + 50M marketing + 100M liquidity
            // = 1,000M. The public sale's 33.35M is fronted from the
            // placeholder pool (see the 2.0 funding note above); the
            // presale remainder recovery after launch restores it.
            require(
                _token.transfer(address(_presale), PRESALE_RESERVE),
                "DeployGenesis: presale funding failed"
            );
            require(_presale.isFunded(), "DeployGenesis: presale not funded");
            require(
                _token.transfer(address(_publicSale), PUBLIC_SALE_RESERVE),
                "DeployGenesis: public sale funding failed"
            );
            require(_publicSale.isFunded(), "DeployGenesis: public sale not funded");
            require(
                _token.transfer(address(_vesting), TEAM_ALLOCATION),
                "DeployGenesis: vesting funding failed"
            );
            require(
                _token.transfer(_treasuryWallet, TREASURY_WALLET_ALLOCATION),
                "DeployGenesis: treasury wallet funding failed"
            );
            require(
                _token.transfer(_marketingWallet, MARKETING_ALLOCATION),
                "DeployGenesis: marketing wallet funding failed"
            );
            require(
                _token.transfer(_liquidityWallet, LIQUIDITY_ALLOCATION),
                "DeployGenesis: liquidity wallet funding failed"
            );
            require(
                _token.balanceOf(address(_vesting)) == TEAM_ALLOCATION,
                "DeployGenesis: vesting balance mismatch"
            );
            // The deployer ends at 0 ONLY when the three multisig
            // wallets are distinct addresses. While they default to
            // the deployer (no multisig yet), the buckets assigned to
            // the deployer stay with the deployer: the self-transfers
            // above move nothing. So the expected remainder is the sum
            // of the buckets whose wallet IS the deployer, and the
            // check is that the deployer holds exactly that — no more,
            // no less. (The first version of this script required 0
            // unconditionally and reverted on every placeholder run:
            // the simulation caught it.)
            uint256 expectedRemainder;
            if (_treasuryWallet == _deployer) {
                expectedRemainder += TREASURY_WALLET_ALLOCATION;
            }
            if (_marketingWallet == _deployer) {
                expectedRemainder += MARKETING_ALLOCATION;
            }
            if (_liquidityWallet == _deployer) {
                expectedRemainder += LIQUIDITY_ALLOCATION;
            }
            require(
                _token.balanceOf(_deployer) == expectedRemainder,
                "DeployGenesis: deployer remainder mismatch after funding"
            );
            if (expectedRemainder > 0) {
                console.log("NOTE: deployer keeps the placeholder buckets:");
                console.log("NOTE: treasury + marketing + liquidity wallets");
                console.log("NOTE: are the deployer until the multisig exists.");
            }
        }

        // Metadata base URI, only when supplied. IPFS pinning is an
        // open decision; an empty BASE_URI leaves tokenURI unrevealed.
        if (bytes(_baseURI).length > 0) {
            _nft.setBaseURI(_baseURI);
        }

        // Minting and claims BOTH stay closed at deploy, in both
        // variants: mintingEnabled and claimsEnabled default to false
        // and this script does not enable them. The owner opens claims
        // and enables minting later, only when the launch sequence is
        // approved.
        console.log("NOTE: minting left disabled, claims left closed.");
        console.log("NOTE: owner opens them only when the launch sequence is approved.");
    }

    function _transferOwnership() internal {
        // Hand ownership of every NEWLY deployed contract to the owner
        // (multisig). After this the deployer can no longer pause,
        // close, withdraw or reconfigure anything.
        // Variant B deliberately does NOT transfer the v2 token: it
        // belongs to the live v2 deployment and this script must not
        // touch its ownership.
        if (!_reuseV2Token) {
            _freshToken.transferOwnership(_owner);
            _vesting.transferOwnership(_owner);
        }
        _nft.transferOwnership(_owner);
        _referrals.transferOwnership(_owner);
        _presale.transferOwnership(_owner);
        _publicSale.transferOwnership(_owner);
    }

    function _printSummary(uint256 chainId) internal view {
        console.log("=== Genesis deployment complete ===");
        console.log("chain id:", chainId);
        console.log("variant: reuse v2 token:", _reuseV2Token);
        console.log("token:", address(_token));
        console.log("AethrionGenesisNFT:", address(_nft));
        console.log("ReferralManager:", address(_referrals));
        console.log("GenesisPresale:", address(_presale));
        console.log("PublicSale:", address(_publicSale));
        if (!_reuseV2Token) {
            console.log("VestingTreasury:", address(_vesting));
        }
        console.log("presale funded (50M):", _presale.isFunded());
        console.log("public sale funded (33.35M):", _publicSale.isFunded());
        console.log("minting enabled:", _nft.mintingEnabled());
        console.log("claims open:", _presale.claimsEnabled());
        console.log("deployer token balance:", _token.balanceOf(_deployer));
        if (!_reuseV2Token) {
            console.log("NOTE: deployer holds only the placeholder buckets");
            console.log("NOTE: (treasury + marketing + liquidity wallets");
            console.log("NOTE: that default to the deployer). The full 1B is");
            console.log("NOTE: distributed across presale, public sale,");
            console.log("NOTE: vesting and the three wallets; move the");
            console.log("NOTE: placeholder buckets to the multisig once it");
            console.log("NOTE: exists. After the presale launches, recover");
            console.log("NOTE: its remainder to restore the 33.35M fronted");
            console.log("NOTE: to the public sale (see the 2.0 funding note).");
        } else {
            console.log("NOTE: deployer keeps its remaining v2 tokens.");
            console.log("NOTE: multisig buckets not funded in variant B.");
        }
        console.log("NOTE: claims are CLOSED and minting is DISABLED.");
        console.log("NOTE: owner opens them only when the launch sequence is approved.");
    }
}
