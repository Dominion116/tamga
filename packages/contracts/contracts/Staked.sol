// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {SealedTable} from "./SealedTable.sol";

/// @title A sealed table that plays for a confidential token
/// @notice The games' coins are cUSDT (an ERC-7984 confidential token): a spark, a toll, a fine or a gift is
///         a real confidential transfer between the player and the game contract. The player lets the
///         game move their coins once, with `token.setOperator(game, until)`. Every amount here is a
///         sealed value. A transfer the player cannot afford moves nothing: the token never reverts on
///         a short balance, because that would leak the balance.
/// @dev One coin is 0.1 of the token (6 decimals). The contract also holds a house purse (wrapped in
///      by the deployer), which pays the computer players' stakes and the prizes.
abstract contract Staked is SealedTable {
    /// @notice The confidential token the game plays for.
    IERC7984 public immutable token;
    /// @notice One coin, in the token's base units: 0.1 cUSDT at 6 decimals.
    uint64 public constant COIN = 100_000;

    constructor(IERC7984 token_) {
        token = token_;
    }

    /// @dev Takes `amount` of the player's coins into the house. Returns what was actually moved (zero if
    ///      they could not pay), a sealed value this contract may use.
    function _charge(address from, euint64 amount) internal returns (euint64 paid) {
        FHE.allowTransient(amount, address(token));
        paid = token.confidentialTransferFrom(from, address(this), amount);
    }

    /// @dev Pays `amount` from the house purse to `to`.
    function _pay(address to, euint64 amount) internal returns (euint64 paid) {
        FHE.allowTransient(amount, address(token));
        paid = token.confidentialTransfer(to, amount);
    }
}
