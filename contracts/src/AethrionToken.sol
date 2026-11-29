// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title AETHRION Token (Contract A)
/// @notice BEP-20 compatible ERC-20 with a fixed 1,000,000,000 supply.
///         The full supply is minted once, at deployment, to the deployer.
///         There is no owner mint function and no hidden minting.
/// @dev Allocation accounting is recorded as public constants so the
///      published AETHRION 2.0 tokenomics can be verified on-chain: the
///      nine constants below are the 2.0 9-way split (public sale 50M,
///      liquidity 100M, ecosystem and builder grants 200M, treasury and
///      operations 120M, team and contributors 100M, marketing and
///      partnerships 50M, community and Genesis rewards 150M, protocol
///      utility and adoption 150M, strategic reserve 80M) and they sum
///      to MAX_SUPPLY. This supersedes the Genesis 7-way split
///      (presale 50M, liquidity 150M, ecosystem 250M, treasury 150M,
///      team 100M, marketing 50M, community 250M) recorded by the
///      previous version of this contract; the 7-way version is
///      preserved in git history (commit 2da30b4) and in the deployed
///      v4 token on BSC Testnet, which this change does not alter.
///      Distribution of the minted supply is a deployment-time
///      treasury action, not a contract function: no contract here
///      can mint or move tokens it does not hold.
///      NOTE: this token contract is shared by the v2 and Genesis
///      deployments. The v2 token already deployed on BSC Testnet
///      (chain 97) still records the OLD v2 split in its own constants;
///      this change affects only a future deployment of this contract
///      and does not change anything on-chain for v2 or for Genesis v4.
contract AethrionToken is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000_000 ether; // 1B tokens, 18 decimals

    // Allocation buckets (tokens, 18 decimals). AETHRION 2.0 9-way split.
    // Sum = 1,000,000,000.
    uint256 public constant ALLOCATION_PUBLIC_SALE = 50_000_000 ether;
    uint256 public constant ALLOCATION_LIQUIDITY = 100_000_000 ether;
    uint256 public constant ALLOCATION_ECOSYSTEM = 200_000_000 ether;
    uint256 public constant ALLOCATION_TREASURY = 120_000_000 ether;
    uint256 public constant ALLOCATION_TEAM = 100_000_000 ether;
    uint256 public constant ALLOCATION_MARKETING = 50_000_000 ether;
    uint256 public constant ALLOCATION_COMMUNITY = 150_000_000 ether; // community and Genesis rewards
    uint256 public constant ALLOCATION_PROTOCOL_UTILITY = 150_000_000 ether; // protocol utility and adoption
    uint256 public constant ALLOCATION_STRATEGIC_RESERVE = 80_000_000 ether;

    constructor(address initialHolder) ERC20("AETHRION", "AETHR") Ownable(msg.sender) {
        require(initialHolder != address(0), "AethrionToken: zero holder");
        _mint(initialHolder, MAX_SUPPLY);
    }
}
