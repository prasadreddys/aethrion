// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Referral Manager
/// @notice 10% referral commission in BNB on each successful token
///         claim, on BOTH sales: Genesis presale (buyer pays 0.010 BNB,
///         referrer earns 0.001 BNB, project keeps 0.009 BNB) and public
///         sale (buyer pays 0.015 BNB, referrer earns 0.0015 BNB,
///         project keeps 0.0135 BNB). Commissions accrue as withdrawable
///         balances (pull pattern) so a failed direct transfer never
///         loses a commission: a failed withdrawal restores the balance
///         and the referrer can retry. Commissions are tracked per sale
///         (presale and public sale buckets) as well as in aggregate.
/// @dev One permanent referrer per buyer wallet ACROSS both sales: the
///      first referrer is stored forever and later claims on either
///      sale keep crediting that referrer, even if a different code is
///      passed. Self-referrals revert. Only the two authorised sale
///      contracts can record claims, so free mints, standard NFT
///      purchases, failed transactions and already-completed purchases
///      can never earn a commission: there is no backfill function and
///      no other entry point. The expected commission depends on the
///      caller: 0.001 BNB from the presale, 0.0015 BNB from the public
///      sale; a wrong amount reverts.
///      Deliberately NOT pausable: commissions are user funds, and an
///      owner pause must never freeze a referrer's withdrawal. New
///      commissions stop when the sale itself is paused or closed.
///      The referral "code" for a referrer is the referrer's own address:
///      unique by construction, no registry needed. The frontend builds
///      links as `?ref=<referrer address>`.
contract ReferralManager is Ownable, ReentrancyGuard {
    uint256 public constant COMMISSION = 0.001 ether; // per successful presale claim
    uint256 public constant PUBLIC_SALE_COMMISSION = 0.0015 ether; // per successful public sale claim

    address public presale;
    address public publicSale;

    mapping(address => address) public referrerOf; // buyer => permanent referrer
    mapping(address => uint256) public presaleWithdrawable; // referrer => accrued presale BNB
    mapping(address => uint256) public publicSaleWithdrawable; // referrer => accrued public sale BNB
    mapping(address => uint256) public totalEarned; // referrer => lifetime BNB (both sales)
    mapping(address => uint256) public presaleEarned; // referrer => lifetime presale BNB
    mapping(address => uint256) public publicSaleEarned; // referrer => lifetime public sale BNB
    mapping(address => uint256) public referralCount; // referrer => successful referred claims (both sales)
    mapping(address => uint256) public presaleReferralCount; // referrer => presale referred claims
    mapping(address => uint256) public publicSaleReferralCount; // referrer => public sale referred claims

    uint256 public totalReferrals; // both sales
    uint256 public totalPresaleReferrals;
    uint256 public totalPublicSaleReferrals;
    uint256 public totalCommissionsPaid; // both sales
    uint256 public totalPresaleCommissionsPaid;
    uint256 public totalPublicSaleCommissionsPaid;
    /// @notice Total BNB owed to referrers (sum of all withdrawable
    ///         balances). The contract balance should equal this; any
    ///         excess is force-sent BNB (REF-02) and is rescuable.
    uint256 public totalOwed;

    event PresaleSet(address indexed presale);
    event PublicSaleSet(address indexed publicSale);
    event ReferrerSet(address indexed buyer, address indexed referrer);
    event ReferralRecorded(address indexed buyer, address indexed referrer, address indexed sale, uint256 commission);
    event CommissionWithdrawn(address indexed referrer, uint256 amount);
    event ExcessRescued(uint256 amount);

    error NotSale();
    error SelfReferral();
    error NoReferrer();
    error IncorrectCommission();
    error NothingToWithdraw();
    error WithdrawFailed();
    error AlreadySet();
    error NothingToRescue();
    error RescueFailed();

    modifier onlySale() {
        if (msg.sender != presale && msg.sender != publicSale) revert NotSale();
        _;
    }

    constructor() Ownable(msg.sender) {}

    /// @notice Point the presale contract. Set-once (REF-01): once
    ///         set, it cannot be re-pointed. Re-pointing to a wrong
    ///         contract would brick referred claims, because the
    ///         recorded commission would go to a contract that is
    ///         not the real sale.
    function setPresale(address _presale) external onlyOwner {
        require(_presale != address(0), "ReferralManager: zero presale");
        if (presale != address(0)) revert AlreadySet();
        presale = _presale;
        emit PresaleSet(_presale);
    }

    /// @notice Point the public sale contract. Set-once (REF-01),
    ///         same reason as setPresale.
    function setPublicSale(address _publicSale) external onlyOwner {
        require(_publicSale != address(0), "ReferralManager: zero public sale");
        if (publicSale != address(0)) revert AlreadySet();
        publicSale = _publicSale;
        emit PublicSaleSet(_publicSale);
    }

    /// @notice Total withdrawable commission for a referrer, both sales
    ///         combined. Same ABI as the previous single-balance getter.
    function withdrawable(address referrer) public view returns (uint256) {
        return presaleWithdrawable[referrer] + publicSaleWithdrawable[referrer];
    }

    /// @notice Resolve the effective referrer for `buyer` given the
    ///         `passed` code (an address). A stored referrer always wins;
    ///         otherwise the passed address applies unless it is the
    ///         buyer (self-referral) or zero. The stored referrer is
    ///         shared across both sales: a buyer referred on the
    ///         presale keeps that referrer on the public sale.
    function resolveReferrer(address buyer, address passed) public view returns (address) {
        address stored = referrerOf[buyer];
        if (stored != address(0)) return stored;
        if (passed == address(0)) return address(0);
        if (passed == buyer) revert SelfReferral();
        return passed;
    }

    /// @notice Record one successful claim's commission. Authorised sale
    ///         contracts only. The caller sends exactly its sale's
    ///         commission in BNB (0.001 presale, 0.0015 public sale).
    ///         The effective referrer is the buyer's permanent referrer
    ///         if one exists, otherwise `referrer` (stored permanently
    ///         on first use, across both sales).
    function recordClaim(address buyer, address referrer) external payable onlySale returns (address effective) {
        uint256 commission = msg.sender == presale ? COMMISSION : PUBLIC_SALE_COMMISSION;
        if (msg.value != commission) revert IncorrectCommission();
        effective = referrerOf[buyer];
        if (effective == address(0)) {
            if (referrer == address(0)) revert NoReferrer();
            if (referrer == buyer) revert SelfReferral();
            referrerOf[buyer] = referrer;
            effective = referrer;
            emit ReferrerSet(buyer, referrer);
        }
        if (msg.sender == presale) {
            presaleWithdrawable[effective] += msg.value;
            presaleEarned[effective] += msg.value;
            presaleReferralCount[effective] += 1;
            totalPresaleReferrals += 1;
        } else {
            publicSaleWithdrawable[effective] += msg.value;
            publicSaleEarned[effective] += msg.value;
            publicSaleReferralCount[effective] += 1;
            totalPublicSaleReferrals += 1;
        }
        totalEarned[effective] += msg.value;
        referralCount[effective] += 1;
        totalReferrals += 1;
        totalOwed += msg.value; // REF-02: track the total owed
        emit ReferralRecorded(buyer, effective, msg.sender, msg.value);
    }

    /// @notice Withdraw all accrued commission (both sales combined).
    ///         Pull pattern with checks-effects-interactions: both
    ///         per-sale balances are zeroed before the transfer, and a
    ///         failed transfer restores them, so the commission is never
    ///         lost. Per-sale paid totals are attributed exactly from
    ///         the per-sale balances paid.
    function withdraw() external nonReentrant {
        uint256 presaleAmount = presaleWithdrawable[msg.sender];
        uint256 publicSaleAmount = publicSaleWithdrawable[msg.sender];
        uint256 amount = presaleAmount + publicSaleAmount;
        if (amount == 0) revert NothingToWithdraw();
        presaleWithdrawable[msg.sender] = 0;
        publicSaleWithdrawable[msg.sender] = 0;
        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) {
            presaleWithdrawable[msg.sender] = presaleAmount;
            publicSaleWithdrawable[msg.sender] = publicSaleAmount;
            revert WithdrawFailed();
        }
        totalPresaleCommissionsPaid += presaleAmount;
        totalPublicSaleCommissionsPaid += publicSaleAmount;
        totalCommissionsPaid += amount;
        totalOwed -= amount; // REF-02: the paid commission is no longer owed
        emit CommissionWithdrawn(msg.sender, amount);
    }

    /// @notice Rescue force-sent BNB (REF-02). The contract has no
    ///         receive/fallback, so BNB can only arrive via recordClaim
    ///         (counted in totalOwed) or forced in (selfdestruct /
    ///         coinbase). Any balance above totalOwed is excess and
    ///         goes to the owner. Owner only.
    function rescueExcess() external onlyOwner nonReentrant {
        uint256 excess = address(this).balance - totalOwed;
        if (excess == 0) revert NothingToRescue();
        (bool ok,) = owner().call{value: excess}("");
        if (!ok) revert RescueFailed();
        emit ExcessRescued(excess);
    }

    /// @notice The referral code for a referrer, derived from the
    ///         referrer's address. The frontend uses the address itself
    ///         in links; this hash is the canonical code form.
    function referralCode(address referrer) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(referrer));
    }
}
