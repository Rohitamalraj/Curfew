// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

interface ICurfewMandateRegistry {
    /// @notice Mirror of an agent's ENS mandate (tsla.curfew.eth etc.).
    /// Caps are denominated in raw units of the pool's currency1 (the quote token, tUSDC).
    struct Mandate {
        bool active;
        uint64 expiry; // mirrored from the ENS name expiry
        uint128 maxRedeploySmall; // max total position value reachable via the instant path
        uint128 maxRedeployLarge; // max total position value reachable via the held path
        uint32 cooldownSec; // min time between the last de-risk and any redeploy
        uint16 maxDeviationBps; // max |pool - reference| / reference allowed to redeploy
        int24 minWidthTicks; // narrowest range a redeploy may use
        int24 maxWidthTicks; // widest range a widen may use
        uint64 version; // monotonic; only CCIP advances it
    }

    function get(bytes32 node) external view returns (Mandate memory);
    function isActive(bytes32 node) external view returns (bool);
}
