// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {StateLibrary} from "@uniswap/v4-core/src/libraries/StateLibrary.sol";
import {TickMath} from "@uniswap/v4-core/src/libraries/TickMath.sol";
import {FullMath} from "@uniswap/v4-core/src/libraries/FullMath.sol";
import {SqrtPriceMath} from "@uniswap/v4-core/src/libraries/SqrtPriceMath.sol";
import {IPositionManager} from "v4-periphery/src/interfaces/IPositionManager.sol";
import {Actions} from "v4-periphery/src/libraries/Actions.sol";
import {LiquidityAmounts} from "v4-periphery/src/libraries/LiquidityAmounts.sol";
import {IAllowanceTransfer} from "permit2/src/interfaces/IAllowanceTransfer.sol";
import {ICurfewMandateRegistry} from "./interfaces/ICurfewMandateRegistry.sol";

/// @title CurfewVault
/// @notice The Uniswap-aware guard. Bloxchain's GuardController only whitelists (target, selector); every
///         amount / range / price rule lives here. One vault per ticker, holding one v4 position + idle tokens.
///
///         One-way rule:
///           - widen / pull / emergencyPull REDUCE risk -> never need the mandate.
///           - redeploy / redeployLarge ADD risk        -> need an active mandate, cooldown, fresh in-band
///             reference price, min width, and a cap on TOTAL position value (so repeated small redeploys
///             cannot add up past the small cap).
///         Funds can only ever leave to the governed account.
contract CurfewVault {
    using SafeERC20 for IERC20;
    using StateLibrary for IPoolManager;
    using PoolIdLibrary for PoolKey;

    // ---------------------------------------------------------------- immutables

    address public immutable account; // Bloxchain governed account (only caller)
    ICurfewMandateRegistry public immutable registry;
    bytes32 public immutable tickerNode; // namehash(tsla.curfew.eth)
    IPositionManager public immutable posm;
    IPoolManager public immutable poolManager;
    IAllowanceTransfer public immutable permit2;
    IERC20 public immutable token0;
    IERC20 public immutable token1;
    /// @notice Quote token (tUSDC). Mandate caps and position value are in its raw units, whichever side of the
    ///         pool it sorts to.
    IERC20 public immutable quote;
    bool internal immutable quoteIs1;

    PoolKey internal _key;
    PoolId public immutable poolId;

    // ---------------------------------------------------------------- state

    uint256 public tokenId; // 0 = no position
    int24 public tickLower;
    int24 public tickUpper;
    uint64 public lastDeRiskAt;

    /// @notice Reference price posted by a reporter key that is NOT the agent signer.
    address public priceReporter;
    uint160 public refSqrtPriceX96;
    uint64 public refUpdatedAt;
    uint32 public constant REF_MAX_AGE = 5 minutes;

    // ---------------------------------------------------------------- events

    event Widened(
        bytes32 indexed ticker, int24 oldLower, int24 oldUpper, int24 newLower, int24 newUpper, bytes32 reasonHash
    );
    event Pulled(bytes32 indexed ticker, uint16 bps, uint256 amount0, uint256 amount1, bytes32 reasonHash);
    event Redeployed(
        bytes32 indexed ticker, uint128 liquidity, int24 lower, int24 upper, uint256 valueQuote, bool large, bytes32 reasonHash
    );
    event ReturnedToAccount(address indexed token, uint256 amount);
    event ReferencePrice(uint160 sqrtPriceX96, uint64 at);
    event PriceReporterSet(address reporter);

    // ---------------------------------------------------------------- errors

    error NotAccount();
    error NotReporter();
    error MandateInactive();
    error NoPosition();
    error NotWider();
    error TooWide();
    error TooNarrow();
    error BadTicks();
    error BadBps();
    error CooldownActive(uint256 readyAt);
    error StaleReference();
    error PriceDeviation(uint256 bps);
    error CapExceeded(uint256 value, uint256 cap);
    error NotPoolToken();
    error ExposureIncreased(uint256 before, uint256 afterValue);

    modifier onlyAccount() {
        if (msg.sender != account) revert NotAccount();
        _;
    }

    constructor(
        address account_,
        ICurfewMandateRegistry registry_,
        bytes32 tickerNode_,
        IPositionManager posm_,
        IAllowanceTransfer permit2_,
        PoolKey memory key_,
        IERC20 quote_,
        address priceReporter_
    ) {
        account = account_;
        registry = registry_;
        tickerNode = tickerNode_;
        posm = posm_;
        poolManager = posm_.poolManager();
        permit2 = permit2_;
        _key = key_;
        poolId = key_.toId();
        token0 = IERC20(Currency.unwrap(key_.currency0));
        token1 = IERC20(Currency.unwrap(key_.currency1));
        if (quote_ != token0 && quote_ != token1) revert NotPoolToken();
        quote = quote_;
        quoteIs1 = quote_ == token1;
        priceReporter = priceReporter_;

        // v4 settles through Permit2: vault -> Permit2 -> PositionManager.
        token0.forceApprove(address(permit2_), type(uint256).max);
        token1.forceApprove(address(permit2_), type(uint256).max);
        permit2_.approve(address(token0), address(posm_), type(uint160).max, type(uint48).max);
        permit2_.approve(address(token1), address(posm_), type(uint160).max, type(uint48).max);
    }

    // ================================================================ RISK-REDUCING (no mandate needed)

    /// @notice Move the whole position to a range that contains the old one. Uses only the freed tokens.
    function widen(int24 newLower, int24 newUpper, bytes32 reasonHash) external onlyAccount {
        if (tokenId == 0) revert NoPosition();
        if (newLower > tickLower || newUpper < tickUpper) revert NotWider();
        if (newLower == tickLower && newUpper == tickUpper) revert NotWider();
        _checkTicks(newLower, newUpper);
        if (newUpper - newLower > registry.get(tickerNode).maxWidthTicks) revert TooWide();

        (int24 oldL, int24 oldU) = (tickLower, tickUpper);
        uint256 valueBefore = positionValueQuote();
        _reMintFreed(newLower, newUpper);
        uint256 valueAfter = positionValueQuote();
        if (valueAfter > valueBefore + 1) revert ExposureIncreased(valueBefore, valueAfter);
        lastDeRiskAt = uint64(block.timestamp);
        emit Widened(tickerNode, oldL, oldU, newLower, newUpper, reasonHash);
    }

    /// @notice Remove `bps` of the position's liquidity into the vault (tokens stay here, idle).
    function pull(uint16 bps, bytes32 reasonHash) external onlyAccount {
        _pull(bps, reasonHash);
    }

    function emergencyPull(bytes32 reasonHash) external onlyAccount {
        _pull(10_000, reasonHash);
    }

    // ================================================================ RISK-ADDING (mandate required)

    /// @notice Instant path: total position value after this call must stay <= maxRedeploySmall.
    function redeploy(int24 lower, int24 upper, uint128 liquidity, bytes32 reasonHash) external onlyAccount {
        _redeploy(lower, upper, liquidity, false, reasonHash);
    }

    /// @notice Held path (Bloxchain time-lock + owner approval): total value <= maxRedeployLarge.
    function redeployLarge(int24 lower, int24 upper, uint128 liquidity, bytes32 reasonHash) external onlyAccount {
        _redeploy(lower, upper, liquidity, true, reasonHash);
    }

    // ================================================================ NEUTRAL / ADMIN

    /// @notice Recipient is hard-coded to the governed account. Owner-only via Bloxchain permissions.
    function returnToAccount(address token, uint256 amount) external onlyAccount {
        if (token != address(token0) && token != address(token1)) revert NotPoolToken();
        IERC20(token).safeTransfer(account, amount);
        emit ReturnedToAccount(token, amount);
    }

    function setPriceReporter(address r) external onlyAccount {
        priceReporter = r;
        emit PriceReporterSet(r);
    }

    function postReferencePrice(uint160 sqrtPriceX96) external {
        if (msg.sender != priceReporter) revert NotReporter();
        refSqrtPriceX96 = sqrtPriceX96;
        refUpdatedAt = uint64(block.timestamp);
        emit ReferencePrice(sqrtPriceX96, uint64(block.timestamp));
    }

    // ================================================================ VIEWS

    function poolKey() external view returns (PoolKey memory) {
        return _key;
    }

    function positionLiquidity() public view returns (uint128) {
        return tokenId == 0 ? 0 : posm.getPositionLiquidity(tokenId);
    }

    /// @notice Value of the LP position (not idle tokens) in raw quote-token units at the current pool price.
    function positionValueQuote() public view returns (uint256) {
        uint128 liq = positionLiquidity();
        if (liq == 0) return 0;
        (uint160 sqrtP,,,) = poolManager.getSlot0(poolId);
        (uint256 a0, uint256 a1) = _amountsForLiquidity(sqrtP, tickLower, tickUpper, liq);
        return quoteIs1 ? a1 + _toToken1(a0, sqrtP) : a0 + _toToken0(a1, sqrtP);
    }

    /// @notice |pool - reference| / reference in bps (price, not sqrt price).
    function deviationBps() public view returns (uint256) {
        (uint160 sqrtP,,,) = poolManager.getSlot0(poolId);
        uint256 p = FullMath.mulDiv(sqrtP, sqrtP, 1 << 96);
        uint256 r = FullMath.mulDiv(refSqrtPriceX96, refSqrtPriceX96, 1 << 96);
        if (r == 0) return type(uint256).max;
        uint256 diff = p > r ? p - r : r - p;
        return FullMath.mulDiv(diff, 10_000, r);
    }

    // ================================================================ INTERNALS

    function _pull(uint16 bps, bytes32 reasonHash) internal {
        if (bps == 0 || bps > 10_000) revert BadBps();
        if (tokenId == 0) revert NoPosition();
        uint256 b0 = token0.balanceOf(address(this));
        uint256 b1 = token1.balanceOf(address(this));

        if (bps == 10_000) {
            _exitAll();
        } else {
            uint128 liq = uint128(uint256(posm.getPositionLiquidity(tokenId)) * bps / 10_000);
            bytes memory actions = abi.encodePacked(uint8(Actions.DECREASE_LIQUIDITY), uint8(Actions.TAKE_PAIR));
            bytes[] memory params = new bytes[](2);
            params[0] = abi.encode(tokenId, liq, uint128(0), uint128(0), bytes(""));
            params[1] = abi.encode(_key.currency0, _key.currency1, address(this));
            posm.modifyLiquidities(abi.encode(actions, params), block.timestamp);
        }

        lastDeRiskAt = uint64(block.timestamp);
        emit Pulled(
            tickerNode,
            bps,
            token0.balanceOf(address(this)) - b0,
            token1.balanceOf(address(this)) - b1,
            reasonHash
        );
    }

    function _redeploy(int24 lower, int24 upper, uint128 liquidity, bool large, bytes32 reasonHash) internal {
        if (!registry.isActive(tickerNode)) revert MandateInactive();
        ICurfewMandateRegistry.Mandate memory m = registry.get(tickerNode);

        uint256 readyAt = uint256(lastDeRiskAt) + m.cooldownSec;
        if (block.timestamp < readyAt) revert CooldownActive(readyAt);

        _checkTicks(lower, upper);
        if (upper - lower < m.minWidthTicks) revert TooNarrow();

        if (block.timestamp > uint256(refUpdatedAt) + REF_MAX_AGE) revert StaleReference();
        uint256 dev = deviationBps();
        if (dev > m.maxDeviationBps) revert PriceDeviation(dev);

        // Re-range: collapse the existing position into idle tokens, then mint the requested one.
        if (tokenId != 0) _exitAll();
        _mint(lower, upper, liquidity, token0.balanceOf(address(this)), token1.balanceOf(address(this)));

        // Cap on total exposure, not per-call amount: repeated instant redeploys can't exceed the small cap.
        uint256 value = positionValueQuote();
        uint256 cap = large ? m.maxRedeployLarge : m.maxRedeploySmall;
        if (value > cap) revert CapExceeded(value, cap);

        emit Redeployed(tickerNode, liquidity, lower, upper, value, large, reasonHash);
    }

    /// @dev Exit the position and re-mint ONLY what it released into [lower, upper]. Idle vault tokens are never
    ///      added by a risk-reducing call (that would be a redeploy without the mandate, cooldown or cap checks).
    function _reMintFreed(int24 lower, int24 upper) internal {
        uint256 before0 = token0.balanceOf(address(this));
        uint256 before1 = token1.balanceOf(address(this));
        _exitAll();
        uint256 freed0 = token0.balanceOf(address(this)) - before0;
        uint256 freed1 = token1.balanceOf(address(this)) - before1;
        (uint160 sqrtP,,,) = poolManager.getSlot0(poolId);
        uint128 liq = LiquidityAmounts.getLiquidityForAmounts(
            sqrtP, TickMath.getSqrtPriceAtTick(lower), TickMath.getSqrtPriceAtTick(upper), freed0, freed1
        );
        if (liq > 0) _mint(lower, upper, liq, freed0, freed1);
    }

    /// @dev Burn the whole position (removes liquidity + collects fees) into the vault.
    function _exitAll() internal {
        bytes memory actions = abi.encodePacked(uint8(Actions.BURN_POSITION), uint8(Actions.TAKE_PAIR));
        bytes[] memory params = new bytes[](2);
        params[0] = abi.encode(tokenId, uint128(0), uint128(0), bytes(""));
        params[1] = abi.encode(_key.currency0, _key.currency1, address(this));
        posm.modifyLiquidities(abi.encode(actions, params), block.timestamp);
        tokenId = 0;
    }

    function _mint(int24 lower, int24 upper, uint128 liquidity, uint256 max0, uint256 max1) internal {
        uint256 id = posm.nextTokenId();
        bytes memory actions = abi.encodePacked(uint8(Actions.MINT_POSITION), uint8(Actions.SETTLE_PAIR));
        bytes[] memory params = new bytes[](2);
        params[0] =
            abi.encode(_key, lower, upper, uint256(liquidity), uint128(max0), uint128(max1), address(this), bytes(""));
        params[1] = abi.encode(_key.currency0, _key.currency1);
        posm.modifyLiquidities(abi.encode(actions, params), block.timestamp);
        tokenId = id;
        tickLower = lower;
        tickUpper = upper;
    }

    function _checkTicks(int24 lower, int24 upper) internal view {
        int24 s = _key.tickSpacing;
        if (lower >= upper || lower % s != 0 || upper % s != 0) revert BadTicks();
        if (lower < TickMath.MIN_TICK || upper > TickMath.MAX_TICK) revert BadTicks();
    }

    function _amountsForLiquidity(uint160 sqrtP, int24 lower, int24 upper, uint128 liq)
        internal
        pure
        returns (uint256 a0, uint256 a1)
    {
        uint160 sA = TickMath.getSqrtPriceAtTick(lower);
        uint160 sB = TickMath.getSqrtPriceAtTick(upper);
        if (sqrtP <= sA) {
            a0 = SqrtPriceMath.getAmount0Delta(sA, sB, liq, false);
        } else if (sqrtP < sB) {
            a0 = SqrtPriceMath.getAmount0Delta(sqrtP, sB, liq, false);
            a1 = SqrtPriceMath.getAmount1Delta(sA, sqrtP, liq, false);
        } else {
            a1 = SqrtPriceMath.getAmount1Delta(sA, sB, liq, false);
        }
    }

    /// @dev token0 amount -> token1 units: a0 * P, with P = (sqrtP / 2^96)^2
    function _toToken1(uint256 a0, uint160 sqrtP) internal pure returns (uint256) {
        return FullMath.mulDiv(FullMath.mulDiv(a0, sqrtP, 1 << 96), sqrtP, 1 << 96);
    }

    /// @dev token1 amount -> token0 units: a1 / P
    function _toToken0(uint256 a1, uint160 sqrtP) internal pure returns (uint256) {
        return FullMath.mulDiv(FullMath.mulDiv(a1, 1 << 96, sqrtP), 1 << 96, sqrtP);
    }
}
