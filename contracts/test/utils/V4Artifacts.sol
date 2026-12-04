// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

// Forces compilation of v4 periphery contracts so tests can deploy them via vm.getCode.
import {PositionManager} from "v4-periphery/src/PositionManager.sol";
import {PositionDescriptor} from "v4-periphery/src/PositionDescriptor.sol";
