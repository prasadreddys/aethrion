// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {DeployGenesis} from "../script/DeployGenesis.s.sol";

/// @notice Funding-plan test (Task A): runs the DeployGenesis deploy
///         script's funding logic in-process (variant A, fresh token)
///         and asserts the final balances, so a later edit to the
///         script's funding amounts breaks this test instead of
///         silently changing the plan. The expected values are
///         HARDCODED here, not the script's constants: if a funding
///         constant in the script changes, the script funds a
///         different amount and this test fails. The test inherits
///         the script so it runs the script's actual _deployAll /
///         _wireAndFund / _transferOwnership (same constants, same
///         order) and can read the script's internal state (deployed
///         addresses, deployer).
///
///         Why not run() itself: run() calls vm.startBroadcast()
///         with no args, which broadcasts from forge's default
///         sender (0x1804c8AB1F12E6bbf3894d4083f33e07309d1f38), while
///         _deployer is run()'s msg.sender. In a test those differ,
///         so the funding transfers (sent from the broadcaster, who
///         holds nothing) revert with ERC20InsufficientBalance.
///         Pranking run()'s caller to the default sender does not
///         work either: "broadcasting and pranks are not compatible".
///         So the test calls the internal helpers directly, with
///         _deployer set to this test contract, which holds the 1B
///         and sends the funding transfers. The funding code
///         exercised is the script's own, not a copy.
contract DeployFundingTest is Test, DeployGenesis {
    // Hardcoded funding plan (variant A). These must match the
    // script's constants; a mismatch fails the test.
    uint256 internal constant EXPECTED_PRESALE = 50_000_000 ether;
    uint256 internal constant EXPECTED_PUBLIC_SALE = 33_350_000 ether;
    uint256 internal constant EXPECTED_VESTING = 850_000_000 ether;
    uint256 internal constant EXPECTED_DEPLOYER = 66_650_000 ether;
    uint256 internal constant EXPECTED_TOTAL = 1_000_000_000 ether;

    address internal _testOwner;
    address internal _testTreasury;
    address internal _testRoyaltyReceiver;
    address internal _testFeeRecipient;

    function setUp() public {
        // Four distinct addresses, none of them the deployer (the
        // deployer is this test contract, which holds the 1B and
        // sends the funding transfers).
        _testOwner = makeAddr("owner");
        _testTreasury = makeAddr("treasury");
        _testRoyaltyReceiver = makeAddr("royaltyReceiver");
        _testFeeRecipient = makeAddr("feeRecipient");
        // run()'s inputs, set directly (run() itself is not called,
        // see the contract notice): variant A, no base URI.
        _owner = _testOwner;
        _treasury = _testTreasury;
        _royaltyReceiver = _testRoyaltyReceiver;
        _feeRecipient = _testFeeRecipient;
        _reuseV2Token = false;
        _baseURI = "";
        _deployer = address(this);
    }

    /// @notice Variant A funding plan, in the script's order:
    ///         presale 50M, public sale 33.35M, vesting 850M, deployer
    ///         remainder 66.65M. Total 1,000M.
    function test_variantAFundingPlan() public {
        _deployAll();
        _wireAndFund();
        _transferOwnership();

        // Final balances (hardcoded expectations).
        assertEq(
            _token.balanceOf(address(_presale)),
            EXPECTED_PRESALE,
            "presale balance"
        );
        assertEq(
            _token.balanceOf(address(_publicSale)),
            EXPECTED_PUBLIC_SALE,
            "public sale balance"
        );
        assertEq(
            _token.balanceOf(address(_vesting)),
            EXPECTED_VESTING,
            "vesting balance"
        );
        assertEq(
            _token.balanceOf(_deployer),
            EXPECTED_DEPLOYER,
            "deployer remainder"
        );
        // The four destinations hold the whole supply.
        uint256 total = _token.balanceOf(address(_presale))
            + _token.balanceOf(address(_publicSale))
            + _token.balanceOf(address(_vesting))
            + _token.balanceOf(_deployer);
        assertEq(total, EXPECTED_TOTAL, "total across the four destinations");
        assertEq(_token.totalSupply(), EXPECTED_TOTAL, "total supply");

        // Both sales funded.
        assertTrue(_presale.isFunded(), "presale funded");
        assertTrue(_publicSale.isFunded(), "public sale funded");

        // Marketplace deployed, wired to the NFT, gate closed, fee
        // recipient is the FEE_RECIPIENT (not the deployer, not the
        // treasury).
        assertTrue(address(_marketplace) != address(0), "marketplace deployed");
        assertEq(
            address(_marketplace.nft()),
            address(_nft),
            "marketplace wired to NFT"
        );
        assertFalse(_marketplace.mintClosed(), "mint gate closed");
        assertFalse(_marketplace.presaleClosed(), "presale gate closed");
        assertFalse(_marketplace.activated(), "marketplace not activated");
        assertEq(
            _marketplace.feeRecipient(),
            _testFeeRecipient,
            "fee recipient is FEE_RECIPIENT"
        );
        assertTrue(
            _marketplace.feeRecipient() != _deployer,
            "fee recipient is not the deployer"
        );
        assertTrue(
            _marketplace.feeRecipient() != _testTreasury,
            "fee recipient is not the treasury"
        );

        // Royalty receiver is the ROYALTY_RECEIVER (not the deployer).
        (address receiver,) = _nft.royaltyInfo(1, 1 ether);
        assertEq(
            receiver,
            _testRoyaltyReceiver,
            "royalty receiver is ROYALTY_RECEIVER"
        );
        assertTrue(receiver != _deployer, "royalty receiver is not the deployer");

        // Ownership handed to the owner wallet on every contract.
        assertEq(_freshToken.owner(), _testOwner, "token owner");
        assertEq(_vesting.owner(), _testOwner, "vesting owner");
        assertEq(_nft.owner(), _testOwner, "nft owner");
        assertEq(_referrals.owner(), _testOwner, "referral owner");
        assertEq(_presale.owner(), _testOwner, "presale owner");
        assertEq(_publicSale.owner(), _testOwner, "public sale owner");
        assertEq(_marketplace.owner(), _testOwner, "marketplace owner");
    }
}
