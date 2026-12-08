// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ERC7984} from "@openzeppelin/confidential-contracts/token/ERC7984/ERC7984.sol";

/// @title Wax
/// @notice Tamga's play token (PRD §9.2): a confidential ERC-7984, so every balance is sealed. It has
///         no value. The faucet (the API's minter key) drips it once a day per address; anyone may
///         burn their own. The amount minted is public; what is burned is sealed.
contract Wax is ERC7984, ZamaEthereumConfig, Ownable {
    /// @dev 5 Wax a drip, at 6 decimals.
    uint64 public constant DRIP = 5_000_000;
    uint256 public constant COOLDOWN = 1 days;

    address public minter;
    /// @notice Every Wax ever minted (public, in base units).
    uint256 public minted;
    mapping(address account => uint256) public lastDrip;

    event MinterSet(address indexed minter);
    event Dripped(address indexed to, uint64 amount);

    error NotMinter(address caller);
    error TooSoon(address to, uint256 nextAt);

    constructor(address owner_) ERC7984("Wax", "WAX", "") Ownable(owner_) {}

    function setMinter(address minter_) external onlyOwner {
        minter = minter_;
        emit MinterSet(minter_);
    }

    /// @notice "Top up your purse": 5 Wax to `to`, at most once a day per address.
    function drip(address to) external {
        if (msg.sender != minter && msg.sender != owner()) revert NotMinter(msg.sender);
        uint256 last = lastDrip[to];
        if (last != 0 && block.timestamp < last + COOLDOWN) revert TooSoon(to, last + COOLDOWN);
        lastDrip[to] = block.timestamp;
        minted += DRIP;
        _mint(to, FHE.asEuint64(DRIP));
        emit Dripped(to, DRIP);
    }

    /// @notice Burns up to `amount` of the caller's own Wax (a sealed amount; nothing if short).
    function burn(externalEuint64 amountIn, bytes calldata inputProof) external returns (euint64 burned) {
        burned = _burn(msg.sender, FHE.fromExternal(amountIn, inputProof));
    }

    /// @notice Lets the owner read the sealed total supply (for the supply invariant and audits).
    function discloseSupply() external onlyOwner returns (euint64 supply) {
        supply = confidentialTotalSupply();
        FHE.allow(supply, owner());
    }
}
