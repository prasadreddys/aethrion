// SPDX-License-Identifier: MIT
// RETIRED v1 deploy script. Superseded by contracts/script/DeployGenesis.s.sol
// (v5, 9-way allocation). Do not run.
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {AethrionToken} from "../src/AethrionToken.sol";
import {AethrionNFT} from "../src/AethrionNFT.sol";
import {MintController} from "../src/MintController.sol";
import {RewardDistributor} from "../src/RewardDistributor.sol";
import {Presale} from "../src/Presale.sol";
import {Marketplace} from "../src/Marketplace.sol";
import {VestingTreasury} from "../src/VestingTreasury.sol";

/// @title AETHRION testnet deployment
/// @notice Deploys all seven contracts in dependency order, wires them
///         together, funds the reward reserve and the presale allocation
///         from the freshly minted supply, and hands ownership of every
///         module to the owner (multisig) address.
///
///         Option 1 launch sequence (agreed 26 Nov 2026): the presale is
///         the early-bird sale and runs BEFORE minting opens. So by
///         default this script does NOT enable minting. The sequence is:
///           1. Deploy (minting disabled, presale open per its window).
///           2. Presale smoke test: buy 1 unit, confirm 30,000 tokens.
///           3. Owner closes the presale with Presale.setWindow to a
///              past window (or waits for the window to end).
///           4. Owner calls MintController.enableMinting().
///           5. Mint smoke tests: free mint pays 25,000 tokens, paid
///              mint pays 25,000 tokens per NFT.
///         ENABLE_MINTING=1 restores the old behaviour (minting enabled
///         inside the deploy) for a one-shot deploy; leave it unset or 0
///         for the Option 1 sequence.
///
///         PREP ONLY until the user gives the testnet go-ahead. The script
///         REFUSES chain 56 (mainnet): it runs only on BSC Testnet (97)
///         or a local anvil chain (31337).
///
///         Every input the user has not decided yet is an environment
///         variable — nothing is hardcoded. Required:
///           OWNER             multisig / owner address (receives ownership of all 7 contracts)
///           TREASURY          treasury address (mint + presale BNB proceeds)
///           FEE_RECIPIENT     marketplace fee recipient
///           ROYALTY_RECEIVER  NFT royalty receiver (EIP-2981, 5%)
///           PRESALE_START     presale start, unix timestamp
///           PRESALE_END       presale end, unix timestamp (must be after start)
///         Optional:
///           ENABLE_MINTING    0 = deploy with minting disabled (default,
///                             Option 1 sequence); 1 = enable minting in
///                             the deploy, as before.
///           BASE_URI          NFT metadata base URI, e.g. ipfs://<cid>/
///                             Empty = base URI is NOT set; metadata stays
///                             unrevealed until the owner sets it later.
///
///         Funding (from the deployer's 1B minted supply):
///           RewardDistributor  200,000,000  (must hold the full reserve
///                                            BEFORE minting can be enabled)
///           Presale            150,000,000  (presale allocation)
///           Deployer keeps    650,000,000  (ecosystem 200M + liquidity 150M
///                                            + community 100M + treasury 100M
///                                            + team 50M + marketing 50M)
///         The remaining 650M is a treasury action after deployment, not a
///         contract function: the deployer/owner distributes it per the
///         published allocation (team via VestingTreasury schedules).
///
///         Run (anvil dry run):
///           anvil --port 8545
///           OWNER=0x... TREASURY=0x... FEE_RECIPIENT=0x... ROYALTY_RECEIVER=0x... \
///             PRESALE_START=<ts> PRESALE_END=<ts> BASE_URI= \
///             forge script script/Deploy.s.sol --rpc-url http://127.0.0.1:8545 \
///             --broadcast --unlocked --sender <deployer>
///         Run (BSC Testnet, after the user approves):
///           ... forge script script/Deploy.s.sol --rpc-url <testnet-rpc> \
///             --broadcast --account <keystore> [--verify --etherscan-api-key <key>]
contract Deploy is Script {
    uint256 internal constant REWARD_RESERVE = 200_000_000 ether;
    uint256 internal constant PRESALE_ALLOCATION = 150_000_000 ether;

    // State, not locals: run() is split across helpers so the compiler
    // never hits "stack too deep" with seven contracts plus six inputs.
    address internal _owner;
    address internal _treasury;
    address internal _feeRecipient;
    address internal _royaltyReceiver;
    uint256 internal _presaleStart;
    uint256 internal _presaleEnd;
    string internal _baseURI;
    bool internal _enableMinting;
    address internal _deployer;

    AethrionToken internal _token;
    AethrionNFT internal _nft;
    RewardDistributor internal _distributor;
    MintController internal _controller;
    Presale internal _presale;
    Marketplace internal _marketplace;
    VestingTreasury internal _vesting;

    function run() external {
        uint256 chainId = block.chainid;
        require(
            chainId == 97 || chainId == 31337,
            "Deploy: BSC Testnet (97) or anvil (31337) only - mainnet (56) refused"
        );

        _owner = vm.envAddress("OWNER");
        _treasury = vm.envAddress("TREASURY");
        _feeRecipient = vm.envAddress("FEE_RECIPIENT");
        _royaltyReceiver = vm.envAddress("ROYALTY_RECEIVER");
        _presaleStart = vm.envUint("PRESALE_START");
        _presaleEnd = vm.envUint("PRESALE_END");
        _baseURI = vm.envExists("BASE_URI") ? vm.envString("BASE_URI") : "";
        _enableMinting = vm.envOr("ENABLE_MINTING", uint256(0)) == 1;
        require(_owner != address(0), "Deploy: OWNER is zero");
        require(_treasury != address(0), "Deploy: TREASURY is zero");
        require(_feeRecipient != address(0), "Deploy: FEE_RECIPIENT is zero");
        require(_royaltyReceiver != address(0), "Deploy: ROYALTY_RECEIVER is zero");
        require(_presaleEnd > _presaleStart, "Deploy: PRESALE_END must be after PRESALE_START");

        _deployer = msg.sender;
        console.log("=== AETHRION deployment ===");
        console.log("chain id:", chainId);
        console.log("deployer:", _deployer);
        console.log("owner (multisig):", _owner);
        console.log("treasury:", _treasury);
        console.log("fee recipient:", _feeRecipient);
        console.log("royalty receiver:", _royaltyReceiver);
        console.log("presale start:", _presaleStart);
        console.log("presale end:", _presaleEnd);
        console.log("base URI set:", bytes(_baseURI).length > 0);
        console.log("enable minting in deploy:", _enableMinting);

        vm.startBroadcast();
        _deployAll();
        _wireAndFund();
        _transferOwnership();
        vm.stopBroadcast();

        _printSummary(chainId);
    }

    function _deployAll() internal {
        // 1. Token first: the deployer receives the full 1B supply and
        //    funds the two modules from it below.
        _token = new AethrionToken(_deployer);
        console.log("AethrionToken:", address(_token));

        // 2. NFT (royalty 5% to the receiver, set in the constructor).
        _nft = new AethrionNFT(_royaltyReceiver);
        console.log("AethrionNFT:", address(_nft));

        // 3. Reward distributor (holds the 200M reserve).
        _distributor = new RewardDistributor(_token);
        console.log("RewardDistributor:", address(_distributor));

        // 4. Mint controller (needs NFT + distributor + token + treasury).
        _controller = new MintController(_nft, _distributor, _token, _treasury);
        console.log("MintController:", address(_controller));

        // 5. Presale (window is immutable after deploy except via setWindow).
        _presale = new Presale(_token, _treasury, _presaleStart, _presaleEnd);
        console.log("Presale:", address(_presale));

        // 6. Marketplace (activation gate stays closed until mint + presale close).
        _marketplace = new Marketplace(_nft, _feeRecipient);
        console.log("Marketplace:", address(_marketplace));

        // 7. Vesting / treasury (schedules are created by the owner later).
        _vesting = new VestingTreasury(_token);
        console.log("VestingTreasury:", address(_vesting));
    }

    function _wireAndFund() internal {
        // Wire the controller into the NFT and the distributor.
        // Without these two calls no mint can ever distribute a reward.
        _nft.setMintController(address(_controller));
        _distributor.setMintController(address(_controller));

        // Fund the modules from the deployer's minted supply.
        require(_token.transfer(address(_distributor), REWARD_RESERVE), "Deploy: distributor funding failed");
        require(_token.transfer(address(_presale), PRESALE_ALLOCATION), "Deploy: presale funding failed");
        require(_distributor.isFunded(), "Deploy: distributor not funded");

        // Metadata base URI, only when supplied. IPFS pinning is an
        // open decision; an empty BASE_URI leaves tokenURI unrevealed.
        if (bytes(_baseURI).length > 0) {
            _nft.setBaseURI(_baseURI);
        }

        // Enable minting only when ENABLE_MINTING=1. The Option 1
        // sequence leaves minting disabled so the presale runs and
        // closes first; the owner enables minting afterwards. The gate
        // reverts unless the distributor holds the full 200M reserve
        // (checked above).
        if (_enableMinting) {
            _controller.enableMinting();
            require(_controller.mintingEnabled(), "Deploy: minting not enabled");
        } else {
            console.log("NOTE: minting left disabled (ENABLE_MINTING=0).");
            console.log("NOTE: owner enables it after the presale closes.");
        }
    }

    function _transferOwnership() internal {
        // Hand ownership of every module to the owner (multisig).
        // After this the deployer can no longer pause, close, withdraw
        // or reconfigure anything.
        _token.transferOwnership(_owner);
        _nft.transferOwnership(_owner);
        _distributor.transferOwnership(_owner);
        _controller.transferOwnership(_owner);
        _presale.transferOwnership(_owner);
        _marketplace.transferOwnership(_owner);
        _vesting.transferOwnership(_owner);
    }

    function _printSummary(uint256 chainId) internal view {
        console.log("=== Deployment complete ===");
        console.log("chain id:", chainId);
        console.log("AethrionToken:", address(_token));
        console.log("AethrionNFT:", address(_nft));
        console.log("RewardDistributor:", address(_distributor));
        console.log("MintController:", address(_controller));
        console.log("Presale:", address(_presale));
        console.log("Marketplace:", address(_marketplace));
        console.log("VestingTreasury:", address(_vesting));
        console.log("distributor funded (200M):", _distributor.isFunded());
        console.log("minting enabled:", _controller.mintingEnabled());
        console.log("deployer token balance:", _token.balanceOf(_deployer));
        console.log("NOTE: deployer still holds 650M - distribute per the");
        console.log("published allocation (team via VestingTreasury).");
        console.log("NOTE: marketplace is NOT activated - it opens only");
        console.log("after mint + presale close, by owner decision.");
    }
}
