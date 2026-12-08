// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8} from "@fhevm/solidity/lib/FHE.sol";
import {SealedTable} from "./SealedTable.sol";

/// @title The Appraisal (Chapter IV)
/// @notice Each player holds a card (0–15) from the Moon Well. Each card is granted to the opponent
///         and never to its holder: the courier may read Silas's card by her own lamp, never her
///         own. Three rounds: Silas's sealed policy, computed from the card he can see (hers),
///         unseals one action; then she refuses, takes his trade, or swaps blind. At the end both
///         cards unseal together and the higher wins. Under glass, each would read their own card.
/// @dev A swap gives each side a fresh handle (`card + 0`), so no handle is ever granted to the
///      player who holds it, even after the cards change hands.
contract Appraisal is SealedTable {
    uint8 public constant ROUNDS = 3;
    /// @dev Silas offers when the card he sees is at least 9, and swaps blind on the last round at 7.
    uint8 public constant WANTS = 9;
    uint8 public constant GAMBLES = 7;

    uint8 public constant SEAT_WREN = 0;
    uint8 public constant SEAT_SILAS = 1;

    uint8 public constant PHASE_SILAS = 1;
    uint8 public constant PHASE_WREN = 2;
    uint8 public constant PHASE_REVEAL = 3;
    uint8 public constant PHASE_DONE = 4;

    uint8 public constant REVEAL_SILAS = 1;
    uint8 public constant REVEAL_CARDS = 2;

    uint8 public constant SILAS_HOLD = 0;
    uint8 public constant SILAS_OFFER = 1;
    uint8 public constant SILAS_BLIND = 2;

    uint8 public constant WREN_REFUSE = 0;
    uint8 public constant WREN_TRADE = 1;
    uint8 public constant WREN_BLIND = 2;

    uint8 public constant RESULT_WON = 1;
    uint8 public constant RESULT_LOST = 2;
    uint8 public constant RESULT_TIED = 3;

    struct Hand {
        euint8 wren;
        euint8 silas;
        uint8 round;
        uint8 silasLast;
        bool swappedLast;
        uint8 wrenCard;
        uint8 silasCard;
        uint8 result;
    }

    mapping(uint256 tableId => Hand) internal _hands;

    event SilasMoved(uint256 indexed tableId, uint8 round, uint8 move);
    event WrenMoved(uint256 indexed tableId, uint8 round, uint8 move, bool swapped);
    event CardsShown(uint256 indexed tableId, uint8 wren, uint8 silas, uint8 result);

    error BadMove(uint8 move);

    function createTable() external returns (uint256 tableId) {
        SeatKind[] memory kinds = new SeatKind[](2);
        kinds[0] = SeatKind.Player;
        kinds[1] = SeatKind.Npc;
        tableId = _createTable(kinds, PHASE_SILAS);
        Hand storage h = _hands[tableId];
        _deal(tableId, h, FHE.randEuint8(16), FHE.randEuint8(16));
    }

    /// @dev Wren's card goes to everyone but her (nobody: Silas is the contract); Silas's to everyone but him.
    function _deal(uint256 tableId, Hand storage h, euint8 wren, euint8 silas) internal {
        h.wren = wren;
        h.silas = silas;
        _grantAllBut(wren, tableId, SEAT_WREN);
        _grantAllBut(silas, tableId, SEAT_SILAS);
    }

    /// @notice Silas's sealed policy runs on the card he can see; only his action is unsealed.
    function silasMove(uint256 tableId) external {
        Table storage t = _ready(tableId, PHASE_SILAS);
        _onlyHost(t, tableId);
        Hand storage h = _hands[tableId];
        euint8 move = FHE.select(FHE.ge(h.wren, WANTS), FHE.asEuint8(SILAS_OFFER), FHE.asEuint8(SILAS_HOLD));
        if (h.round == ROUNDS - 1) {
            // Last round, a middling card in her hand and no offer: he gambles on his own, blind.
            ebool blind = FHE.and(FHE.ge(h.wren, GAMBLES), FHE.lt(h.wren, WANTS));
            move = FHE.select(blind, FHE.asEuint8(SILAS_BLIND), move);
            _deal(tableId, h, h.wren, FHE.select(blind, FHE.randEuint8(16), h.silas));
        }
        bytes32[] memory handles = new bytes32[](1);
        handles[0] = _public(move);
        emit Acted(tableId, SEAT_SILAS, "silas");
        _requestReveal(tableId, handles, REVEAL_SILAS);
    }

    /// @notice The courier refuses, takes the trade (only if Silas offered), or swaps blind.
    function wrenMove(uint256 tableId, uint8 move) external {
        Table storage t = _ready(tableId, PHASE_WREN);
        _onlyHost(t, tableId);
        if (move > WREN_BLIND) revert BadMove(move);
        Hand storage h = _hands[tableId];
        bool swapped;
        if (move == WREN_TRADE && h.silasLast == SILAS_OFFER) {
            // Fresh handles, so neither is granted to the one who now holds it.
            _deal(tableId, h, FHE.add(h.silas, 0), FHE.add(h.wren, 0));
            swapped = true;
        } else if (move == WREN_BLIND) {
            _deal(tableId, h, FHE.randEuint8(16), h.silas);
        }
        h.swappedLast = swapped;
        emit WrenMoved(tableId, h.round, move, swapped);
        emit Acted(tableId, SEAT_WREN, "wren");
        if (h.round + 1 < ROUNDS) {
            h.round++;
            t.phase = PHASE_SILAS;
        } else {
            t.phase = PHASE_REVEAL;
        }
    }

    /// @notice Both cards, unsealed together.
    function unseal(uint256 tableId) external {
        _ready(tableId, PHASE_REVEAL);
        Hand storage h = _hands[tableId];
        bytes32[] memory handles = new bytes32[](2);
        handles[0] = _public(h.wren);
        handles[1] = _public(h.silas);
        _requestReveal(tableId, handles, REVEAL_CARDS);
    }

    function _onReveal(uint256 tableId, uint8 kind, bytes calldata cleartexts) internal override {
        Table storage t = _tables[tableId];
        Hand storage h = _hands[tableId];
        if (kind == REVEAL_SILAS) {
            h.silasLast = uint8(_word(cleartexts, 0));
            emit SilasMoved(tableId, h.round, h.silasLast);
            t.phase = PHASE_WREN;
        } else if (kind == REVEAL_CARDS) {
            h.wrenCard = uint8(_word(cleartexts, 0));
            h.silasCard = uint8(_word(cleartexts, 1));
            h.result = h.wrenCard > h.silasCard ? RESULT_WON : h.wrenCard < h.silasCard ? RESULT_LOST : RESULT_TIED;
            t.phase = PHASE_DONE;
            emit CardsShown(tableId, h.wrenCard, h.silasCard, h.result);
            _close(tableId);
        }
    }

    // ── Reads ───────────────────────────────────────────────────────────────

    /// @notice Both cards' handles. Only Silas's is granted to the host.
    function cardsOf(uint256 tableId) external view returns (euint8 wren, euint8 silas) {
        return (_hands[tableId].wren, _hands[tableId].silas);
    }

    /// @notice The invariant, checkable by anyone: may `who` read the courier's card? Never the host.
    function wrenCardGrantedTo(uint256 tableId, address who) external view returns (bool) {
        return FHE.isAllowed(_hands[tableId].wren, who);
    }

    function silasCardGrantedTo(uint256 tableId, address who) external view returns (bool) {
        return FHE.isAllowed(_hands[tableId].silas, who);
    }

    function handState(uint256 tableId)
        external
        view
        returns (uint8 round, uint8 silasLast, bool swappedLast, uint8 wrenCard, uint8 silasCard, uint8 result)
    {
        Hand storage h = _hands[tableId];
        return (h.round, h.silasLast, h.swappedLast, h.wrenCard, h.silasCard, h.result);
    }
}
