// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint16, euint64, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {Staked} from "./Staked.sol";

/// @title The Gift Ring (Chapter V)
/// @notice Eight seats go into the Moon Well with sealed random keys; the keys are sorted under seal
///         over four transactions, and the seat at position k gives to the seat at k+1, so the ring
///         is one cycle and nobody draws themselves. Each giver is granted only their own receiver.
///         Gifts are sealed Wax amounts. In the morning everyone seals a guess of their giver; the
///         ring and the guesses are unsealed together, and a right guess scores, as does a giver
///         nobody guessed. Under glass, everyone would see who is buying for them.
/// @dev Seat 0 is the host; seats 1–7 are contract-held NPC seats whose gifts and guesses are
///      on-chain draws. Keys are 12 random bits times 8 plus the seat, so they never tie. The sort is
///      Batcher's odd–even merge network for 8 (19 compare-and-swaps in 6 layers).
contract GiftRing is Staked {
    uint8 public constant SEATS = 8;
    uint8 public constant BATCHES = 4;
    uint8 public constant MAX_GIFT = 5;

    uint8 public constant PHASE_FORMING = 1;
    uint8 public constant PHASE_GIFTS = 2;
    uint8 public constant PHASE_NIGHT = 3;
    uint8 public constant PHASE_GUESS = 4;
    uint8 public constant PHASE_UNSEAL = 5;
    uint8 public constant PHASE_DONE = 6;

    uint8 public constant REVEAL_RING = 1;

    struct Ring {
        euint16[SEATS] keys;
        /// @dev Seats in ring order: order[k] gives to order[k + 1].
        euint8[SEATS] order;
        euint8[SEATS] gifts;
        euint8[SEATS] guesses;
        euint8 hostReceiver;
        euint8 hostGiver;
        euint8 hostReceived;
        uint8 batch;
        bool hostGifted;
        bool hostGuessed;
        uint8[SEATS] ringOrder;
        uint8[SEATS] scores;
    }

    mapping(uint256 tableId => Ring) internal _rings;

    event Formed(uint256 indexed tableId, uint8 batch);
    event RingShown(uint256 indexed tableId, uint8[8] order, uint8[8] guesses, uint8[8] scores);

    error AlreadyDone(uint256 tableId);

    constructor(IERC7984 token_) Staked(token_) {}

    function createTable() external returns (uint256 tableId) {
        SeatKind[] memory kinds = new SeatKind[](SEATS);
        kinds[0] = SeatKind.Player;
        for (uint8 i = 1; i < SEATS; i++) kinds[i] = SeatKind.Npc;
        tableId = _createTable(kinds, PHASE_FORMING);
    }

    /// @notice One turn of the Moon Well: the draw and part of the sort. Four in all.
    function form(uint256 tableId) external {
        Table storage t = _ready(tableId, PHASE_FORMING);
        _onlyHost(t, tableId);
        Ring storage r = _rings[tableId];
        uint8 batch = r.batch;
        if (batch == 0) {
            for (uint8 i = 0; i < SEATS; i++) {
                r.keys[i] = FHE.add(FHE.shl(FHE.randEuint16(4096), 3), uint16(i));
                r.order[i] = FHE.asEuint8(i);
            }
            _layer(r, hex"0001020304050607");
        } else if (batch == 1) {
            _layer(r, hex"0002010304060507");
            _layer(r, hex"01020506");
        } else if (batch == 2) {
            _layer(r, hex"0004010502060307");
            _layer(r, hex"02040305");
        } else {
            _layer(r, hex"010203040506");
            _hostLinks(tableId, r);
        }
        for (uint8 i = 0; i < SEATS; i++) {
            FHE.allowThis(r.keys[i]);
            FHE.allowThis(r.order[i]);
        }
        r.batch = batch + 1;
        if (r.batch == BATCHES) t.phase = PHASE_GIFTS;
        emit Formed(tableId, batch);
        emit Acted(tableId, 0, "form");
    }

    /// @dev Compare-and-swap for each (i, j) byte pair: the smaller key goes first, its seat with it.
    function _layer(Ring storage r, bytes memory pairs) internal {
        for (uint256 p = 0; p + 1 < pairs.length; p += 2) {
            uint8 i = uint8(pairs[p]);
            uint8 j = uint8(pairs[p + 1]);
            ebool swap = FHE.gt(r.keys[i], r.keys[j]);
            (r.keys[i], r.keys[j]) = (FHE.select(swap, r.keys[j], r.keys[i]), FHE.select(swap, r.keys[i], r.keys[j]));
            (r.order[i], r.order[j]) = (FHE.select(swap, r.order[j], r.order[i]), FHE.select(swap, r.order[i], r.order[j]));
        }
    }

    /// @dev The host's receiver (granted to the host) and giver (kept by the contract).
    function _hostLinks(uint256 tableId, Ring storage r) internal {
        euint8 receiver = r.order[1];
        euint8 giver = r.order[SEATS - 1];
        for (uint8 k = 1; k < SEATS; k++) {
            ebool here = FHE.eq(r.order[k], 0);
            receiver = FHE.select(here, r.order[(k + 1) % SEATS], receiver);
            giver = FHE.select(here, r.order[k - 1], giver);
        }
        r.hostReceiver = receiver;
        r.hostGiver = giver;
        _grant(receiver, _tables[tableId].host);
        FHE.allowThis(giver);
    }

    /// @notice The host seals a gift of Wax (clamped to 1–5) for the receiver only they know.
    function gift(uint256 tableId, externalEuint8 amountIn, bytes calldata inputProof) external {
        Table storage t = _ready(tableId, PHASE_GIFTS);
        _onlyHost(t, tableId);
        Ring storage r = _rings[tableId];
        if (r.hostGifted) revert AlreadyDone(tableId);
        r.gifts[0] = FHE.max(FHE.min(FHE.fromExternal(amountIn, inputProof), MAX_GIFT), 1);
        _grant(r.gifts[0], t.host);
        // The present is real coins: its sealed amount leaves the player's balance (to a computer player's purse).
        _charge(t.host, FHE.mul(FHE.asEuint64(r.gifts[0]), COIN));
        r.hostGifted = true;
        emit Acted(tableId, 0, "gift");
    }

    /// @notice The other seats seal their gifts (1–4 Wax, drawn).
    function npcGifts(uint256 tableId) external {
        Table storage t = _ready(tableId, PHASE_GIFTS);
        _onlyHost(t, tableId);
        Ring storage r = _rings[tableId];
        if (!r.hostGifted) revert WrongPhase(tableId, t.phase);
        for (uint8 i = 1; i < SEATS; i++) {
            r.gifts[i] = FHE.add(FHE.randEuint8(4), 1);
            FHE.allowThis(r.gifts[i]);
        }
        t.phase = PHASE_NIGHT;
        emit Acted(tableId, 1, "gifts");
    }

    /// @notice Morning: the host may read what their giver sent them.
    function morning(uint256 tableId) external {
        Table storage t = _ready(tableId, PHASE_NIGHT);
        _onlyHost(t, tableId);
        Ring storage r = _rings[tableId];
        euint8 received = FHE.asEuint8(0);
        for (uint8 i = 1; i < SEATS; i++) received = FHE.select(FHE.eq(r.hostGiver, i), r.gifts[i], received);
        r.hostReceived = received;
        _grant(received, t.host);
        // And the one the host is given arrives the same way, paid from the house purse.
        _pay(t.host, FHE.mul(FHE.asEuint64(received), COIN));
        t.phase = PHASE_GUESS;
        emit Acted(tableId, 0, "morning");
    }

    /// @notice The host seals a guess of their giver (a seat).
    function guess(uint256 tableId, externalEuint8 seatIn, bytes calldata inputProof) external {
        Table storage t = _ready(tableId, PHASE_GUESS);
        _onlyHost(t, tableId);
        Ring storage r = _rings[tableId];
        if (r.hostGuessed) revert AlreadyDone(tableId);
        r.guesses[0] = FHE.fromExternal(seatIn, inputProof);
        _grant(r.guesses[0], t.host);
        r.hostGuessed = true;
        emit Acted(tableId, 0, "guess");
    }

    /// @notice The other seats seal their guesses (drawn).
    function npcGuesses(uint256 tableId) external {
        Table storage t = _ready(tableId, PHASE_GUESS);
        _onlyHost(t, tableId);
        Ring storage r = _rings[tableId];
        if (!r.hostGuessed) revert WrongPhase(tableId, t.phase);
        for (uint8 i = 1; i < SEATS; i++) {
            r.guesses[i] = FHE.randEuint8(8);
            FHE.allowThis(r.guesses[i]);
        }
        t.phase = PHASE_UNSEAL;
        emit Acted(tableId, 1, "guesses");
    }

    /// @notice The ring and every guess, unsealed together; the scores follow in finalize.
    function unsealRing(uint256 tableId) external {
        _ready(tableId, PHASE_UNSEAL);
        Ring storage r = _rings[tableId];
        bytes32[] memory handles = new bytes32[](2 * SEATS);
        for (uint8 i = 0; i < SEATS; i++) {
            handles[i] = _public(r.order[i]);
            handles[SEATS + i] = _public(r.guesses[i]);
        }
        _requestReveal(tableId, handles, REVEAL_RING);
    }

    function _onReveal(uint256 tableId, uint8, bytes calldata cleartexts) internal override {
        Ring storage r = _rings[tableId];
        uint8[SEATS] memory order;
        uint8[SEATS] memory guesses;
        uint8[SEATS] memory position;
        uint8[SEATS] memory scores;
        for (uint8 k = 0; k < SEATS; k++) {
            order[k] = uint8(_word(cleartexts, k));
            guesses[k] = uint8(_word(cleartexts, SEATS + k));
            position[order[k]] = k;
        }
        for (uint8 s = 0; s < SEATS; s++) {
            uint8 giver = order[(position[s] + SEATS - 1) % SEATS];
            if (guesses[s] == giver) scores[s]++;
            else scores[giver]++;
        }
        r.ringOrder = order;
        r.scores = scores;
        _tables[tableId].phase = PHASE_DONE;
        emit RingShown(tableId, order, guesses, scores);
        _close(tableId);
    }

    // ── Reads ───────────────────────────────────────────────────────────────

    /// @notice The host's receiver, and what their giver sent them (both granted to the host).
    function hostLinksOf(uint256 tableId) external view returns (euint8 receiver, euint8 received) {
        return (_rings[tableId].hostReceiver, _rings[tableId].hostReceived);
    }

    /// @notice The ring order's handles (sealed; granted to nobody but this contract until unsealed).
    function orderOf(uint256 tableId) external view returns (euint8[8] memory) {
        return _rings[tableId].order;
    }

    function ringState(uint256 tableId) external view returns (uint8 batch, uint8[8] memory order, uint8[8] memory scores) {
        Ring storage r = _rings[tableId];
        return (r.batch, r.ringOrder, r.scores);
    }
}
