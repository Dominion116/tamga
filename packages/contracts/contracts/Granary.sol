// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint16, externalEbool, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {SealedTable} from "./SealedTable.sol";

/// @title Granary Nights and the Lantern Vote (Chapter III)
/// @notice Granary Nights: six households share one granary for five nights. Every night each seals
///         how much it takes; if the takes outrun the stock, the village starves. The stock then
///         regrows by a sealed amount, and the morning bell unseals only two things: survived or
///         not, and a rough band. Under glass, the visible stock turns the commons into a race.
///
///         The Lantern Vote, a mode of the same contract: eight seal a yes or a no; only the count
///         is unsealed. Under glass, voters vote as they are watched to vote.
/// @dev NPC takes are a public personality base, softened by public influence flags from dialogue
///      and by a critical bell, plus a sealed draw. NPC ballots are randEuint8(16) < trust, with
///      trust a public score earned in the chapter.
contract Granary is SealedTable {
    // ── Granary Nights ──
    uint8 public constant HOUSEHOLDS = 6;
    uint8 public constant NIGHTS = 5;
    uint8 public constant MAX_TAKE = 10;
    /// @dev What the host's household eats in a night.
    uint8 public constant NEEDS = 2;
    uint16 public constant START_STOCK = 90;
    uint16 public constant PLENTY = 50;
    uint16 public constant LOW = 25;

    /// @dev Influence flags (bits): the host talked to the Tollers, Widow Ames, the Fenns.
    uint8 public constant TALKED_TOLLERS = 1;
    uint8 public constant TALKED_AMES = 2;
    uint8 public constant TALKED_FENN = 4;

    uint8 public constant PHASE_TAKE = 1;
    uint8 public constant PHASE_NIGHT = 2;
    uint8 public constant PHASE_DONE = 3;

    uint8 public constant BAND_PLENTY = 0;
    uint8 public constant BAND_LOW = 1;
    uint8 public constant BAND_CRITICAL = 2;

    uint8 public constant RESULT_WON = 1;
    uint8 public constant RESULT_HUNGRY = 2;
    uint8 public constant RESULT_STARVED = 3;

    // ── The Lantern Vote ──
    uint8 public constant VOTERS = 8;
    uint8 public constant NEEDED = 5;
    uint8 public constant MAX_TRUST = 16;

    uint8 public constant PHASE_BALLOT = 11;
    uint8 public constant PHASE_CASTING = 12;
    uint8 public constant PHASE_COUNTING = 13;
    uint8 public constant PHASE_COUNTED = 14;

    uint8 public constant RESULT_PASSED = 11;
    uint8 public constant RESULT_FAILED = 12;

    uint8 public constant REVEAL_MORNING = 1;
    uint8 public constant REVEAL_COUNT = 2;

    struct Nights {
        euint16 stock;
        euint8 pantry;
        euint8 hungry;
        euint8[HOUSEHOLDS] takes;
        uint8 night;
        uint8 influence;
        bool critical;
        bool hostTook;
        uint8 result;
    }

    struct Vote {
        euint8 yes;
        ebool hostBallot;
        uint8 trust;
        uint16 cast;
        uint8 count;
        uint8 result;
    }

    mapping(uint256 tableId => Nights) internal _nights;
    mapping(uint256 tableId => Vote) internal _votes;

    event Morning(uint256 indexed tableId, uint8 night, bool survived, uint8 band);
    event NightsEnded(uint256 indexed tableId, uint8 result, uint8 hungryNights);
    event Counted(uint256 indexed tableId, uint8 yes, uint8 result);

    error BadTrust(uint8 trust);
    error AlreadyCast(uint256 tableId, uint8 seat);

    // ── Granary Nights ──────────────────────────────────────────────────────

    /// @param influence TALKED_* flags from the chapter's dialogue.
    function createGranary(uint8 influence) external returns (uint256 tableId) {
        tableId = _createTable(_npcSeats(HOUSEHOLDS), PHASE_TAKE);
        Nights storage n = _nights[tableId];
        n.influence = influence;
        n.stock = FHE.asEuint16(START_STOCK);
        n.pantry = FHE.asEuint8(0);
        n.hungry = FHE.asEuint8(0);
        FHE.allowThis(n.stock);
        FHE.allowThis(n.hungry);
        _grant(n.pantry, msg.sender);
    }

    /// @notice The host seals tonight's take (clamped to 0–10); their household eats two.
    function take(uint256 tableId, externalEuint8 sacksIn, bytes calldata inputProof) external {
        Table storage t = _ready(tableId, PHASE_TAKE);
        _onlyHost(t, tableId);
        Nights storage n = _nights[tableId];
        if (n.hostTook) revert AlreadyCast(tableId, 0);
        euint8 sacks = FHE.min(FHE.fromExternal(sacksIn, inputProof), MAX_TAKE);
        n.takes[0] = sacks;
        FHE.allowThis(sacks);

        euint8 store = FHE.add(n.pantry, sacks);
        ebool hungry = FHE.lt(store, NEEDS);
        n.pantry = FHE.select(hungry, FHE.asEuint8(0), FHE.sub(store, NEEDS));
        n.hungry = FHE.add(n.hungry, FHE.asEuint8(hungry));
        _grant(n.pantry, t.host);
        FHE.allowThis(n.hungry);
        n.hostTook = true;
        emit Acted(tableId, 0, "take");
    }

    /// @notice The five other households seal their takes: habit, softened, plus a sealed draw.
    function npcTakes(uint256 tableId) external {
        Table storage t = _ready(tableId, PHASE_TAKE);
        _onlyHost(t, tableId);
        Nights storage n = _nights[tableId];
        if (!n.hostTook) revert WrongPhase(tableId, t.phase);
        for (uint8 i = 1; i < HOUSEHOLDS; i++) {
            euint8 sacks = FHE.add(FHE.randEuint8(4), _habit(n, i));
            n.takes[i] = sacks;
            FHE.allowThis(sacks);
        }
        t.phase = PHASE_NIGHT;
        emit Acted(tableId, 1, "npcTakes");
    }

    /// @dev A household's public base for tonight (1–6): its habit, less what the host's words and a
    ///      critical bell take off. Seat 1 the Tollers, 2 Widow Ames, 3 the Fenns, 4 the Corrins, 5 Old Haddow.
    function _habit(Nights storage n, uint8 seat) internal view returns (uint8 base) {
        uint8[6] memory bases = [0, 6, 3, 5, 4, 2];
        base = bases[seat];
        if (seat == 1 && n.influence & TALKED_TOLLERS != 0) base -= 2;
        if (seat == 2 && n.influence & TALKED_AMES != 0) base -= 1;
        if (seat == 3 && n.influence & TALKED_FENN != 0) base -= 1;
        if (n.critical && base > 1) base -= 1;
    }

    /// @notice Dawn: the stock is counted and regrows; the bell unseals survived and the band.
    function dawn(uint256 tableId) external {
        Table storage t = _ready(tableId, PHASE_NIGHT);
        _onlyHost(t, tableId);
        Nights storage n = _nights[tableId];
        euint16 total = FHE.asEuint16(n.takes[0]);
        for (uint8 i = 1; i < HOUSEHOLDS; i++) total = FHE.add(total, FHE.asEuint16(n.takes[i]));
        ebool survived = FHE.le(total, n.stock);
        // Regrowth 4–26; a starved granary is empty, so the stock never wraps below zero.
        euint16 regrow = FHE.add(FHE.asEuint16(FHE.add(FHE.randEuint8(16), FHE.randEuint8(8))), 4);
        n.stock = FHE.select(survived, FHE.add(FHE.sub(n.stock, total), regrow), FHE.asEuint16(0));
        FHE.allowThis(n.stock);
        euint8 band = FHE.select(
            FHE.ge(n.stock, PLENTY),
            FHE.asEuint8(BAND_PLENTY),
            FHE.select(FHE.ge(n.stock, LOW), FHE.asEuint8(BAND_LOW), FHE.asEuint8(BAND_CRITICAL))
        );

        bool last = n.night + 1 == NIGHTS;
        bytes32[] memory handles = new bytes32[](last ? 3 : 2);
        handles[0] = _public(survived);
        handles[1] = _public(band);
        if (last) handles[2] = _public(n.hungry);
        emit Acted(tableId, 0, "dawn");
        _requestReveal(tableId, handles, REVEAL_MORNING);
    }

    /// @notice The host's pantry, by their own lamp.
    function pantryOf(uint256 tableId) external view returns (euint8) {
        return _nights[tableId].pantry;
    }

    /// @notice The stock, for tests and the end-of-game proof (granted to nobody but this contract).
    function stockOf(uint256 tableId) external view returns (euint16) {
        return _nights[tableId].stock;
    }

    function nightsState(uint256 tableId) external view returns (uint8 night, bool critical, bool hostTook, uint8 result) {
        Nights storage n = _nights[tableId];
        return (n.night, n.critical, n.hostTook, n.result);
    }

    // ── The Lantern Vote ────────────────────────────────────────────────────

    /// @param trust The public trust the host earned in the chapter, 0–16.
    function createVote(uint8 trust) external returns (uint256 tableId) {
        if (trust > MAX_TRUST) revert BadTrust(trust);
        tableId = _createTable(_npcSeats(VOTERS), PHASE_BALLOT);
        Vote storage v = _votes[tableId];
        v.trust = trust;
        v.yes = FHE.asEuint8(0);
        FHE.allowThis(v.yes);
    }

    /// @notice The host seals a yes or a no. They may read their own ballot; nobody may read another's.
    function castBallot(uint256 tableId, externalEbool ballotIn, bytes calldata inputProof) external {
        Table storage t = _ready(tableId, PHASE_BALLOT);
        _onlyHost(t, tableId);
        Vote storage v = _votes[tableId];
        v.hostBallot = FHE.fromExternal(ballotIn, inputProof);
        _grant(v.hostBallot, t.host);
        _count(v, v.hostBallot, 0);
        t.phase = PHASE_CASTING;
        emit Acted(tableId, 0, "ballot");
    }

    /// @notice A villager seals a ballot: yes when a draw from the Moon Well falls under the trust.
    function npcBallot(uint256 tableId, uint8 seat) external {
        Table storage t = _ready(tableId, PHASE_CASTING);
        _onlyHost(t, tableId);
        if (seat == 0 || seat >= VOTERS) revert BadSeat(tableId, seat);
        Vote storage v = _votes[tableId];
        if (v.cast & (uint16(1) << seat) != 0) revert AlreadyCast(tableId, seat);
        _count(v, FHE.lt(FHE.randEuint8(16), v.trust), seat);
        if (v.count == VOTERS) t.phase = PHASE_COUNTING;
        emit Acted(tableId, seat, "ballot");
    }

    function _count(Vote storage v, ebool ballot, uint8 seat) internal {
        v.yes = FHE.add(v.yes, FHE.asEuint8(ballot));
        FHE.allowThis(v.yes);
        v.cast |= uint16(1) << seat;
        v.count++;
    }

    /// @notice Every ballot is in: unseal the count, and only the count.
    function tally(uint256 tableId) external {
        _ready(tableId, PHASE_COUNTING);
        bytes32[] memory handles = new bytes32[](1);
        handles[0] = _public(_votes[tableId].yes);
        _requestReveal(tableId, handles, REVEAL_COUNT);
    }

    function ballotOf(uint256 tableId) external view returns (ebool) {
        return _votes[tableId].hostBallot;
    }

    function voteState(uint256 tableId) external view returns (uint8 trust, uint16 cast, uint8 count, uint8 result) {
        Vote storage v = _votes[tableId];
        return (v.trust, v.cast, v.count, v.result);
    }

    // ── Reveals ─────────────────────────────────────────────────────────────

    function _onReveal(uint256 tableId, uint8 kind, bytes calldata cleartexts) internal override {
        Table storage t = _tables[tableId];
        if (kind == REVEAL_MORNING) {
            Nights storage n = _nights[tableId];
            bool survived = _word(cleartexts, 0) != 0;
            uint8 band = uint8(_word(cleartexts, 1));
            emit Morning(tableId, n.night, survived, band);
            n.critical = band == BAND_CRITICAL;
            if (!survived) {
                _endNights(tableId, RESULT_STARVED, 0);
            } else if (n.night + 1 == NIGHTS) {
                uint8 hungry = uint8(_word(cleartexts, 2));
                _endNights(tableId, hungry > 0 ? RESULT_HUNGRY : RESULT_WON, hungry);
            } else {
                n.night++;
                n.hostTook = false;
                t.phase = PHASE_TAKE;
            }
        } else if (kind == REVEAL_COUNT) {
            Vote storage v = _votes[tableId];
            uint8 yes = uint8(_word(cleartexts, 0));
            v.result = yes >= NEEDED ? RESULT_PASSED : RESULT_FAILED;
            t.phase = PHASE_COUNTED;
            emit Counted(tableId, yes, v.result);
            _close(tableId);
        }
    }

    function _endNights(uint256 tableId, uint8 result, uint8 hungry) internal {
        _nights[tableId].result = result;
        _tables[tableId].phase = PHASE_DONE;
        emit NightsEnded(tableId, result, hungry);
        _close(tableId);
    }

    function _npcSeats(uint8 count) internal pure returns (SeatKind[] memory kinds) {
        kinds = new SeatKind[](count);
        kinds[0] = SeatKind.Player;
        for (uint8 i = 1; i < count; i++) kinds[i] = SeatKind.Npc;
    }
}
