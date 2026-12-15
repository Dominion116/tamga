// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint64, externalEbool} from "@fhevm/solidity/lib/FHE.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {Staked} from "./Staked.sol";

/// @title The Tidegate (Chapter II)
/// @notice Two gates. At each, the smuggler packs a crate in secret (does it hide a piece?) and
///         declares it on a public slate. The inspector waves it on, asks a toll, or inspects; an
///         inspection unseals one bit, whether the crate holds a piece. A caught crate ends the run
///         with a fine; an honest crate inspected is paid compensation. How many pieces got through
///         stays sealed until the end. Under glass, the inspector would read every crate.
/// @dev Seat 1 is the inspector: Grell (an NPC whose call is drawn sealed before each crate is
///      packed, against a public threshold that rises as pieces get through) or a Friend who chooses
///      in the open. Grell's ear twitch is a public tell, right three times in four.
contract Tidegate is Staked {
    uint8 public constant GATES = 2;
    uint8 public constant PIECES_NEEDED = 1;
    uint8 public constant FINE = 3;
    uint8 public constant COMPENSATION = 2;
    uint8 public constant TOLL = 2;
    /// @dev Grell inspects below 90 + 35 per piece through, tolls in the next 70 of 256.
    uint8 public constant INSPECT_BASE = 90;
    uint8 public constant INSPECT_PER_PIECE = 35;
    uint8 public constant TOLL_SPAN = 70;

    uint8 public constant PHASE_PACK = 1;
    uint8 public constant PHASE_INSPECTOR = 2;
    uint8 public constant PHASE_TOLL = 3;
    uint8 public constant PHASE_INSPECT = 4;
    uint8 public constant PHASE_DONE = 5;

    uint8 public constant REVEAL_TWITCH = 1;
    uint8 public constant REVEAL_CALL = 2;
    uint8 public constant REVEAL_CRATE = 3;
    uint8 public constant REVEAL_PIECES = 4;

    uint8 public constant CALL_WAVE = 0;
    uint8 public constant CALL_TOLL = 1;
    uint8 public constant CALL_INSPECT = 2;

    uint8 public constant OUTCOME_WAVED = 1;
    uint8 public constant OUTCOME_TOLLED = 2;
    uint8 public constant OUTCOME_HONEST = 3;
    uint8 public constant OUTCOME_LIED = 4;

    uint8 public constant RESULT_WON = 1;
    uint8 public constant RESULT_LOST = 2;

    struct Run {
        /// @dev Grell's sealed draw (0–255) for this gate, and the pieces through so far.
        euint8 call;
        euint8 pieces;
        ebool piece;
        uint8 gate;
        uint8 fines;
        uint8 compensation;
        uint8 tolls;
        bool friend;
        bool twitch;
        uint8 lastCall;
        uint8 result;
    }

    mapping(uint256 tableId => Run) internal _runs;

    event Twitch(uint256 indexed tableId, uint8 gate, bool twitch);
    event Declared(uint256 indexed tableId, uint8 gate, uint8 goods, uint8 count);
    event Called(uint256 indexed tableId, uint8 gate, uint8 call);
    event GateSettled(uint256 indexed tableId, uint8 gate, uint8 outcome);
    event RunEnded(uint256 indexed tableId, uint8 result, uint8 pieces);

    error FriendInspects(uint256 tableId);
    error NotTheInspector(uint256 tableId);
    error BadCall(uint8 call);

    constructor(IERC7984 token_) Staked(token_) {}

    /// @param withFriend Seat 1 is a Friend seat (a friend inspects) instead of Grell.
    function createTable(bool withFriend) external returns (uint256 tableId) {
        SeatKind[] memory kinds = new SeatKind[](2);
        kinds[0] = SeatKind.Player;
        kinds[1] = withFriend ? SeatKind.Friend : SeatKind.Npc;
        tableId = _createTable(kinds, PHASE_PACK);
        Run storage r = _runs[tableId];
        r.friend = withFriend;
        r.pieces = FHE.asEuint8(0);
        _grant(r.pieces, msg.sender);
        if (!withFriend) _drawCall(tableId);
    }

    /// @notice The smuggler packs this gate's crate: the piece bit sealed, the declaration public.
    function pack(uint256 tableId, externalEbool pieceIn, bytes calldata inputProof, uint8 goods, uint8 count) external {
        Table storage t = _ready(tableId, PHASE_PACK);
        _onlyHost(t, tableId);
        Run storage r = _runs[tableId];
        r.piece = FHE.fromExternal(pieceIn, inputProof);
        _grant(r.piece, t.host);
        t.phase = PHASE_INSPECTOR;
        emit Declared(tableId, r.gate, goods, count);
        emit Acted(tableId, 0, "pack");
    }

    /// @notice Grell makes his call: his sealed draw against the public threshold, unsealed.
    function inspectorMove(uint256 tableId) external {
        Table storage t = _ready(tableId, PHASE_INSPECTOR);
        Run storage r = _runs[tableId];
        if (r.friend) revert FriendInspects(tableId);
        _onlyHost(t, tableId);
        euint8 below = FHE.add(FHE.mul(r.pieces, INSPECT_PER_PIECE), INSPECT_BASE);
        euint8 call = FHE.select(
            FHE.lt(r.call, below),
            FHE.asEuint8(CALL_INSPECT),
            FHE.select(FHE.lt(r.call, FHE.add(below, TOLL_SPAN)), FHE.asEuint8(CALL_TOLL), FHE.asEuint8(CALL_WAVE))
        );
        bytes32[] memory handles = new bytes32[](1);
        handles[0] = _public(call);
        emit Acted(tableId, 1, "call");
        _requestReveal(tableId, handles, REVEAL_CALL);
    }

    /// @notice A friend inspector makes the call in the open.
    function inspectorChoose(uint256 tableId, uint8 call) external {
        _ready(tableId, PHASE_INSPECTOR);
        if (!_runs[tableId].friend || _seatOwners[tableId][1] != msg.sender) revert NotTheInspector(tableId);
        if (call > CALL_INSPECT) revert BadCall(call);
        emit Acted(tableId, 1, "call");
        _applyCall(tableId, call);
    }

    function payToll(uint256 tableId) external {
        Table storage t = _ready(tableId, PHASE_TOLL);
        _onlyHost(t, tableId);
        emit Acted(tableId, 0, "pay");
        // The toll is real coins, paid from the player's own sealed balance into the house.
        _charge(t.host, FHE.asEuint64(uint64(TOLL) * COIN));
        _settle(tableId, OUTCOME_TOLLED);
    }

    function refuseToll(uint256 tableId) external {
        Table storage t = _ready(tableId, PHASE_TOLL);
        _onlyHost(t, tableId);
        t.phase = PHASE_INSPECT;
        emit Acted(tableId, 0, "refuse");
    }

    /// @notice The inspector opens the crate: its piece bit is unsealed.
    function inspect(uint256 tableId) external {
        _ready(tableId, PHASE_INSPECT);
        if (msg.sender != _actor(tableId, 1)) revert NotTheInspector(tableId);
        bytes32[] memory handles = new bytes32[](1);
        handles[0] = _public(_runs[tableId].piece);
        emit Acted(tableId, 1, "inspect");
        _requestReveal(tableId, handles, REVEAL_CRATE);
    }

    function _onReveal(uint256 tableId, uint8 kind, bytes calldata cleartexts) internal override {
        Run storage r = _runs[tableId];
        uint256 value = _word(cleartexts, 0);
        if (kind == REVEAL_TWITCH) {
            r.twitch = value != 0;
            emit Twitch(tableId, r.gate, r.twitch);
        } else if (kind == REVEAL_CALL) {
            _applyCall(tableId, uint8(value));
        } else if (kind == REVEAL_CRATE) {
            _settle(tableId, value != 0 ? OUTCOME_LIED : OUTCOME_HONEST);
        } else if (kind == REVEAL_PIECES) {
            r.result = value >= PIECES_NEEDED ? RESULT_WON : RESULT_LOST;
            emit RunEnded(tableId, r.result, uint8(value));
            _close(tableId);
        }
    }

    function _applyCall(uint256 tableId, uint8 call) internal {
        Run storage r = _runs[tableId];
        r.lastCall = call;
        emit Called(tableId, r.gate, call);
        if (call == CALL_WAVE) _settle(tableId, OUTCOME_WAVED);
        else _tables[tableId].phase = call == CALL_TOLL ? PHASE_TOLL : PHASE_INSPECT;
    }

    /// @dev Settles the gate; then the next gate, or the end of the run.
    function _settle(uint256 tableId, uint8 outcome) internal {
        Table storage t = _tables[tableId];
        Run storage r = _runs[tableId];
        emit GateSettled(tableId, r.gate, outcome);
        if (outcome == OUTCOME_LIED) {
            r.fines += FINE;
            _charge(t.host, FHE.asEuint64(uint64(FINE) * COIN));
            t.phase = PHASE_DONE;
            r.result = RESULT_LOST;
            emit RunEnded(tableId, RESULT_LOST, 0);
            _close(tableId);
            return;
        }
        if (outcome == OUTCOME_HONEST) {
            r.compensation += COMPENSATION;
            _pay(t.host, FHE.asEuint64(uint64(COMPENSATION) * COIN));
        }
        if (outcome == OUTCOME_TOLLED) r.tolls += TOLL;
        // A piece that was not caught is through (waved, tolled, or inspected while honest: none).
        if (outcome != OUTCOME_HONEST) {
            r.pieces = FHE.add(r.pieces, FHE.asEuint8(r.piece));
            _grant(r.pieces, t.host);
        }
        if (r.gate + 1 == GATES) {
            t.phase = PHASE_DONE;
            bytes32[] memory handles = new bytes32[](1);
            handles[0] = _public(r.pieces);
            _requestReveal(tableId, handles, REVEAL_PIECES);
            return;
        }
        r.gate++;
        t.phase = PHASE_PACK;
        if (!r.friend) _drawCall(tableId);
    }

    /// @dev Grell's sealed call for the coming gate, and his tell: twitch = inspects XOR (a 1-in-4 lie).
    function _drawCall(uint256 tableId) internal {
        Run storage r = _runs[tableId];
        r.call = FHE.randEuint8();
        FHE.allowThis(r.call);
        euint8 below = FHE.add(FHE.mul(r.pieces, INSPECT_PER_PIECE), INSPECT_BASE);
        ebool inspects = FHE.lt(r.call, below);
        ebool lie = FHE.eq(FHE.randEuint8(4), 0);
        bytes32[] memory handles = new bytes32[](1);
        handles[0] = _public(FHE.xor(inspects, lie));
        _requestReveal(tableId, handles, REVEAL_TWITCH);
    }

    // ── Reads ───────────────────────────────────────────────────────────────

    /// @notice This gate's piece bit and the pieces through (granted to the host).
    function crateOf(uint256 tableId) external view returns (ebool piece, euint8 pieces) {
        return (_runs[tableId].piece, _runs[tableId].pieces);
    }

    function runState(uint256 tableId)
        external
        view
        returns (uint8 gate, uint8 fines, uint8 compensation, uint8 tolls, bool twitch, uint8 lastCall, uint8 result, bool friend)
    {
        Run storage r = _runs[tableId];
        return (r.gate, r.fines, r.compensation, r.tolls, r.twitch, r.lastCall, r.result, r.friend);
    }
}
