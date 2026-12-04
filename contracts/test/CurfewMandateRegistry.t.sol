// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {CurfewMandateRegistry} from "../src/CurfewMandateRegistry.sol";
import {ICurfewMandateRegistry} from "../src/interfaces/ICurfewMandateRegistry.sol";

contract CurfewMandateRegistryTest is Test {
    CurfewMandateRegistry reg;
    address owner = makeAddr("owner");
    address ccip = makeAddr("ccip");
    address relayer = makeAddr("relayer");
    bytes32 node = keccak256("tsla.curfew.eth");

    function setUp() public {
        reg = new CurfewMandateRegistry(owner);
        vm.startPrank(owner);
        reg.setCcipReceiver(ccip);
        reg.setRelayer(relayer);
        vm.stopPrank();
        vm.prank(ccip);
        reg.ccipWrite(node, _m(1));
    }

    function _m(uint64 version) internal view returns (ICurfewMandateRegistry.Mandate memory) {
        return ICurfewMandateRegistry.Mandate({
            active: true,
            expiry: uint64(block.timestamp + 30 days),
            maxRedeploySmall: 1_000e6,
            maxRedeployLarge: 5_000e6,
            cooldownSec: 900,
            maxDeviationBps: 150,
            minWidthTicks: 600,
            maxWidthTicks: 20_000,
            version: version
        });
    }

    function test_ccipWrite_requiresHigherVersion() public {
        vm.prank(ccip);
        vm.expectRevert(abi.encodeWithSelector(CurfewMandateRegistry.StaleVersion.selector, 1, 1));
        reg.ccipWrite(node, _m(1));

        vm.prank(ccip);
        reg.ccipWrite(node, _m(2));
        assertEq(reg.get(node).version, 2);
    }

    function test_onlyCcipReceiverWrites() public {
        vm.expectRevert(CurfewMandateRegistry.NotCcipReceiver.selector);
        reg.ccipWrite(node, _m(9));
    }

    function test_isActive_respectsExpiry() public {
        assertTrue(reg.isActive(node));
        vm.warp(block.timestamp + 31 days);
        assertFalse(reg.isActive(node));
    }

    function test_relayerRevoke() public {
        vm.prank(relayer);
        reg.relayerRevoke(node);
        assertFalse(reg.isActive(node));
    }

    function test_relayerCannotReactivate() public {
        vm.prank(relayer);
        reg.relayerRevoke(node);
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(CurfewMandateRegistry.NotATightening.selector, "active"));
        reg.relayerTighten(node, _m(1));
    }

    function test_relayerCannotLoosen() public {
        ICurfewMandateRegistry.Mandate memory m = _m(1);
        m.maxRedeploySmall += 1;
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(CurfewMandateRegistry.NotATightening.selector, "maxRedeploySmall"));
        reg.relayerTighten(node, m);

        m = _m(1);
        m.cooldownSec -= 1;
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(CurfewMandateRegistry.NotATightening.selector, "cooldownSec"));
        reg.relayerTighten(node, m);

        m = _m(1);
        m.maxWidthTicks -= 1; // would restrict de-risking
        vm.prank(relayer);
        vm.expectRevert(abi.encodeWithSelector(CurfewMandateRegistry.NotATightening.selector, "maxWidthTicks"));
        reg.relayerTighten(node, m);
    }

    /// Gap fix: relayer must not be able to bump version and block future CCIP syncs.
    function test_relayerCannotTouchVersion() public {
        ICurfewMandateRegistry.Mandate memory m = _m(type(uint64).max);
        m.maxRedeploySmall = 500e6;
        vm.prank(relayer);
        reg.relayerTighten(node, m);
        assertEq(reg.get(node).version, 1);
        assertEq(reg.get(node).maxRedeploySmall, 500e6);

        vm.prank(ccip);
        reg.ccipWrite(node, _m(2)); // CCIP still works
        assertEq(reg.get(node).maxRedeploySmall, 1_000e6);
    }
}
