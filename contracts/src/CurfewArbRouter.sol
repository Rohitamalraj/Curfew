// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IUnlockCallback} from "@uniswap/v4-core/src/interfaces/callback/IUnlockCallback.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {BalanceDelta} from "@uniswap/v4-core/src/types/BalanceDelta.sol";
import {StateLibrary} from "@uniswap/v4-core/src/libraries/StateLibrary.sol";
import {SwapParams} from "@uniswap/v4-core/src/types/PoolOperation.sol";

/// @title CurfewArbRouter
/// @notice Minimal v4 swap router for the demo: the arb bot moves a pool to the live reference price
///         (`swapToPrice`), and judges play the "informed trader" (`swapExactIn`). Caller pays / receives.
contract CurfewArbRouter is IUnlockCallback {
    using SafeERC20 for IERC20;
    using StateLibrary for IPoolManager;
    using PoolIdLibrary for PoolKey;

    IPoolManager public immutable manager;

    struct Call {
        address payer;
        PoolKey key;
        bool zeroForOne;
        int256 amountSpecified;
        uint160 limit;
    }

    event Swapped(address indexed trader, bytes32 indexed poolId, int128 amount0, int128 amount1);

    error NotManager();
    error AlreadyAtPrice();
    error TooLittleOut(uint256 out, uint256 minOut);

    constructor(IPoolManager m) {
        manager = m;
    }

    /// @notice Swap until the pool reaches `targetSqrtPriceX96` (or `maxIn` is spent).
    function swapToPrice(PoolKey calldata key, uint160 targetSqrtPriceX96, uint256 maxIn)
        external
        returns (int128 amount0, int128 amount1)
    {
        (uint160 cur,,,) = manager.getSlot0(key.toId());
        if (cur == targetSqrtPriceX96) revert AlreadyAtPrice();
        bool zeroForOne = targetSqrtPriceX96 < cur; // selling token0 lowers the price
        return _swap(Call(msg.sender, key, zeroForOne, -int256(maxIn), targetSqrtPriceX96), 0);
    }

    /// @notice Plain exact-input swap with slippage floor (the judge's "informed trader" button).
    function swapExactIn(PoolKey calldata key, bool zeroForOne, uint256 amountIn, uint256 minOut)
        external
        returns (int128 amount0, int128 amount1)
    {
        uint160 limit = zeroForOne ? 4295128740 : 1461446703485210103287273052203988822378723970341;
        return _swap(Call(msg.sender, key, zeroForOne, -int256(amountIn), limit), minOut);
    }

    function _swap(Call memory c, uint256 minOut) internal returns (int128 amount0, int128 amount1) {
        BalanceDelta d = abi.decode(manager.unlock(abi.encode(c)), (BalanceDelta));
        amount0 = d.amount0();
        amount1 = d.amount1();
        uint256 out = uint256(int256(c.zeroForOne ? amount1 : amount0));
        if (out < minOut) revert TooLittleOut(out, minOut);
        emit Swapped(msg.sender, keccak256(abi.encode(c.key)), amount0, amount1);
    }

    function unlockCallback(bytes calldata data) external returns (bytes memory) {
        if (msg.sender != address(manager)) revert NotManager();
        Call memory c = abi.decode(data, (Call));
        BalanceDelta d = manager.swap(
            c.key, SwapParams(c.zeroForOne, c.amountSpecified, c.limit), ""
        );
        _settle(c.key.currency0, c.payer, d.amount0());
        _settle(c.key.currency1, c.payer, d.amount1());
        return abi.encode(d);
    }

    function _settle(Currency cur, address payer, int128 amt) internal {
        if (amt < 0) {
            manager.sync(cur);
            IERC20(Currency.unwrap(cur)).safeTransferFrom(payer, address(manager), uint256(int256(-amt)));
            manager.settle();
        } else if (amt > 0) {
            manager.take(cur, payer, uint256(int256(amt)));
        }
    }
}
