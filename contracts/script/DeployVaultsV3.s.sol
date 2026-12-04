// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console2} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IPositionManager} from "v4-periphery/src/interfaces/IPositionManager.sol";
import {IAllowanceTransfer} from "permit2/src/interfaces/IAllowanceTransfer.sol";
import {CurfewVault} from "../src/CurfewVault.sol";
import {ICurfewMandateRegistry} from "../src/interfaces/ICurfewMandateRegistry.sol";

/// @notice v3 vaults: widen re-mints only the tokens the old position released (never idle funds).
///         Funds are migrated from the v1 vaults by scripts/src/migrateVaults.ts through the Bloxchain account.
contract DeployVaultsV3 is Script {
    function run() external {
        uint256 pk = vm.envUint("OWNER_PK");
        address usdc = vm.envAddress("TUSDC");
        address reporter = vm.addr(vm.envUint("PRICE_REPORTER_PK"));
        IPositionManager posm = IPositionManager(vm.envAddress("UNI_POSITION_MANAGER"));
        IAllowanceTransfer permit2 = IAllowanceTransfer(vm.envAddress("PERMIT2"));
        ICurfewMandateRegistry reg = ICurfewMandateRegistry(vm.envAddress("MANDATE_REGISTRY"));

        vm.startBroadcast(pk);
        _deploy("tsla", vm.envAddress("STOCK_TSLA"), vm.envAddress("ACCOUNT_TSLA"), usdc, reporter, posm, permit2, reg);
        _deploy("amd", vm.envAddress("STOCK_AMD"), vm.envAddress("ACCOUNT_AMD"), usdc, reporter, posm, permit2, reg);
        vm.stopBroadcast();
    }

    function _deploy(
        string memory label,
        address stock,
        address account,
        address usdc,
        address reporter,
        IPositionManager posm,
        IAllowanceTransfer permit2,
        ICurfewMandateRegistry reg
    ) internal {
        bool s0 = stock < usdc;
        PoolKey memory key = PoolKey(
            Currency.wrap(s0 ? stock : usdc), Currency.wrap(s0 ? usdc : stock), 3000, 60, IHooks(address(0))
        );
        CurfewVault v = new CurfewVault(account, reg, namehash(label), posm, permit2, key, IERC20(usdc), reporter);
        console2.log("%s VAULT=%s", label, address(v));
    }

    function namehash(string memory label) public pure returns (bytes32 node) {
        node = keccak256(abi.encodePacked(bytes32(0), keccak256("eth")));
        node = keccak256(abi.encodePacked(node, keccak256("curfew")));
        node = keccak256(abi.encodePacked(node, keccak256(bytes(label))));
    }
}
