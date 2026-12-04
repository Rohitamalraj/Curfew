// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console2} from "forge-std/Script.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {CurfewArbRouter} from "../src/CurfewArbRouter.sol";

contract DeployArbRouter is Script {
    function run() external {
        vm.startBroadcast(vm.envUint("OWNER_PK"));
        CurfewArbRouter r = new CurfewArbRouter(IPoolManager(vm.envAddress("UNI_POOL_MANAGER")));
        vm.stopBroadcast();
        console2.log("ARB_ROUTER=%s", address(r));
    }
}
