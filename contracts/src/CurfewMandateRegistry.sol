// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ICurfewMandateRegistry} from "./interfaces/ICurfewMandateRegistry.sol";

/// @title CurfewMandateRegistry
/// @notice Mirror of ENSv2 mandates on the execution chain.
///  - The CCIP receiver (trust-minimized path from the Sepolia beacon) may write anything, but only with a
///    strictly higher version.
///  - The fast-path relayer may only REDUCE authority, and can never touch `version`, so it can neither grant
///    power nor block future CCIP updates.
contract CurfewMandateRegistry is ICurfewMandateRegistry, Ownable {
    mapping(bytes32 => Mandate) internal _mandates;

    address public ccipReceiver;
    address public relayer;

    event CcipReceiverSet(address receiver);
    event RelayerSet(address relayer);
    event MandateSynced(bytes32 indexed node, uint64 version, bool active, uint64 expiry);
    event MandateTightened(bytes32 indexed node, bool active);

    error NotCcipReceiver();
    error NotRelayer();
    error StaleVersion(uint64 current, uint64 incoming);
    error NotATightening(string field);

    constructor(address owner_) Ownable(owner_) {}

    // ---------------------------------------------------------------- admin

    function setCcipReceiver(address r) external onlyOwner {
        ccipReceiver = r;
        emit CcipReceiverSet(r);
    }

    function setRelayer(address r) external onlyOwner {
        relayer = r;
        emit RelayerSet(r);
    }

    // ---------------------------------------------------------------- writes

    /// @notice Source-of-truth write from the CCIP receiver. Any change, if newer.
    function ccipWrite(bytes32 node, Mandate calldata m) external {
        if (msg.sender != ccipReceiver) revert NotCcipReceiver();
        uint64 cur = _mandates[node].version;
        if (m.version <= cur) revert StaleVersion(cur, m.version);
        _mandates[node] = m;
        emit MandateSynced(node, m.version, m.active, m.expiry);
    }

    /// @notice Fast path: revoke only.
    function relayerRevoke(bytes32 node) external {
        if (msg.sender != relayer) revert NotRelayer();
        _mandates[node].active = false;
        emit MandateTightened(node, false);
    }

    /// @notice Fast path: tighten only. Every field must move in the safer direction (or stay equal).
    ///         `version` from the input is ignored; the stored version is kept.
    function relayerTighten(bytes32 node, Mandate calldata m) external {
        if (msg.sender != relayer) revert NotRelayer();
        Mandate storage cur = _mandates[node];

        if (m.active && !cur.active) revert NotATightening("active");
        if (m.expiry > cur.expiry) revert NotATightening("expiry");
        if (m.maxRedeploySmall > cur.maxRedeploySmall) revert NotATightening("maxRedeploySmall");
        if (m.maxRedeployLarge > cur.maxRedeployLarge) revert NotATightening("maxRedeployLarge");
        if (m.cooldownSec < cur.cooldownSec) revert NotATightening("cooldownSec");
        if (m.maxDeviationBps > cur.maxDeviationBps) revert NotATightening("maxDeviationBps");
        if (m.minWidthTicks < cur.minWidthTicks) revert NotATightening("minWidthTicks");
        // maxWidthTicks only bounds de-risking (widen); the relayer must not restrict de-risking.
        if (m.maxWidthTicks != cur.maxWidthTicks) revert NotATightening("maxWidthTicks");

        cur.active = m.active;
        cur.expiry = m.expiry;
        cur.maxRedeploySmall = m.maxRedeploySmall;
        cur.maxRedeployLarge = m.maxRedeployLarge;
        cur.cooldownSec = m.cooldownSec;
        cur.maxDeviationBps = m.maxDeviationBps;
        cur.minWidthTicks = m.minWidthTicks;
        // cur.version intentionally untouched
        emit MandateTightened(node, m.active);
    }

    // ---------------------------------------------------------------- reads

    function get(bytes32 node) external view returns (Mandate memory) {
        return _mandates[node];
    }

    function isActive(bytes32 node) external view returns (bool) {
        Mandate storage m = _mandates[node];
        return m.active && block.timestamp < m.expiry;
    }
}
