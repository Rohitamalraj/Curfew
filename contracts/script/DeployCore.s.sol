// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console2} from "forge-std/Script.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {TestUSDC} from "../src/TestUSDC.sol";
import {CurfewMandateRegistry} from "../src/CurfewMandateRegistry.sol";

/// @notice Step 1 on Robinhood testnet (46630): tUSDC, mandate registry, and the TSLA/AMD v4 pools at the live
///         Hyperliquid price. Vaults are deployed in step 2, once the Bloxchain accounts exist (vault.account is
///         immutable).
///
///   forge script script/DeployCore.s.sol --rpc-url robinhood_testnet --broadcast --slow
///   env: OWNER_PK, UNI_POOL_MANAGER, STOCK_TSLA, STOCK_AMD, PRICE_TSLA_E6, PRICE_AMD_E6 (USD price * 1e6)
contract DeployCore is Script {
    uint24 constant FEE = 3000;
    int24 constant SPACING = 60;

    function run() external {
        uint256 pk = vm.envUint("OWNER_PK");
        address owner = vm.addr(pk);
        IPoolManager pm = IPoolManager(vm.envAddress("UNI_POOL_MANAGER"));

        vm.startBroadcast(pk);

        TestUSDC usdc = new TestUSDC();
        usdc.mint(owner, 1_000_000e6);

        CurfewMandateRegistry reg = new CurfewMandateRegistry(owner);
        // Bootstrap: owner acts as CCIP receiver until CurfewCCIPReceiver is deployed (Day 4). Disclosed in README.
        reg.setCcipReceiver(owner);

        PoolKey memory tsla = _initPool(pm, vm.envAddress("STOCK_TSLA"), address(usdc), vm.envUint("PRICE_TSLA_E6"));
        PoolKey memory amd = _initPool(pm, vm.envAddress("STOCK_AMD"), address(usdc), vm.envUint("PRICE_AMD_E6"));

        vm.stopBroadcast();

        console2.log("TUSDC=%s", address(usdc));
        console2.log("MANDATE_REGISTRY=%s", address(reg));
        console2.log("TSLA pool currency0=%s", Currency.unwrap(tsla.currency0));
        console2.log("AMD  pool currency0=%s", Currency.unwrap(amd.currency0));
    }

    /// @param priceE6 USD per 1 whole stock token, scaled 1e6 (stock = 18 dec, tUSDC = 6 dec).
    function _initPool(IPoolManager pm, address stock, address usdc, uint256 priceE6)
        internal
        returns (PoolKey memory key)
    {
        bool stockIs0 = stock < usdc;
        key = PoolKey({
            currency0: Currency.wrap(stockIs0 ? stock : usdc),
            currency1: Currency.wrap(stockIs0 ? usdc : stock),
            fee: FEE,
            tickSpacing: SPACING,
            hooks: IHooks(address(0))
        });
        // raw price = currency1 units per currency0 unit; sqrtPriceX96 = sqrt(raw * 2^192)
        uint256 sqrtP = stockIs0
            ? Math.sqrt(Math.mulDiv(priceE6, 1 << 192, 1e18))
            : Math.sqrt(Math.mulDiv(1e18, 1 << 192, priceE6));
        pm.initialize(key, uint160(sqrtP));
    }
}
