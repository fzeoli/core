/**
 * Hardhat 3 Compatibility Layer
 *
 * In Hardhat 3, `ethers` is not directly exported from "hardhat".
 * Instead, it's accessed via the network connection.
 *
 * This module provides a compatibility layer for tests migrating from Hardhat 2.
 *
 * Usage in test files:
 *   // Replace: import { ethers, connectEthers } from "../hardhat-compat.js";
 *   // With:
 *   import { ethers, network } from "./hardhat-compat.js";
 *   // or from deeper directories:
 *   import { ethers, network } from "test/hardhat-compat.js";
 *
 * Note: ethers must be accessed after network.connect() has been called.
 * The mocha root hooks in test/hooks/index.ts call this automatically in beforeAll.
 */

import { network as hreNetwork } from "hardhat";

// Re-export network
export const network = hreNetwork;

// Storage for the connected ethers and networkHelpers instances
let _ethersInstance: Awaited<ReturnType<typeof hreNetwork.connect>>["ethers"] | null = null;
let _networkHelpersInstance: Awaited<ReturnType<typeof hreNetwork.connect>>["networkHelpers"] | null = null;
let _connectionPromise: Promise<Awaited<ReturnType<typeof hreNetwork.connect>>> | null = null;

/**
 * Connect to the network and get ethers.
 * Caches the connection so multiple calls return the same instance.
 */
export async function connectEthers() {
  if (_ethersInstance) {
    return _ethersInstance;
  }

  if (!_connectionPromise) {
    _connectionPromise = (async () => {
      const connection = await hreNetwork.connect();
      _ethersInstance = connection.ethers;
      _networkHelpersInstance = connection.networkHelpers;
      return connection;
    })();
  }

  const connection = await _connectionPromise;
  return connection.ethers;
}

/**
 * Connect to the network and get network helpers.
 * Caches the connection so multiple calls return the same instance.
 */
export async function connectNetworkHelpers() {
  if (_networkHelpersInstance) {
    return _networkHelpersInstance;
  }

  if (!_connectionPromise) {
    _connectionPromise = (async () => {
      const connection = await hreNetwork.connect();
      _ethersInstance = connection.ethers;
      _networkHelpersInstance = connection.networkHelpers;
      return connection;
    })();
  }

  const connection = await _connectionPromise;
  return connection.networkHelpers;
}

/**
 * Get the network helpers instance synchronously.
 * Throws if not connected yet - use connectNetworkHelpers() first.
 */
export function getNetworkHelpers() {
  if (!_networkHelpersInstance) {
    throw new Error(
      "networkHelpers not initialized. Call connectNetworkHelpers() first, or ensure test hooks have run.",
    );
  }
  return _networkHelpersInstance;
}

/**
 * Get the ethers instance synchronously.
 * Throws if not connected yet - use connectEthers() first.
 */
export function getEthers() {
  if (!_ethersInstance) {
    throw new Error(
      "ethers not initialized. Call connectEthers() first, or ensure test hooks have run.",
    );
  }
  return _ethersInstance;
}

// Type alias for the ethers instance
export type HardhatEthers = NonNullable<typeof _ethersInstance>;

// Create a proxy that connects on first access (for lazy initialization)
// This allows code that uses `ethers.xxx` to work without explicit connection
// as long as the actual usage happens after an await point
export const ethers = new Proxy({} as HardhatEthers, {
  get(_target, prop) {
    if (!_ethersInstance) {
      throw new Error(
        `Cannot access ethers.${String(prop)} before connection. ` +
          `Either call 'await connectEthers()' first, or access ethers inside an async function after the test hooks have run.`,
      );
    }
    return (_ethersInstance as Record<string | symbol, unknown>)[prop];
  },
});

// Re-export commonly used ethers utilities directly from ethers package
// These don't require connection
export {
  ZeroAddress,
  MaxUint256,
  parseUnits,
  formatUnits,
  parseEther,
  formatEther,
  keccak256,
  toBeHex,
  hexlify,
  getBytes,
  zeroPadValue,
  Signature,
  TypedDataEncoder,
  Interface,
  AbiCoder,
  id,
  solidityPacked,
  solidityPackedKeccak256,
  encodeBytes32String,
  decodeBytes32String,
  AbstractSigner,
} from "ethers";

// Re-export types
export type { Signer, TypedDataDomain } from "ethers";

// Re-export HardhatEthersSigner type
export type { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
