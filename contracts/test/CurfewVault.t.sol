// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {PosmTestSetup} from "v4-periphery/test/shared/PosmTestSetup.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {StateLibrary} from "@uniswap/v4-core/src/libraries/StateLibrary.sol";
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {PositionConfig} from "v4-periphery/test/shared/PositionConfig.sol";
import {FullMath} from "@uniswap/v4-core/src/libraries/FullMath.sol";
import {TickMath} from "@uniswap/v4-core/src/libraries/TickMath.sol";
import {CurfewVault} from "../src/CurfewVault.sol";
import {CurfewMandateRegistry} from "../src/CurfewMandateRegistry.sol";
import {ICurfewMandateRegistry} from "../src/interfaces/ICurfewMandateRegistry.sol";

contract CurfewVaultTest is PosmTestSetup {
    using StateLibrary for IPoolManager;
    using PoolIdLibrary for PoolKey;

    CurfewVault vault;
    CurfewMandateRegistry reg;
    PoolKey pkey;

    address account = makeAddr("bloxchainAccount");
    address reporter = makeAddr("reporter");
    address ccip = makeAddr("ccip");
    address relayer = makeAddr("relayer");
    bytes32 node = keccak256("tsla.curfew.eth");

    int24 constant SPACING = 60;
    uint160 constant SQRT_1_1 = 79228162514264337593543950336;

    function setUp() public {
        deployFreshManagerAndRouters();
        deployMintAndApprove2Currencies();
        deployAndApprovePosm(manager);

        pkey = PoolKey(currency0, currency1, 3000, SPACING, IHooks(address(0)));
        manager.initialize(pkey, SQRT_1_1);

        // A passive LP so swaps have depth.
        mint(_cfg(-6000, 6000), 1_000e18, address(this), "");
        vm.warp(1_796_000_000); // realistic clock (Dec 2026)

        reg = new CurfewMandateRegistry(address(this));
        reg.setCcipReceiver(ccip);
        reg.setRelayer(relayer);
        vm.prank(ccip);
        reg.ccipWrite(node, _mandate());

        vault = new CurfewVault(account, reg, node, lpm, permit2, pkey, IERC20(Currency.unwrap(currency1)), reporter);
        IERC20(Currency.unwrap(currency0)).transfer(address(vault), 100e18);
        IERC20(Currency.unwrap(currency1)).transfer(address(vault), 100e18);

        _postRef(SQRT_1_1);
        vm.prank(account);
        vault.redeploy(-600, 600, 100e18, "seed");
    }

    // ------------------------------------------------------------ helpers

    function _cfg(int24 l, int24 u) internal view returns (PositionConfig memory) {
        return PositionConfig({poolKey: pkey, tickLower: l, tickUpper: u});
    }

    function _mandate() internal view returns (ICurfewMandateRegistry.Mandate memory) {
        return ICurfewMandateRegistry.Mandate({
            active: true,
            expiry: uint64(block.timestamp + 30 days),
            maxRedeploySmall: 20e18,
            maxRedeployLarge: 150e18,
            cooldownSec: 900,
            maxDeviationBps: 150,
            minWidthTicks: 600,
            maxWidthTicks: 20_000,
            version: 1
        });
    }

    function _postRef(uint160 s) internal {
        vm.prank(reporter);
        vault.postReferencePrice(s);
    }

    function _afterCooldown() internal {
        vm.warp(block.timestamp + 901);
        (uint160 s,,,) = _slot0();
        _postRef(s);
    }

    function _slot0() internal view returns (uint160, int24, uint24, uint24) {
        return manager.getSlot0(pkey.toId());
    }

    // ------------------------------------------------------------ access

    function test_onlyAccount() public {
        vm.expectRevert(CurfewVault.NotAccount.selector);
        vault.pull(5000, "");
        vm.expectRevert(CurfewVault.NotAccount.selector);
        vault.returnToAccount(Currency.unwrap(currency0), 1);
    }

    function test_returnToAccount_onlyToAccount() public {
        vm.prank(account);
        vault.returnToAccount(Currency.unwrap(currency1), 1e18);
        assertEq(IERC20(Currency.unwrap(currency1)).balanceOf(account), 1e18);
    }

    // ------------------------------------------------------------ de-risk

    function test_pullHalf() public {
        uint128 before = vault.positionLiquidity();
        vm.prank(account);
        vault.pull(5000, "earnings in 30m");
        assertEq(vault.positionLiquidity(), before / 2 + before % 2);
    }

    function test_emergencyPull() public {
        vm.prank(account);
        vault.emergencyPull("divergence");
        assertEq(vault.tokenId(), 0);
        assertEq(vault.positionLiquidity(), 0);
    }

    function test_widen() public {
        vm.prank(account);
        vault.widen(-3000, 3000, "pre-event");
        assertEq(vault.tickLower(), -3000);
        assertEq(vault.tickUpper(), 3000);
        assertGt(vault.positionLiquidity(), 0);
    }

    function test_widen_mustContainOldRange() public {
        vm.prank(account);
        vm.expectRevert(CurfewVault.NotWider.selector);
        vault.widen(-300, 3000, "");
    }

    function test_widen_maxWidth() public {
        vm.prank(account);
        vm.expectRevert(CurfewVault.TooWide.selector);
        vault.widen(-12000, 12000, "");
    }

    function test_deRisk_worksWhenRevoked() public {
        vm.prank(relayer);
        reg.relayerRevoke(node);
        vm.startPrank(account);
        vault.widen(-1200, 1200, "");
        vault.pull(5000, "");
        vault.emergencyPull("");
        vm.stopPrank();
    }

    // ------------------------------------------------------------ add risk

    function test_redeploy_revertsWhenRevoked() public {
        vm.prank(account);
        vault.emergencyPull("");
        _afterCooldown();
        vm.prank(relayer);
        reg.relayerRevoke(node);
        vm.prank(account);
        vm.expectRevert(CurfewVault.MandateInactive.selector);
        vault.redeploy(-600, 600, 10e18, "");
    }

    function test_redeploy_cooldown() public {
        vm.prank(account);
        vault.emergencyPull("");
        vm.prank(account);
        vm.expectRevert();
        vault.redeploy(-600, 600, 10e18, "");
    }

    function test_redeploy_smallCapOnTotalExposure() public {
        vm.prank(account);
        vault.emergencyPull("");
        _afterCooldown();
        // ~ 3e18 value per 100e18 liquidity at +-600 ticks; 1000e18 liq ~ 60e18 value > 20e18 small cap
        vm.prank(account);
        vm.expectPartialRevert(CurfewVault.CapExceeded.selector);
        vault.redeploy(-600, 600, 1000e18, "");

        // Same size is fine through the held path.
        vm.prank(account);
        vault.redeployLarge(-600, 600, 1000e18, "");
    }

    /// Gap fix: repeated instant redeploys cannot ratchet past the small cap.
    function test_redeploy_repeatCannotExceedSmallCap() public {
        vm.prank(account);
        vault.redeploy(-600, 600, 300e18, ""); // within cap (setUp has no de-risk yet)
        vm.prank(account);
        vm.expectPartialRevert(CurfewVault.CapExceeded.selector);
        vault.redeploy(-600, 600, 400e18, "");
    }

    function test_redeploy_minWidth() public {
        vm.prank(account);
        vm.expectRevert(CurfewVault.TooNarrow.selector);
        vault.redeploy(-240, 240, 10e18, "");
    }

    function test_redeploy_staleReference() public {
        vm.warp(block.timestamp + 6 minutes);
        vm.prank(account);
        vm.expectRevert(CurfewVault.StaleReference.selector);
        vault.redeploy(-600, 600, 10e18, "");
    }

    function test_redeploy_deviation() public {
        _postRef(TickMath.getSqrtPriceAtTick(500)); // reference ~5% above pool
        vm.prank(account);
        vm.expectPartialRevert(CurfewVault.PriceDeviation.selector);
        vault.redeploy(-600, 600, 10e18, "");
    }

    function test_reporterOnly() public {
        vm.prank(account);
        vm.expectRevert(CurfewVault.NotReporter.selector);
        vault.postReferencePrice(SQRT_1_1);
    }

    /// Regression: caps must be measured in the quote token even when it sorts to currency0
    /// (on Robinhood testnet tUSDC sorts below TSLA, so the TSLA pool has quote = currency0).
    function test_valueInQuote_whenQuoteIsCurrency0() public {
        vm.prank(account);
        vault.emergencyPull("");
        // Move the pool to ~ price 2 (token1 per token0) so the two denominations differ.
        swap(pkey, false, -1e18, ""); // sell token1 for token0 -> price of token0 rises
        (uint160 s,,,) = manager.getSlot0(pkey.toId());

        CurfewVault v0 = new CurfewVault(account, reg, node, lpm, permit2, pkey, IERC20(Currency.unwrap(currency0)), reporter);
        IERC20(Currency.unwrap(currency0)).transfer(address(v0), 100e18);
        IERC20(Currency.unwrap(currency1)).transfer(address(v0), 100e18);
        vm.prank(reporter);
        v0.postReferencePrice(s);
        vm.prank(reporter);
        vault.postReferencePrice(s);
        vm.warp(block.timestamp + 901);
        vm.prank(reporter);
        v0.postReferencePrice(s);
        vm.prank(reporter);
        vault.postReferencePrice(s);

        vm.prank(account);
        v0.redeploy(-600, 600, 100e18, "");
        vm.prank(account);
        vault.redeploy(-600, 600, 100e18, "");

        uint256 inQuote0 = v0.positionValueQuote();
        uint256 inQuote1 = vault.positionValueQuote();
        uint256 p = FullMath.mulDiv(FullMath.mulDiv(1e18, s, 1 << 96), s, 1 << 96); // token1 per 1e18 token0
        // value in token1 == value in token0 * price  (within rounding)
        assertApproxEqRel(inQuote1, inQuote0 * p / 1e18, 1e15);
        assertTrue(p != 1e18);
    }

    function test_quoteMustBePoolToken() public {
        vm.expectRevert(CurfewVault.NotPoolToken.selector);
        new CurfewVault(account, reg, node, lpm, permit2, pkey, IERC20(address(0xBEEF)), reporter);
    }

    /// Regression: widen is risk-reducing, so it must re-mint only the tokens the old position released and
    /// never pull in idle vault funds (found live on Robinhood testnet: widen+pull left the position ~as large).
    function test_widen_neverAddsIdleFunds() public {
        // setUp: 100e18 liquidity in the position, the rest of the 100e18/100e18 deposit idle in the vault.
        uint256 idle0 = IERC20(Currency.unwrap(currency0)).balanceOf(address(vault));
        assertGt(idle0, 50e18);
        uint256 before = vault.positionValueQuote();

        vm.prank(account);
        vault.widen(-3000, 3000, "pre-event");

        assertLe(vault.positionValueQuote(), before + 1);
        assertGe(IERC20(Currency.unwrap(currency0)).balanceOf(address(vault)), idle0 - 1);
    }

    function test_widenThenPull_reducesExposure() public {
        uint256 before = vault.positionValueQuote();
        vm.startPrank(account);
        vault.widen(-3000, 3000, "");
        vault.pull(6000, "");
        vm.stopPrank();
        assertLe(vault.positionValueQuote(), before * 41 / 100);
    }
}
