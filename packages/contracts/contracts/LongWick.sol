// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint16, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {Staked} from "./Staked.sol";

/// @title The Long Wick (Chapter I)
/// @notice A wick of sealed length burns a sealed amount at every spark. After each spark only one
///         bit is unsealed: still burning, or burst. Whoever's spark bursts it wins the pot. The
///         host reads a rough band of what is left by their own lamp; the full log is unsealed at
///         the end. Under glass, whoever saw the remaining length would snipe the last spark.
/// @dev Crowd sparks are NPC turns: public actions the host's client sends from the story script.
contract LongWick is Staked {
    /// @notice What a spark costs: one coin (0.1 cUSDT), paid into the pot.
    uint64 public constant STAKE = COIN;
    uint8 public constant MIN_SEATS = 2;
    uint8 public constant MAX_SEATS = 6;
    /// @dev The wick is 128–383 long; each spark burns 1–64.
    uint16 public constant MIN_WICK = 128;

    uint8 public constant PHASE_BURNING = 1;
    uint8 public constant PHASE_BURST = 2;
    uint8 public constant PHASE_LOGGED = 3;

    uint8 public constant REVEAL_SPARK = 1;
    uint8 public constant REVEAL_LOG = 2;

    /// @dev Bands, as `bandOf` decrypts: more than half left, more than a fifth, or less.
    uint8 public constant BAND_LONG = 0;
    uint8 public constant BAND_LOW = 1;
    uint8 public constant BAND_EMBERS = 2;

    struct Wick {
        euint16 length;
        euint16 burned;
        euint8 band;
        uint16 sparks;
        uint8 lastSeat;
        uint8 winner;
    }

    mapping(uint256 tableId => Wick) internal _wicks;
    mapping(uint256 tableId => euint16[]) internal _burns;
    /// @dev Every stake paid in, sealed. The computer players' stakes come from the house purse.
    mapping(uint256 tableId => euint64) internal _pots;
    mapping(uint256 tableId => uint8[]) internal _burnSeats;

    event Sparked(uint256 indexed tableId, uint8 seat, bool burst);
    event WickLog(uint256 indexed tableId, uint256 length, uint8[] seats, uint256[] burns);

    error NotYourTurn(uint256 tableId, uint8 seat);
    error BadSeatCount(uint8 seats);

    constructor(IERC7984 token_) Staked(token_) {}

    function createTable(uint8 seatCount) external returns (uint256 tableId) {
        if (seatCount < MIN_SEATS || seatCount > MAX_SEATS) revert BadSeatCount(seatCount);
        SeatKind[] memory kinds = new SeatKind[](seatCount);
        kinds[0] = SeatKind.Player;
        for (uint8 i = 1; i < seatCount; i++) kinds[i] = SeatKind.Npc;
        tableId = _createTable(kinds, PHASE_BURNING);

        Wick storage w = _wicks[tableId];
        w.length = FHE.add(FHE.randEuint16(256), MIN_WICK);
        w.burned = FHE.asEuint16(0);
        w.band = FHE.asEuint8(BAND_LONG);
        _pots[tableId] = FHE.asEuint64(0);
        FHE.allowThis(_pots[tableId]);
        FHE.allowThis(w.length);
        FHE.allowThis(w.burned);
        _grant(w.band, msg.sender);
    }

    /// @notice The seat whose turn it is buys a spark: a sealed burn, and one bit to unseal.
    function spark(uint256 tableId, uint8 seat) external {
        Table storage t = _ready(tableId, PHASE_BURNING);
        _onlyHost(t, tableId);
        if (seat != t.turn) revert NotYourTurn(tableId, seat);

        // The stake goes into the pot: the player's from their own coins, a computer player's from the house.
        euint64 paid = seat == 0 ? _charge(t.host, FHE.asEuint64(STAKE)) : FHE.asEuint64(STAKE);
        _pots[tableId] = FHE.add(_pots[tableId], paid);
        FHE.allowThis(_pots[tableId]);

        Wick storage w = _wicks[tableId];
        euint16 burn = FHE.add(FHE.asEuint16(FHE.randEuint8(64)), 1);
        w.burned = FHE.add(w.burned, burn);
        ebool burst = FHE.ge(w.burned, w.length);

        // What is left, as a band: length > 2·burned (more than half), 4·length > 5·burned (a fifth).
        ebool long_ = FHE.gt(w.length, FHE.mul(w.burned, 2));
        ebool low = FHE.gt(FHE.mul(w.length, 4), FHE.mul(w.burned, 5));
        w.band = FHE.select(long_, FHE.asEuint8(BAND_LONG), FHE.select(low, FHE.asEuint8(BAND_LOW), FHE.asEuint8(BAND_EMBERS)));

        FHE.allowThis(w.burned);
        FHE.allowThis(burn);
        _grant(w.band, t.host);
        _burns[tableId].push(burn);
        _burnSeats[tableId].push(seat);
        w.sparks++;
        w.lastSeat = seat;

        bytes32[] memory handles = new bytes32[](1);
        handles[0] = _public(burst);
        emit Acted(tableId, seat, "spark");
        _requestReveal(tableId, handles, REVEAL_SPARK);
    }

    /// @notice The seat whose turn it is lets it pass.
    function hold(uint256 tableId, uint8 seat) external {
        Table storage t = _ready(tableId, PHASE_BURNING);
        _onlyHost(t, tableId);
        if (seat != t.turn) revert NotYourTurn(tableId, seat);
        t.turn = (seat + 1) % t.seatCount;
        emit Acted(tableId, seat, "hold");
    }

    /// @notice After the burst: unseal the wick's length and every burn.
    function revealLog(uint256 tableId) external {
        _ready(tableId, PHASE_BURST);
        euint16[] storage burns = _burns[tableId];
        bytes32[] memory handles = new bytes32[](burns.length + 1);
        handles[0] = _public(_wicks[tableId].length);
        for (uint256 i = 0; i < burns.length; i++) handles[i + 1] = _public(burns[i]);
        _requestReveal(tableId, handles, REVEAL_LOG);
    }

    function _onReveal(uint256 tableId, uint8 kind, bytes calldata cleartexts) internal override {
        Table storage t = _tables[tableId];
        Wick storage w = _wicks[tableId];
        if (kind == REVEAL_SPARK) {
            bool burst = _word(cleartexts, 0) != 0;
            emit Sparked(tableId, w.lastSeat, burst);
            if (burst) {
                t.phase = PHASE_BURST;
                w.winner = w.lastSeat;
                // The player who burns the last piece takes the pot; a computer player's win stays in the house.
                if (w.lastSeat == 0) _pay(t.host, _pots[tableId]);
            } else {
                t.turn = (w.lastSeat + 1) % t.seatCount;
            }
        } else if (kind == REVEAL_LOG) {
            uint256 n = _burns[tableId].length;
            uint256[] memory burns = new uint256[](n);
            for (uint256 i = 0; i < n; i++) burns[i] = _word(cleartexts, i + 1);
            t.phase = PHASE_LOGGED;
            emit WickLog(tableId, _word(cleartexts, 0), _burnSeats[tableId], burns);
            _close(tableId);
        }
    }

    // ── Reads ───────────────────────────────────────────────────────────────

    /// @notice The band of wick left (granted to the host): decrypt it by your own lamp.
    function bandOf(uint256 tableId) external view returns (euint8) {
        return _wicks[tableId].band;
    }

    function wickState(uint256 tableId) external view returns (uint16 sparks, uint8 lastSeat, uint8 winner) {
        Wick storage w = _wicks[tableId];
        return (w.sparks, w.lastSeat, w.winner);
    }

    function wickHandles(uint256 tableId) external view returns (euint16 length, euint16 burned) {
        return (_wicks[tableId].length, _wicks[tableId].burned);
    }
}
