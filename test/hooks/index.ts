import * as Mocha from "mocha";

import { network } from "hardhat";

import "./assertion/equalStETH.js";
import "./assertion/revertedWithOZAccessControlError.js";

// Increase number of stack frames shown in error messages
Error.stackTraceLimit = Infinity;

// Global ethers instance for Hardhat 3 compatibility
// This is set up in beforeAll and used by test files via getEthers()
let _ethersInstance: Awaited<ReturnType<typeof network.connect>>["ethers"] | null = null;

/**
 * Get the ethers instance. Must be called after beforeAll hook has run.
 */
export function getEthers() {
  if (!_ethersInstance) {
    throw new Error("ethers not initialized. Make sure beforeAll hook has run.");
  }
  return _ethersInstance;
}

/**
 * Get ethers asynchronously by connecting to network.
 * Safe to call anytime.
 */
export async function connectEthers() {
  const connection = await network.connect();
  _ethersInstance = connection.ethers;
  return connection.ethers;
}

export const mochaRootHooks: Mocha.RootHookObject = {
  /**
   * This mine before all tests is to fix an error "No known hardfork for execution on historical block"
   * when forking other fork e.g. hardhat forking hardhat
   * See https://github.com/NomicFoundation/hardhat/issues/5511
   *
   * This is also used to add custom assertions to the Chai assertion library in the test suite when it's run in parallel mode.
   */
  async beforeAll() {
    // Connect to network and initialize ethers for Hardhat 3
    const connection = await network.connect();
    _ethersInstance = connection.ethers;
    const ethers = connection.ethers;

    console.log(`#️⃣  Tests started on block number ${await ethers.provider.getBlockNumber()}`);

    await connection.networkHelpers.mine();

    // To prevent issues due to the test addresses having bytecode when forking e.g. Mainnet.
    for (const signer of await ethers.getSigners()) {
      await ethers.provider.send("hardhat_setCode", [signer.address, "0x"]);
    }
  },

  /**
   * This is used to add custom assertions to the Chai assertion library in the test suite when it's run in parallel mode.
   */
  beforeEach(done: Mocha.Done) {
    done();
  },
};
