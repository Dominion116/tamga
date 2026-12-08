import "@fhevm/hardhat-plugin";
import "@nomicfoundation/hardhat-chai-matchers";
import "@nomicfoundation/hardhat-ethers";
import "@nomicfoundation/hardhat-verify";
import "@typechain/hardhat";
import "hardhat-deploy";
import "hardhat-gas-reporter";
import "solidity-coverage";
import type { HardhatUserConfig } from "hardhat/config";
import { vars } from "hardhat/config";

/*
 * Tamga's contracts (PRD §9), from Zama's fhevm-hardhat-template. Tests run on the FHEVM mock.
 * Secrets for Sepolia live in Hardhat's own vars store (outside the repo):
 *   npx hardhat vars set DEPLOYER_PRIVATE_KEY   (a key funded with Sepolia ETH)
 *   npx hardhat vars set SEPOLIA_RPC_URL
 *   npx hardhat vars set ETHERSCAN_API_KEY
 */

const TEST_MNEMONIC = "test test test test test test test test test test test junk";
const DEPLOYER_KEY = vars.get("DEPLOYER_PRIVATE_KEY", "");
const SEPOLIA_RPC_URL = vars.get("SEPOLIA_RPC_URL", "https://ethereum-sepolia-rpc.publicnode.com");

const config: HardhatUserConfig = {
  defaultNetwork: "hardhat",
  namedAccounts: { deployer: 0 },
  etherscan: { apiKey: vars.get("ETHERSCAN_API_KEY", "") },
  gasReporter: { currency: "USD", enabled: Boolean(process.env.REPORT_GAS), excludeContracts: [] },
  networks: {
    hardhat: { accounts: { mnemonic: TEST_MNEMONIC }, chainId: 31337 },
    sepolia: {
      accounts: DEPLOYER_KEY ? [DEPLOYER_KEY] : [],
      chainId: 11155111,
      url: SEPOLIA_RPC_URL,
    },
  },
  paths: { artifacts: "./artifacts", cache: "./cache", sources: "./contracts", tests: "./test" },
  solidity: {
    version: "0.8.27",
    settings: {
      metadata: { bytecodeHash: "none" },
      optimizer: { enabled: true, runs: 200 },
      evmVersion: "cancun",
    },
  },
  typechain: { outDir: "typechain-types", target: "ethers-v6" },
  mocha: { timeout: 600_000 },
};

export default config;
