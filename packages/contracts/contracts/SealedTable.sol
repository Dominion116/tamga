// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint16} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title SealedTable
/// @notice The shared base of Tamga's sealed games (PRD §9.1): tables and seats, a phase and a turn,
///         and the two-step public reveal. An action that must unseal something makes the values
///         publicly decryptable and requests a reveal; anyone then fetches the cleartexts and the
///         KMS proof off-chain and calls `finalize`, which checks the signatures and hands the
///         decoded values to the game. While a reveal is pending the table accepts no other action,
///         and anyone may finalize, so a table can never be stuck.
/// @dev NPC seats have no address: the contract plays them, and the host's client triggers their
///      turns (their choices are drawn on-chain, so triggering them reveals nothing).
abstract contract SealedTable is ZamaEthereumConfig {
    enum SeatKind {
        Empty,
        Player,
        Npc,
        Friend
    }

    struct Table {
        address host;
        uint8 phase;
        uint8 turn;
        uint8 seatCount;
        bool closed;
        uint256 pendingReveal;
    }

    struct PendingReveal {
        uint256 tableId;
        uint8 kind;
        bool done;
        bytes32[] handles;
    }

    uint256 public tableCount;
    uint256 public revealCount;

    mapping(uint256 tableId => Table) internal _tables;
    mapping(uint256 tableId => mapping(uint8 seat => SeatKind)) internal _seatKinds;
    mapping(uint256 tableId => mapping(uint8 seat => address)) internal _seatOwners;
    mapping(uint256 revealId => PendingReveal) internal _reveals;

    event TableCreated(uint256 indexed tableId, address indexed host, uint8 seatCount);
    event SeatJoined(uint256 indexed tableId, uint8 seat, address indexed who, SeatKind kind);
    event Acted(uint256 indexed tableId, uint8 seat, string action);
    event RevealRequested(uint256 indexed revealId, uint256 indexed tableId, uint8 kind, bytes32[] handles);
    event Revealed(uint256 indexed revealId, uint256 indexed tableId, uint8 kind);
    event TableClosed(uint256 indexed tableId);

    error UnknownTable(uint256 tableId);
    error TableIsClosed(uint256 tableId);
    error NotHost(uint256 tableId);
    error NotYourSeat(uint256 tableId, uint8 seat);
    error WrongPhase(uint256 tableId, uint8 phase);
    error RevealPending(uint256 tableId, uint256 revealId);
    error UnknownReveal(uint256 revealId);
    error AlreadyFinalized(uint256 revealId);
    error BadSeat(uint256 tableId, uint8 seat);
    error SeatTaken(uint256 tableId, uint8 seat);
    error BadCleartexts(uint256 revealId);

    // ── Tables and seats ────────────────────────────────────────────────────

    /// @dev Seat 0 is always the host's Player seat.
    function _createTable(SeatKind[] memory kinds, uint8 phase) internal returns (uint256 tableId) {
        tableId = ++tableCount;
        Table storage t = _tables[tableId];
        t.host = msg.sender;
        t.phase = phase;
        t.seatCount = uint8(kinds.length);
        for (uint8 i = 0; i < kinds.length; i++) {
            _seatKinds[tableId][i] = kinds[i];
        }
        _seatOwners[tableId][0] = msg.sender;
        emit TableCreated(tableId, msg.sender, t.seatCount);
        emit SeatJoined(tableId, 0, msg.sender, SeatKind.Player);
    }

    /// @notice Takes a Friend seat that is still empty (a friend invited by the host).
    function joinSeat(uint256 tableId, uint8 seat) external {
        _table(tableId);
        if (_seatKinds[tableId][seat] != SeatKind.Friend) revert BadSeat(tableId, seat);
        if (_seatOwners[tableId][seat] != address(0) || msg.sender == _tables[tableId].host) revert SeatTaken(tableId, seat);
        _seatOwners[tableId][seat] = msg.sender;
        emit SeatJoined(tableId, seat, msg.sender, SeatKind.Friend);
    }

    function getTable(uint256 tableId) external view returns (Table memory) {
        return _table(tableId);
    }

    function seatOf(uint256 tableId, uint8 seat) external view returns (SeatKind kind, address who) {
        return (_seatKinds[tableId][seat], _seatOwners[tableId][seat]);
    }

    /// @notice The handles a reveal waits on, in the order the cleartexts must be given.
    function revealHandles(uint256 revealId) external view returns (bytes32[] memory) {
        return _reveals[revealId].handles;
    }

    function revealInfo(uint256 revealId) external view returns (uint256 tableId, uint8 kind, bool done) {
        PendingReveal storage r = _reveals[revealId];
        return (r.tableId, r.kind, r.done);
    }

    function _table(uint256 tableId) internal view returns (Table storage t) {
        t = _tables[tableId];
        if (t.host == address(0)) revert UnknownTable(tableId);
    }

    /// @dev The table, open, with no reveal pending, in the given phase.
    function _ready(uint256 tableId, uint8 phase) internal view returns (Table storage t) {
        t = _table(tableId);
        if (t.closed) revert TableIsClosed(tableId);
        if (t.pendingReveal != 0) revert RevealPending(tableId, t.pendingReveal);
        if (t.phase != phase) revert WrongPhase(tableId, t.phase);
    }

    function _onlyHost(Table storage t, uint256 tableId) internal view {
        if (t.host != msg.sender) revert NotHost(tableId);
    }

    /// @dev Who acts for a seat: its owner (Player, Friend), or the host for an NPC or an empty Friend seat.
    function _actor(uint256 tableId, uint8 seat) internal view returns (address) {
        address owner = _seatOwners[tableId][seat];
        return owner == address(0) ? _tables[tableId].host : owner;
    }

    function _close(uint256 tableId) internal {
        _tables[tableId].closed = true;
        emit TableClosed(tableId);
    }

    // ── The reveal pipeline ─────────────────────────────────────────────────

    /// @dev The caller has already made every handle publicly decryptable.
    function _requestReveal(uint256 tableId, bytes32[] memory handles, uint8 kind) internal returns (uint256 revealId) {
        revealId = ++revealCount;
        PendingReveal storage r = _reveals[revealId];
        r.tableId = tableId;
        r.kind = kind;
        r.handles = handles;
        _tables[tableId].pendingReveal = revealId;
        emit RevealRequested(revealId, tableId, kind, handles);
    }

    /// @notice Applies a reveal: the cleartexts and the KMS proof from the public decryption of
    ///         `revealHandles(revealId)`. Anyone may call it; each reveal applies once.
    function finalize(uint256 revealId, bytes calldata cleartexts, bytes calldata proof) external {
        PendingReveal storage r = _reveals[revealId];
        if (r.handles.length == 0) revert UnknownReveal(revealId);
        if (r.done) revert AlreadyFinalized(revealId);
        if (cleartexts.length != r.handles.length * 32) revert BadCleartexts(revealId);
        FHE.checkSignatures(r.handles, cleartexts, proof);
        r.done = true;
        uint256 tableId = r.tableId;
        _tables[tableId].pendingReveal = 0;
        emit Revealed(revealId, tableId, r.kind);
        _onReveal(tableId, r.kind, cleartexts);
    }

    /// @dev The game applies the decoded values. It may request the next reveal itself.
    function _onReveal(uint256 tableId, uint8 kind, bytes calldata cleartexts) internal virtual;

    /// @dev The i-th 32-byte word of ABI-encoded cleartexts (each value takes one word).
    function _word(bytes calldata cleartexts, uint256 i) internal pure returns (uint256) {
        return uint256(bytes32(cleartexts[i * 32:(i + 1) * 32]));
    }

    // ── ACL helpers ─────────────────────────────────────────────────────────

    function _grant(ebool value, address who) internal {
        FHE.allowThis(value);
        if (who != address(0)) FHE.allow(value, who);
    }

    function _grant(euint8 value, address who) internal {
        FHE.allowThis(value);
        if (who != address(0)) FHE.allow(value, who);
    }

    function _grant(euint16 value, address who) internal {
        FHE.allowThis(value);
        if (who != address(0)) FHE.allow(value, who);
    }

    /// @dev Grants a value to every seated address except one seat's (the Appraisal: never your own card).
    function _grantAllBut(euint8 value, uint256 tableId, uint8 exclude) internal {
        FHE.allowThis(value);
        uint8 seats = _tables[tableId].seatCount;
        for (uint8 i = 0; i < seats; i++) {
            if (i == exclude) continue;
            address who = _seatOwners[tableId][i];
            if (who != address(0) && who != _seatOwners[tableId][exclude]) FHE.allow(value, who);
        }
    }

    /// @dev Marks values public and returns their handles, for `_requestReveal`.
    function _public(ebool value) internal returns (bytes32) {
        FHE.makePubliclyDecryptable(value);
        return FHE.toBytes32(value);
    }

    function _public(euint8 value) internal returns (bytes32) {
        FHE.makePubliclyDecryptable(value);
        return FHE.toBytes32(value);
    }

    function _public(euint16 value) internal returns (bytes32) {
        FHE.makePubliclyDecryptable(value);
        return FHE.toBytes32(value);
    }
}
