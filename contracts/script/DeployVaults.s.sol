// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console2} from "forge-std/Script.sol";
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
import {CurfewMandateRegistry} from "../src/CurfewMandateRegistry.sol";
import {ICurfewMandateRegistry} from "../src/interfaces/ICurfewMandateRegistry.sol";

/// @notice Step 2: per ticker, deploy CurfewVault bound to its Bloxchain account, sync an initial mandate
///         (owner = bootstrap CCIP receiver), fund the vault, and mint the PASSIVE control LP from the owner.
///         The Curfew LP itself is opened later by the agent through Bloxchain (vault.redeploy).
contract DeployVaults is Script {
    using StateLibrary for IPoolManager;
    using PoolIdLibrary for PoolKey;

    uint24 constant FEE = 3000;
    int24 constant SPACING = 60;
    int24 constant HALF_RANGE = 600; // passive LP: +-600 ticks (~ +-6%)

    IPositionManager posm;
    IAllowanceTransfer permit2;
    IPoolManager pm;
    CurfewMandateRegistry reg;
    address usdc;
    address owner;

    function run() external {
        uint256 pk = vm.envUint("OWNER_PK");
        owner = vm.addr(pk);
        posm = IPositionManager(vm.envAddress("UNI_POSITION_MANAGER"));
        permit2 = IAllowanceTransfer(vm.envAddress("PERMIT2"));
        pm = posm.poolManager();
        reg = CurfewMandateRegistry(vm.envAddress("MANDATE_REGISTRY"));
        usdc = vm.envAddress("TUSDC");
        address reporter = vm.addr(vm.envUint("PRICE_REPORTER_PK"));

        vm.startBroadcast(pk);
        IERC20(usdc).approve(address(permit2), type(uint256).max);
        permit2.approve(usdc, address(posm), type(uint160).max, type(uint48).max);

        _ticker("tsla", vm.envAddress("STOCK_TSLA"), vm.envAddress("ACCOUNT_TSLA"), reporter);
        _ticker("amd", vm.envAddress("STOCK_AMD"), vm.envAddress("ACCOUNT_AMD"), reporter);
        vm.stopBroadcast();
    }

    function _ticker(string memory label, address stock, address account, address reporter) internal {
        PoolKey memory key = _key(stock);
        bytes32 node = namehash(label);

        CurfewVault vault = new CurfewVault(account, reg, node, posm, permit2, key, IERC20(usdc), reporter);

        reg.ccipWrite(
            node,
            ICurfewMandateRegistry.Mandate({
                active: true,
                expiry: uint64(block.timestamp + 60 days),
                maxRedeploySmall: 400e6, // instant path: total position value <= $400
                maxRedeployLarge: 5_000e6, // held path
                cooldownSec: 600,
                maxDeviationBps: 150,
                minWidthTicks: 600,
                maxWidthTicks: 24_000,
                version: 1
            })
        );

        // Split the owner's stock: half to the vault, half to the passive LP.
        uint256 stockBal = IERC20(stock).balanceOf(owner);
        uint256 half = stockBal / 2;
        (uint160 sqrtP, int24 tick,,) = pm.getSlot0(key.toId());
        uint256 usdcForHalf = _stockToUsdc(half, sqrtP, Currency.unwrap(key.currency0) == stock) * 12 / 10;

        IERC20(stock).transfer(address(vault), half);
        IERC20(usdc).transfer(address(vault), usdcForHalf);

        (uint256 passiveId, uint128 liq, int24 lo, int24 hi) =
            _passive(key, stock, stockBal - half, usdcForHalf, sqrtP, tick);

        console2.log("--- %s", label);
        console2.log("VAULT=%s", address(vault));
        console2.log("node:");
        console2.logBytes32(node);
        console2.log("passive tokenId=%s  range=[%s,%s]", passiveId, vm.toString(lo), vm.toString(hi));
        console2.log("passive liquidity=%s", liq);
    }

    function _passive(PoolKey memory key, address stock, uint256 stockAmt, uint256 usdcAmt, uint160 sqrtP, int24 tick)
        internal
        returns (uint256 passiveId, uint128 liq, int24 lo, int24 hi)
    {
        IERC20(stock).approve(address(permit2), type(uint256).max);
        permit2.approve(stock, address(posm), type(uint160).max, type(uint48).max);
        int24 center = (tick / SPACING) * SPACING;
        lo = center - HALF_RANGE;
        hi = center + HALF_RANGE;
        (uint256 a0, uint256 a1) =
            Currency.unwrap(key.currency0) == stock ? (stockAmt, usdcAmt) : (usdcAmt, stockAmt);
        liq = LiquidityAmounts.getLiquidityForAmounts(
            sqrtP, TickMath.getSqrtPriceAtTick(lo), TickMath.getSqrtPriceAtTick(hi), a0, a1
        );
        passiveId = posm.nextTokenId();
        bytes memory actions = abi.encodePacked(uint8(Actions.MINT_POSITION), uint8(Actions.SETTLE_PAIR));
        bytes[] memory params = new bytes[](2);
        params[0] = abi.encode(key, lo, hi, uint256(liq), uint128(a0), uint128(a1), owner, bytes(""));
        params[1] = abi.encode(key.currency0, key.currency1);
        posm.modifyLiquidities(abi.encode(actions, params), block.timestamp + 600);
    }

    function _key(address stock) internal view returns (PoolKey memory) {
        bool s0 = stock < usdc;
        return PoolKey(
            Currency.wrap(s0 ? stock : usdc), Currency.wrap(s0 ? usdc : stock), FEE, SPACING, IHooks(address(0))
        );
    }

    function _stockToUsdc(uint256 amt, uint160 sqrtP, bool stockIs0) internal pure returns (uint256) {
        uint256 pX96 = uint256(sqrtP) * uint256(sqrtP) >> 96; // currency1 per currency0, X96
        return stockIs0 ? amt * pX96 >> 96 : (amt << 96) / pX96;
    }

    /// @notice namehash("<label>.curfew.eth")
    function namehash(string memory label) public pure returns (bytes32 node) {
        node = keccak256(abi.encodePacked(bytes32(0), keccak256("eth")));
        node = keccak256(abi.encodePacked(node, keccak256("curfew")));
        node = keccak256(abi.encodePacked(node, keccak256(bytes(label))));
    }
}
