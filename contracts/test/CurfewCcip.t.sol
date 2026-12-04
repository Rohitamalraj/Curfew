// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {CurfewMandateRegistry} from "../src/CurfewMandateRegistry.sol";
import {ICurfewMandateRegistry} from "../src/interfaces/ICurfewMandateRegistry.sol";
import {CurfewMandateBeacon, IENSv2Registry, ITextData} from "../src/ccip/CurfewMandateBeacon.sol";
import {CurfewMandateReceiver, IMandateWriter} from "../src/ccip/CurfewMandateReceiver.sol";
import {Client, IRouterClient} from "../src/ccip/CcipClient.sol";

contract Link is ERC20("LINK", "LINK") {
    function mint(address to, uint256 a) external { _mint(to, a); }
}

/// Fake ENSv2: one registry acting as both ETHRegistry and the subregistry; one resolver.
contract FakeENS {
    mapping(bytes32 => mapping(string => string)) public texts;
    mapping(bytes32 => mapping(string => bytes)) public datas;
    uint64 public expiry;
    address public resolverAddr;

    function set(uint64 e, address r) external { expiry = e; resolverAddr = r == address(0) ? address(this) : r; }
    function setText(bytes32 n, string calldata k, string calldata v) external { texts[n][k] = v; }
    function setData(bytes32 n, string calldata k, bytes calldata v) external { datas[n][k] = v; }

    function getSubregistry(string calldata) external view returns (address) { return address(this); }
    function getResolver(string calldata) external view returns (address) { return resolverAddr; }
    function getState(uint256) external view returns (IENSv2Registry.State memory s) { s.expiry = expiry; }

    function resolve(bytes calldata, bytes calldata data) external view returns (bytes memory) {
        bytes4 sel = bytes4(data[:4]);
        (bytes32 node, string memory k) = abi.decode(data[4:], (bytes32, string));
        if (sel == ITextData.text.selector) return abi.encode(texts[node][k]);
        return abi.encode(datas[node][k]);
    }
}

/// Fake CCIP router: charges a flat LINK fee and delivers synchronously to the receiver.
contract FakeRouter is IRouterClient {
    uint256 public constant FEE = 1e17;
    IERC20 public link;
    uint64 public srcSelector;
    uint256 public n;
    constructor(IERC20 l, uint64 s) { link = l; srcSelector = s; }

    function getFee(uint64, Client.EVM2AnyMessage memory) external pure returns (uint256) { return FEE; }

    function ccipSend(uint64, Client.EVM2AnyMessage calldata m) external payable returns (bytes32 id) {
        link.transferFrom(msg.sender, address(this), FEE);
        id = bytes32(++n);
        CurfewMandateReceiver(abi.decode(m.receiver, (address))).ccipReceive(
            Client.Any2EVMMessage(id, srcSelector, abi.encode(msg.sender), m.data, new Client.EVMTokenAmount[](0))
        );
    }
}

