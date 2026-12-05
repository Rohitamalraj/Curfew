// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console2} from "forge-std/Script.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {StateLibrary} from "@uniswap/v4-core/src/libraries/StateLibrary.sol";
import {TickMath} from "@uniswap/v4-core/src/libraries/TickMath.sol";
import {IPositionManager} from "v4-periphery/src/interfaces/IPositionManager.sol";
import {Actions} from "v4-periphery/src/libraries/Actions.sol";
import {LiquidityAmounts} from "v4-periphery/src/libraries/LiquidityAmounts.sol";
import {IAllowanceTransfer} from "permit2/src/interfaces/IAllowanceTransfer.sol";
import {CurfewVault} from "../src/CurfewVault.sol";
import {ICurfewMandateRegistry} from "../src/interfaces/ICurfewMandateRegistry.sol";

/// @notice One new fleet member, driven by scripts/src/addTicker.ts. Env: ADD_LABEL, ADD_STOCK, ADD_ACCOUNT,
///         ADD_PRICE_E6 (reference price), ADD_VAULT_STOCK / ADD_PASSIVE_STOCK (18-dec amounts).
///         1. init the stock/tUSDC v4 pool at the reference price (skipped if it exists)
///         2. deploy the CurfewVault bound to the Bloxchain account
///         3. fund the vault, mint the passive control LP (+-600 ticks) from the owner
///         The mandate is NOT written here: it comes from ENS via CCIP, like every other grant.
interface IHasPermit2 {
    function permit2() external view returns (IAllowanceTransfer);
}

contract AddTicker is Script {
    using StateLibrary for IPoolManager;
    using PoolIdLibrary for PoolKey;

    uint24 constant FEE = 3000;
    int24 constant SPACING = 60;
    int24 constant HALF_RANGE = 600;

    function run() external {
        uint256 pk = vm.envUint("OWNER_PK");
        address owner = vm.addr(pk);
        IPositionManager posm = IPositionManager(vm.envAddress("UNI_POSITION_MANAGER"));
        IAllowanceTransfer permit2 = IHasPermit2(address(posm)).permit2();
        IPoolManager pm = posm.poolManager();
        address usdc = vm.envAddress("TUSDC");
        address stock = vm.envAddress("ADD_STOCK");
        string memory label = vm.envString("ADD_LABEL");

        bool s0 = stock < usdc;
        PoolKey memory key = PoolKey(Currency.wrap(s0 ? stock : usdc), Currency.wrap(s0 ? usdc : stock), FEE, SPACING, IHooks(address(0)));

        vm.startBroadcast(pk);
        (uint160 sqrtP,,,) = pm.getSlot0(key.toId());
        if (sqrtP == 0) {
            uint256 priceE6 = vm.envUint("ADD_PRICE_E6");
            sqrtP = uint160(s0 ? Math.sqrt(Math.mulDiv(priceE6, 1 << 192, 1e18)) : Math.sqrt(Math.mulDiv(1e18, 1 << 192, priceE6)));
            pm.initialize(key, sqrtP);
            console2.log("POOL_INIT=1");
        }
        (, int24 tick,,) = pm.getSlot0(key.toId());

        CurfewVault vault = new CurfewVault(
            vm.envAddress("ADD_ACCOUNT"), ICurfewMandateRegistry(vm.envAddress("MANDATE_REGISTRY")), namehash(label),
            posm, permit2, key, IERC20(usdc), vm.addr(vm.envUint("PRICE_REPORTER_PK"))
        );
        console2.log("VAULT=%s", address(vault));

        uint256 vStock = vm.envUint("ADD_VAULT_STOCK");
        uint256 pStock = vm.envUint("ADD_PASSIVE_STOCK");
        uint256 vUsdc = _toUsdc(vStock, sqrtP, s0) * 12 / 10;
        uint256 pUsdc = _toUsdc(pStock, sqrtP, s0) * 12 / 10;
        IERC20(stock).transfer(address(vault), vStock);
        IERC20(usdc).transfer(address(vault), vUsdc);

        for (uint256 i; i < 2; i++) {
            address t = i == 0 ? stock : usdc;
            IERC20(t).approve(address(permit2), type(uint256).max);
            permit2.approve(t, address(posm), type(uint160).max, type(uint48).max);
        }
        int24 center = (tick / SPACING) * SPACING;
        int24 lo = center - HALF_RANGE;
        int24 hi = center + HALF_RANGE;
        (uint256 a0, uint256 a1) = s0 ? (pStock, pUsdc) : (pUsdc, pStock);
        uint128 liq = LiquidityAmounts.getLiquidityForAmounts(sqrtP, TickMath.getSqrtPriceAtTick(lo), TickMath.getSqrtPriceAtTick(hi), a0, a1);
        uint256 passiveId = posm.nextTokenId();
        bytes memory actions = abi.encodePacked(uint8(Actions.MINT_POSITION), uint8(Actions.SETTLE_PAIR));
        bytes[] memory params = new bytes[](2);
        params[0] = abi.encode(key, lo, hi, uint256(liq), uint128(a0), uint128(a1), owner, bytes(""));
        params[1] = abi.encode(key.currency0, key.currency1);
        posm.modifyLiquidities(abi.encode(actions, params), block.timestamp + 600);
        vm.stopBroadcast();
        console2.log("PASSIVE_TOKEN=%s", passiveId);
    }

    function _toUsdc(uint256 amt, uint160 sqrtP, bool stockIs0) internal pure returns (uint256) {
        uint256 pX96 = uint256(sqrtP) * uint256(sqrtP) >> 96;
        return stockIs0 ? amt * pX96 >> 96 : (amt << 96) / pX96;
    }

    function namehash(string memory label) public pure returns (bytes32 node) {
        node = keccak256(abi.encodePacked(bytes32(0), keccak256("eth")));
        node = keccak256(abi.encodePacked(node, keccak256("curfew")));
        node = keccak256(abi.encodePacked(node, keccak256(bytes(label))));
    }
}
