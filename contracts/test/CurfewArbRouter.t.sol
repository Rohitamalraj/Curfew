// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {Deployers} from "@uniswap/v4-core/test/utils/Deployers.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {StateLibrary} from "@uniswap/v4-core/src/libraries/StateLibrary.sol";
import {TickMath} from "@uniswap/v4-core/src/libraries/TickMath.sol";
import {CurfewArbRouter} from "../src/CurfewArbRouter.sol";

contract CurfewArbRouterTest is Test, Deployers {
    using StateLibrary for IPoolManager;
    using PoolIdLibrary for PoolKey;

    CurfewArbRouter router;
    PoolKey pkey;

    function setUp() public {
        deployFreshManagerAndRouters();
        deployMintAndApprove2Currencies();
        (pkey,) = initPoolAndAddLiquidity(currency0, currency1, IHooks(address(0)), 3000, SQRT_PRICE_1_1);
        router = new CurfewArbRouter(manager);
        IERC20(Currency.unwrap(currency0)).approve(address(router), type(uint256).max);
        IERC20(Currency.unwrap(currency1)).approve(address(router), type(uint256).max);
    }

    function test_swapToPrice_up_and_down() public {
        uint160 up = TickMath.getSqrtPriceAtTick(60);
        router.swapToPrice(pkey, up, 1e30);
        (uint160 s,,,) = manager.getSlot0(pkey.toId());
        assertEq(s, up);

        uint160 down = TickMath.getSqrtPriceAtTick(-120);
        router.swapToPrice(pkey, down, 1e30);
        (s,,,) = manager.getSlot0(pkey.toId());
        assertEq(s, down);
    }

    function test_swapToPrice_respectsMaxIn() public {
        router.swapToPrice(pkey, TickMath.getSqrtPriceAtTick(6000), 1e6); // tiny budget
        (, int24 tick,,) = manager.getSlot0(pkey.toId());
        assertLt(tick, 10);
    }

    function test_swapExactIn_minOut() public {
        vm.expectRevert();
        router.swapExactIn(pkey, true, 1e15, 1e18);
        router.swapExactIn(pkey, true, 1e15, 0);
    }
}
