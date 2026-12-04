// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ICurfewMandateRegistry} from "../interfaces/ICurfewMandateRegistry.sol";
import {Client, IRouterClient} from "./CcipClient.sol";

interface IENSv2Registry {
    struct State {
        uint8 status;
        uint64 expiry;
        address latestOwner;
        uint256 tokenId;
        uint256 resource;
    }

    function getSubregistry(string calldata label) external view returns (address);
    function getResolver(string calldata label) external view returns (address);
    function getState(uint256 anyId) external view returns (State memory);
}

interface IExtendedResolver {
    function resolve(bytes calldata name, bytes calldata data) external view returns (bytes memory);
}

interface ITextData {
    function text(bytes32 node, string calldata key) external view returns (string memory);
    function data(bytes32 node, string calldata key) external view returns (bytes memory);
}

/// @title CurfewMandateBeacon (Ethereum Sepolia)
/// @notice Permissionless, trust-minimized path: reads an agent's mandate straight from ENSv2
///         (`<label>.<parent>.eth`) and ships it over Chainlink CCIP to the mandate registry on Robinhood Chain.
///         Anyone can call `sync`; the beacon has no admin and no way to make up a mandate.
///         Mandate source on the name (all written by the name owner; agent keys can't write them under EAC):
///           - text  `curfew.operator`   non-empty = the owner currently authorizes an operator
///           - data  `curfew.mandate`    abi.encode(bool active, uint128 small, uint128 large, uint32 cooldown,
///                                                  uint16 maxDevBps, int24 minWidth, int24 maxWidth)
///           - name expiry from the ENSv2 registry -> mandate expiry
contract CurfewMandateBeacon {
    using SafeERC20 for IERC20;

    IRouterClient public immutable router;
    IERC20 public immutable link;
    uint64 public immutable destSelector;
    address public immutable receiver;
    IENSv2Registry public immutable ethRegistry;
    string public parentLabel; // "curfew"
    bytes32 public immutable parentNode; // namehash("curfew.eth")
    uint256 public constant DEST_GAS = 200_000;

    event Synced(bytes32 indexed node, string label, bytes32 messageId, bool active, uint64 expiry, uint64 version);

    error NoSubregistry();
    error NoResolver();

    constructor(IRouterClient router_, IERC20 link_, uint64 destSelector_, address receiver_, IENSv2Registry ethRegistry_, string memory parentLabel_) {
        router = router_;
        link = link_;
        destSelector = destSelector_;
        receiver = receiver_;
        ethRegistry = ethRegistry_;
        parentLabel = parentLabel_;
        bytes32 ethNode = keccak256(abi.encodePacked(bytes32(0), keccak256("eth")));
        parentNode = keccak256(abi.encodePacked(ethNode, keccak256(bytes(parentLabel_))));
    }

    /// @notice Current mandate for `<label>.<parent>.eth`, read live from ENSv2.
    function read(string calldata label) public view returns (bytes32 node, ICurfewMandateRegistry.Mandate memory m) {
        IENSv2Registry sub = IENSv2Registry(ethRegistry.getSubregistry(parentLabel));
        if (address(sub) == address(0)) revert NoSubregistry();
        address resolver = sub.getResolver(label);
        if (resolver == address(0)) revert NoResolver();
        node = keccak256(abi.encodePacked(parentNode, keccak256(bytes(label))));
        bytes memory dns = dnsName(label);

        string memory op = abi.decode(
            IExtendedResolver(resolver).resolve(dns, abi.encodeCall(ITextData.text, (node, "curfew.operator"))), (string)
        );
        bytes memory raw = abi.decode(
            IExtendedResolver(resolver).resolve(dns, abi.encodeCall(ITextData.data, (node, "curfew.mandate"))), (bytes)
        );
        uint64 nameExpiry = sub.getState(uint256(keccak256(bytes(label)))).expiry;

        m.expiry = nameExpiry;
        m.version = uint64(block.timestamp); // monotonic on the source chain; also the read time (see receiver barrier)
        if (raw.length == 7 * 32) _decode(raw, m);
        // No operator, no valid mandate record, or an expired name => inactive. Caps of zero then block redeploys too.
        if (bytes(op).length == 0 || raw.length != 7 * 32 || nameExpiry <= block.timestamp) m.active = false;
    }

    function _decode(bytes memory raw, ICurfewMandateRegistry.Mandate memory m) internal pure {
        (bool a, uint128 s, uint128 l, uint32 c, uint16 d, int24 mn, int24 mx) =
            abi.decode(raw, (bool, uint128, uint128, uint32, uint16, int24, int24));
        (m.active, m.maxRedeploySmall, m.maxRedeployLarge, m.cooldownSec, m.maxDeviationBps, m.minWidthTicks, m.maxWidthTicks) =
            (a, s, l, c, d, mn, mx);
    }

    function fee(string calldata label) external view returns (uint256) {
        (bytes32 node, ICurfewMandateRegistry.Mandate memory m) = read(label);
        return router.getFee(destSelector, _msg(node, m));
    }

    /// @notice Read the mandate from ENS and send it. Caller pays the CCIP fee in LINK (approve this contract first).
    function sync(string calldata label) external returns (bytes32 messageId) {
        (bytes32 node, ICurfewMandateRegistry.Mandate memory m) = read(label);
        Client.EVM2AnyMessage memory msg_ = _msg(node, m);
        uint256 f = router.getFee(destSelector, msg_);
        link.safeTransferFrom(msg.sender, address(this), f);
        link.forceApprove(address(router), f);
        messageId = router.ccipSend(destSelector, msg_);
        emit Synced(node, label, messageId, m.active, m.expiry, m.version);
    }

    function _msg(bytes32 node, ICurfewMandateRegistry.Mandate memory m) internal view returns (Client.EVM2AnyMessage memory) {
        return Client.EVM2AnyMessage({
            receiver: abi.encode(receiver),
            data: abi.encode(node, m),
            tokenAmounts: new Client.EVMTokenAmount[](0),
            feeToken: address(link),
            extraArgs: Client.argsV2(DEST_GAS, true)
        });
    }

    /// @notice DNS wire format of `<label>.<parent>.eth`.
    function dnsName(string calldata label) public view returns (bytes memory) {
        bytes memory p = bytes(parentLabel);
        return abi.encodePacked(uint8(bytes(label).length), label, uint8(p.length), p, uint8(3), "eth", uint8(0));
    }
}
