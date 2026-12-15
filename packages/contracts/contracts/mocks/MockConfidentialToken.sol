// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {ERC7984} from "@openzeppelin/confidential-contracts/token/ERC7984/ERC7984.sol";

/// @notice A stand-in for cUSDT in the tests: an ERC-7984 anyone can mint to. Never deployed on Sepolia, where
///         the games play for Zama's own confidential USDT wrapper.
contract MockConfidentialToken is ERC7984, ZamaEthereumConfig {
    constructor() ERC7984("Mock cUSDT", "mcUSDT", "") {}

    function mintPlain(address to, uint64 amount) external {
        _mint(to, FHE.asEuint64(amount));
    }
}