contract CurfewCcipTest is Test {
    uint64 constant SEP = 16015286601757825753;
    address constant RELAYER = address(0xBEEF);
    Link link;
    FakeENS ens;
    FakeRouter router;
    CurfewMandateRegistry reg;
    CurfewMandateBeacon beacon;
    CurfewMandateReceiver recv;
    bytes32 node;

    function setUp() public {
        vm.warp(1_800_000_000);
        vm.roll(100);
        link = new Link();
        ens = new FakeENS();
        ens.set(uint64(block.timestamp + 300 days), address(0));
        router = new FakeRouter(link, SEP);
        reg = new CurfewMandateRegistry(address(this));
        // beacon address must be known by the receiver: predict it
        address predicted = vm.computeCreateAddress(address(this), vm.getNonce(address(this)) + 1);
        recv = new CurfewMandateReceiver(address(router), SEP, predicted, RELAYER, IMandateWriter(address(reg)));
        beacon = new CurfewMandateBeacon(router, link, 2032988798112970440, address(recv), IENSv2Registry(address(ens)), "curfew");
        assertEq(address(beacon), predicted);
        reg.setCcipReceiver(address(recv));
        reg.setRelayer(address(recv));
        link.mint(address(this), 10e18);
        link.approve(address(beacon), type(uint256).max);

        node = beacon.parentNode();
        node = keccak256(abi.encodePacked(node, keccak256("tsla")));
        ens.setText(node, "curfew.operator", "0xAgent");
        ens.setData(node, "curfew.mandate", abi.encode(true, uint128(400e6), uint128(5000e6), uint32(600), uint16(150), int24(600), int24(24000)));
    }

    function test_nodeMatchesNamehash() public view {
        bytes32 eth = keccak256(abi.encodePacked(bytes32(0), keccak256("eth")));
        bytes32 curfew = keccak256(abi.encodePacked(eth, keccak256("curfew")));
        assertEq(node, keccak256(abi.encodePacked(curfew, keccak256("tsla"))));
        assertEq(beacon.dnsName("tsla"), hex"0474736c61066375726665770365746800");
    }

    function test_sync_grantsFromENS() public {
        beacon.sync("tsla");
        ICurfewMandateRegistry.Mandate memory m = reg.get(node);
        assertTrue(m.active);
        assertEq(m.maxRedeploySmall, 400e6);
        assertEq(m.maxWidthTicks, 24000);
        assertEq(m.expiry, uint64(block.timestamp + 300 days));
        assertEq(m.version, uint64(block.timestamp));
        assertTrue(reg.isActive(node));
    }

    function test_clearOperator_revokes() public {
        beacon.sync("tsla");
        ens.setText(node, "curfew.operator", "");
        vm.warp(block.timestamp + 1);
        beacon.sync("tsla");
        assertFalse(reg.isActive(node));
    }

    function test_policyInactive_revokes() public {
        beacon.sync("tsla");
        ens.setData(node, "curfew.mandate", abi.encode(false, uint128(400e6), uint128(5000e6), uint32(600), uint16(150), int24(600), int24(24000)));
        vm.warp(block.timestamp + 1);
        beacon.sync("tsla");
        assertFalse(reg.isActive(node));
    }

    function test_expiredName_inactive() public {
        ens.set(uint64(block.timestamp - 1), address(0));
        beacon.sync("tsla");
        assertFalse(reg.get(node).active);
    }

    function test_malformedMandate_inactive() public {
        ens.setData(node, "curfew.mandate", hex"01");
        beacon.sync("tsla");
        assertFalse(reg.get(node).active);
    }

    function test_staleVersion_droppedNotReverted() public {
        beacon.sync("tsla");
        // same timestamp => same version => registry rejects, receiver drops it without reverting
        vm.expectEmit(false, true, false, false, address(recv));
        emit CurfewMandateReceiver.Dropped(bytes32(0), node, "");
        beacon.sync("tsla");
    }

    function test_receiver_onlyRouter_onlyBeacon() public {
        Client.Any2EVMMessage memory m =
            Client.Any2EVMMessage(bytes32(0), SEP, abi.encode(address(beacon)), "", new Client.EVMTokenAmount[](0));
        vm.expectRevert(CurfewMandateReceiver.NotRouter.selector);
        recv.ccipReceive(m);

        m.sender = abi.encode(address(0xBAD));
        vm.prank(address(router));
        vm.expectRevert();
        recv.ccipReceive(m);

        m.sender = abi.encode(address(beacon));
        m.sourceChainSelector = 1;
        vm.prank(address(router));
        vm.expectRevert();
        recv.ccipReceive(m);
    }

    function test_sync_chargesCallerLink() public {
        uint256 b = link.balanceOf(address(this));
        beacon.sync("tsla");
        assertEq(b - link.balanceOf(address(this)), router.FEE());
    }

    function test_staleGrantInFlight_cannotUndoFastRevoke() public {
        beacon.sync("tsla"); // active
        // A grant is read from ENS at t0 ... (simulate the in-flight message by capturing its payload)
        ICurfewMandateRegistry.Mandate memory inflight = reg.get(node);
        inflight.version = uint64(block.timestamp + 5);
        // ... owner revokes on ENS at t0+10; relayer mirrors it in seconds
        vm.warp(block.timestamp + 10);
        vm.prank(RELAYER);
        recv.relayerRevoke(node);
        assertFalse(reg.isActive(node));
        // ... the stale grant lands late: dropped
        vm.prank(address(router));
        recv.ccipReceive(Client.Any2EVMMessage(bytes32("x"), SEP, abi.encode(address(beacon)), abi.encode(node, inflight), new Client.EVMTokenAmount[](0)));
        assertFalse(reg.isActive(node));
        // A sync read AFTER the revoke (e.g. owner restored the operator) is honored.
        vm.warp(block.timestamp + 60);
        beacon.sync("tsla");
        assertTrue(reg.isActive(node));
    }

    function test_fastPath_onlyRelayer_andOnlySafer() public {
        beacon.sync("tsla");
        vm.expectRevert(CurfewMandateReceiver.NotRelayer.selector);
        recv.relayerRevoke(node);
        ICurfewMandateRegistry.Mandate memory m = reg.get(node);
        m.maxRedeploySmall = 999e6; // looser
        vm.prank(RELAYER);
        vm.expectRevert();
        recv.relayerTighten(node, m);
        m.maxRedeploySmall = 100e6; // tighter
        vm.prank(RELAYER);
        recv.relayerTighten(node, m);
        assertEq(reg.get(node).maxRedeploySmall, 100e6);
    }
}
