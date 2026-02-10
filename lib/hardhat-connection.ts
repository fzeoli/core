/**
 * Hardhat 3 Network Connection Helper
 *
 * Provides ethers access for lib files in Hardhat 3.
 * The connection is cached and shared across all imports.
 */

import { network } from "hardhat";

// Cached connection
let _connection: Awaited<ReturnType<typeof network.connect>> | null = null;
let _connectionPromise: Promise<Awaited<ReturnType<typeof network.connect>>> | null = null;

/**
 * Connect to the Hardhat network and get the connection with ethers.
 * Caches the connection so multiple calls return the same instance.
 */
export async function getConnection() {
  if (_connection) {
    return _connection;
  }

  if (!_connectionPromise) {
    _connectionPromise = (async () => {
      _connection = await network.connect();
      return _connection;
    })();
  }

  return _connectionPromise;
}

/**
 * Get ethers from the network connection.
 */
export async function getEthers() {
  const connection = await getConnection();
  return connection.ethers;
}

/**
 * Get networkHelpers from the network connection.
 */
export async function getNetworkHelpers() {
  const connection = await getConnection();
  return connection.networkHelpers;
}

// Re-export network for convenience
export { network };
