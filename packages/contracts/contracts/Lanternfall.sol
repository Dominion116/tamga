// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {SealedTable} from "./SealedTable.sol";

/// @title Lanternfall (Chapter IV)
/// @notice The courier's place on a 12×12 floor is sealed, and so is every step: a sealed direction,
///         clamped to the floor under seal, so every move is legal without anyone looking. Wardens
///         walk public routes. A lit lantern unseals one bit, warm or cold (within two tiles); every
///         fifth turn the great lens unseals her quarter. A warden within one tile catches her and
///         she drops a floor. Three floors; on the third, Inspector Pell lowers his lantern.
///         Under glass, her position would simply be read.
/// @dev Directions: 0 up, 1 down, 2 left, 3 right; anything else stands still. y grows downwards;
///      she starts at (0, 11) and the stairs are at (11, 0).
contract Lanternfall is SealedTable {
    uint8 public constant GRID = 12;
    uint8 public constant FLOORS = 3;
    uint8 public constant SIGHTING_EVERY = 5;
    uint8 public constant WARM = 2;
    uint8 public constant CATCH = 1;
    uint8 public constant START_X = 0;
    uint8 public constant START_Y = 11;
    uint8 public constant STAIRS_X = 11;
    uint8 public constant STAIRS_Y = 0;
    /// @dev Inspector Pell: warden 1 on the last floor.
    uint8 public constant PELL = 1;

    uint8 public constant PHASE_MOVE = 1;
    uint8 public constant PHASE_DONE = 2;

    uint8 public constant REVEAL_MOVE = 1;

    struct Run {
        euint8 x;
        euint8 y;
        uint8 floor;
        uint8 turn;
        uint8 captures;
        uint8 litMask;
        bool sighting;
        bool pellPassed;
        uint8 quadrant;
    }

    mapping(uint256 tableId => Run) internal _runs;

    event Lantern(uint256 indexed tableId, uint8 floor, uint8 turn, uint8 warden, bool warm);
    event Sighting(uint256 indexed tableId, uint8 floor, uint8 turn, uint8 quadrant);
    event Caught(uint256 indexed tableId, uint8 floor, uint8 captures);
    event Climbed(uint256 indexed tableId, uint8 floor);
    event PellLookedAway(uint256 indexed tableId);
    event FloorsCrossed(uint256 indexed tableId, uint8 captures);

    function createTable() external returns (uint256 tableId) {
        SeatKind[] memory kinds = new SeatKind[](1);
        kinds[0] = SeatKind.Player;
        tableId = _createTable(kinds, PHASE_MOVE);
        _toStart(tableId);
    }

    /// @notice A sealed step. The wardens move on, lit lanterns answer, and the bits are unsealed.
    function move(uint256 tableId, externalEuint8 dirIn, bytes calldata inputProof) external {
        Table storage t = _ready(tableId, PHASE_MOVE);
        _onlyHost(t, tableId);
        Run storage r = _runs[tableId];
        _step(r, FHE.fromExternal(dirIn, inputProof), t.host);
        r.turn++;
        bytes32[] memory handles = _lanterns(r);
        emit Acted(tableId, 0, "move");
        _requestReveal(tableId, handles, REVEAL_MOVE);
    }

    /// @dev The step, clamped to the floor under seal.
    function _step(Run storage r, euint8 dir, address host) internal {
        euint8 x = r.x;
        euint8 y = r.y;
        y = FHE.select(FHE.and(FHE.eq(dir, 0), FHE.gt(y, 0)), FHE.sub(y, 1), y);
        y = FHE.select(FHE.and(FHE.eq(dir, 1), FHE.lt(y, GRID - 1)), FHE.add(y, 1), y);
        x = FHE.select(FHE.and(FHE.eq(dir, 2), FHE.gt(x, 0)), FHE.sub(x, 1), x);
        x = FHE.select(FHE.and(FHE.eq(dir, 3), FHE.lt(x, GRID - 1)), FHE.add(x, 1), x);
        r.x = x;
        r.y = y;
        _grant(x, host);
        _grant(y, host);
    }

    /// @dev The wardens' public places this turn: who catches, which lit lanterns answer, the stairs,
    ///      and every fifth turn the quarter. Returns the handles to unseal, in that order.
    function _lanterns(Run storage r) internal returns (bytes32[] memory handles) {
        uint8 wardens = wardenCount(r.floor);
        ebool caught = FHE.asEbool(false);
        bytes32[] memory warm = new bytes32[](wardens);
        uint8 lit;
        uint8 litMask;
        for (uint8 i = 0; i < wardens; i++) {
            (uint8 wx, uint8 wy) = wardenAt(r.floor, i, r.turn);
            if (!(r.floor == FLOORS - 1 && i == PELL)) caught = FHE.or(caught, _near(r.x, r.y, wx, wy, CATCH));
            if ((r.turn + i) % 2 == 0) {
                warm[lit++] = _public(_near(r.x, r.y, wx, wy, WARM));
                litMask |= uint8(1) << i;
            }
        }
        r.litMask = litMask;
        r.sighting = r.turn % SIGHTING_EVERY == 0;

        handles = new bytes32[](2 + lit + (r.sighting ? 1 : 0));
        handles[0] = _public(caught);
        handles[1] = _public(FHE.and(FHE.eq(r.x, STAIRS_X), FHE.eq(r.y, STAIRS_Y)));
        for (uint8 i = 0; i < lit; i++) handles[2 + i] = warm[i];
        if (r.sighting) {
            euint8 quadrant = FHE.add(FHE.asEuint8(FHE.ge(r.x, GRID / 2)), FHE.mul(FHE.asEuint8(FHE.ge(r.y, GRID / 2)), 2));
            handles[2 + lit] = _public(quadrant);
        }
    }

    /// @dev Within `reach` tiles of (wx, wy), as the king moves; bounds outside the floor are skipped.
    function _near(euint8 x, euint8 y, uint8 wx, uint8 wy, uint8 reach) internal returns (ebool) {
        ebool inX = wx + reach <= GRID - 1 ? FHE.le(x, wx + reach) : FHE.asEbool(true);
        if (wx >= reach) inX = FHE.and(inX, FHE.ge(x, wx - reach));
        ebool inY = wy + reach <= GRID - 1 ? FHE.le(y, wy + reach) : FHE.asEbool(true);
        if (wy >= reach) inY = FHE.and(inY, FHE.ge(y, wy - reach));
        return FHE.and(inX, inY);
    }

    function _onReveal(uint256 tableId, uint8, bytes calldata cleartexts) internal override {
        Table storage t = _tables[tableId];
        Run storage r = _runs[tableId];
        bool caught = _word(cleartexts, 0) != 0;
        bool atStairs = _word(cleartexts, 1) != 0;
        uint256 next = 2;
        uint8 wardens = wardenCount(r.floor);
        for (uint8 i = 0; i < wardens; i++) {
            if (r.litMask & (uint8(1) << i) == 0) continue;
            bool warm = _word(cleartexts, next++) != 0;
            if (warm && r.floor == FLOORS - 1 && i == PELL) {
                // He lowers his lantern: "I never saw you. That's allowed now, isn't it?"
                if (!r.pellPassed) emit PellLookedAway(tableId);
                r.pellPassed = true;
                continue;
            }
            emit Lantern(tableId, r.floor, r.turn, i, warm);
        }
        if (r.sighting) {
            r.quadrant = uint8(_word(cleartexts, next));
            emit Sighting(tableId, r.floor, r.turn, r.quadrant);
        }

        if (caught) {
            r.captures++;
            if (r.floor > 0) r.floor--;
            emit Caught(tableId, r.floor, r.captures);
            _toStart(tableId);
        } else if (atStairs) {
            if (r.floor + 1 == FLOORS) {
                t.phase = PHASE_DONE;
                emit FloorsCrossed(tableId, r.captures);
                _close(tableId);
            } else {
                r.floor++;
                emit Climbed(tableId, r.floor);
                _toStart(tableId);
            }
        }
    }

    /// @dev Back to the start of the floor, with fresh handles.
    function _toStart(uint256 tableId) internal {
        Run storage r = _runs[tableId];
        r.x = FHE.asEuint8(START_X);
        r.y = FHE.asEuint8(START_Y);
        r.turn = 0;
        address host = _tables[tableId].host;
        _grant(r.x, host);
        _grant(r.y, host);
    }

    // ── The wardens' public routes ──────────────────────────────────────────

    function wardenCount(uint8 floor) public pure returns (uint8) {
        return floor == 0 ? 2 : 3;
    }

    /// @dev Each route: waypoints as (x, y) byte pairs, walked tile by tile in straight legs, looping.
    function _route(uint8 floor, uint8 warden) internal pure returns (bytes memory) {
        if (floor == 0) return warden == 0 ? bytes(hex"0202090209050205") : bytes(hex"0507050a090a0907");
        if (floor == 1) {
            if (warden == 0) return hex"0101080108040104";
            return warden == 1 ? bytes(hex"0306080608090309") : bytes(hex"0a030a0a");
        }
        if (warden == 0) return hex"0201080108030203";
        return warden == 1 ? bytes(hex"0505050a") : bytes(hex"08060a060a090809");
    }

    /// @notice Where a warden stands after `turn` moves on a floor (each starts 3 tiles further along than the last).
    function wardenAt(uint8 floor, uint8 warden, uint256 turn) public pure returns (uint8 x, uint8 y) {
        bytes memory points = _route(floor, warden);
        uint256 n = points.length / 2;
        uint256 length;
        for (uint256 i = 0; i < n; i++) length += _leg(points, i, n);
        uint256 step = (uint256(warden) * 3 + turn) % length;
        for (uint256 i = 0; i < n; i++) {
            uint256 leg = _leg(points, i, n);
            if (step < leg) {
                (uint8 ax, uint8 ay) = (uint8(points[2 * i]), uint8(points[2 * i + 1]));
                (uint8 bx, uint8 by) = (uint8(points[2 * ((i + 1) % n)]), uint8(points[2 * ((i + 1) % n) + 1]));
                x = bx > ax ? ax + uint8(step) : bx < ax ? ax - uint8(step) : ax;
                y = by > ay ? ay + uint8(step) : by < ay ? ay - uint8(step) : ay;
                return (x, y);
            }
            step -= leg;
        }
    }

    function _leg(bytes memory points, uint256 i, uint256 n) internal pure returns (uint256) {
        uint256 j = (i + 1) % n;
        uint8 ax = uint8(points[2 * i]);
        uint8 ay = uint8(points[2 * i + 1]);
        uint8 bx = uint8(points[2 * j]);
        uint8 by = uint8(points[2 * j + 1]);
        uint256 dx = ax > bx ? ax - bx : bx - ax;
        uint256 dy = ay > by ? ay - by : by - ay;
        return dx > dy ? dx : dy;
    }

    // ── Reads ───────────────────────────────────────────────────────────────

    /// @notice Her place (granted to the host): decrypt both by her own lamp.
    function positionOf(uint256 tableId) external view returns (euint8 x, euint8 y) {
        return (_runs[tableId].x, _runs[tableId].y);
    }

    function runState(uint256 tableId)
        external
        view
        returns (uint8 floor, uint8 turn, uint8 captures, bool pellPassed, bool sighting, uint8 quadrant)
    {
        Run storage r = _runs[tableId];
        return (r.floor, r.turn, r.captures, r.pellPassed, r.sighting, r.quadrant);
    }
}
