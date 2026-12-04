// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {ICurfewMandateRegistry} from "../interfaces/ICurfewMandateRegistry.sol";
import {Client, IAny2EVMMessageReceiver} from "./CcipClient.sol";

interface IMandateWriter {
    function ccipWrite(bytes32 node, ICurfewMandateRegistry.Mandate calldata m) external;
    function relayerRevoke(bytes32 node) external;
    function relayerTighten(bytes32 node, ICurfewMandateRegistry.Mandate calldata m) external;
}

/// @title CurfewMandateReceiver (Robinhood Chain)
/// @notice The registry's only writer, for both paths:
///   - CCIP (trust-minimized): only from the CCIP router, only from the Sepolia beacon. `version` is the Sepolia
///     timestamp at which the beacon read ENS.
///   - Fast path: the relayer EOA may revoke / tighten (the registry enforces "only safer").
/// Barrier: a CCIP message read from ENS BEFORE the latest fast-path action is dropped. Without it, a grant that was
/// already in flight (CCIP takes ~20 min) when the owner revoked on ENS would land after the revoke and undo it.
/// Dropped messages never revert, so they can't block later updates; the owner simply re-syncs.
contract CurfewMandateReceiver is IAny2EVMMessageReceiver {
    address public immutable router;
    uint64 public immutable sourceSelector;
    address public immutable beacon;
    address public immutable relayer;
    IMandateWriter public immutable registry;

    mapping(bytes32 => uint64) public fastPathAt; // node => timestamp of the latest relayer revoke/tighten

    event Received(bytes32 indexed messageId, bytes32 indexed node, bool active, uint64 version);
    event Dropped(bytes32 indexed messageId, bytes32 indexed node, bytes reason);
    event FastPath(bytes32 indexed node, bool revoke);

    error NotRouter();
    error NotRelayer();
    error WrongSource(uint64 selector, address sender);

    constructor(address router_, uint64 sourceSelector_, address beacon_, address relayer_, IMandateWriter registry_) {
        router = router_;
        sourceSelector = sourceSelector_;
        beacon = beacon_;
        relayer = relayer_;
        registry = registry_;
    }

    // ---------------------------------------------------------------- CCIP path

    function ccipReceive(Client.Any2EVMMessage calldata m) external {
        if (msg.sender != router) revert NotRouter();
        address sender = abi.decode(m.sender, (address));
        if (m.sourceChainSelector != sourceSelector || sender != beacon) revert WrongSource(m.sourceChainSelector, sender);
        (bytes32 node, ICurfewMandateRegistry.Mandate memory md) = abi.decode(m.data, (bytes32, ICurfewMandateRegistry.Mandate));
        if (md.version <= fastPathAt[node]) {
            emit Dropped(m.messageId, node, "read before latest fast-path action");
            return;
        }
        try registry.ccipWrite(node, md) {
            emit Received(m.messageId, node, md.active, md.version);
        } catch (bytes memory reason) {
            emit Dropped(m.messageId, node, reason);
        }
    }

    // ---------------------------------------------------------------- fast path

    function relayerRevoke(bytes32 node) external {
        if (msg.sender != relayer) revert NotRelayer();
        fastPathAt[node] = uint64(block.timestamp);
        registry.relayerRevoke(node);
        emit FastPath(node, true);
    }

    function relayerTighten(bytes32 node, ICurfewMandateRegistry.Mandate calldata m) external {
        if (msg.sender != relayer) revert NotRelayer();
        fastPathAt[node] = uint64(block.timestamp);
        registry.relayerTighten(node, m);
        emit FastPath(node, false);
    }

    function supportsInterface(bytes4 id) external pure returns (bool) {
        return id == type(IAny2EVMMessageReceiver).interfaceId || id == 0x01ffc9a7;
    }
}
