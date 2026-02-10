import type { AddressLike } from "ethers";
import { resolveAddress } from "ethers";

import { getNetworkHelpers } from "./hardhat-connection.js";

import { streccak } from "lib";

// Note: For functions that use networkHelpers, call `const networkHelpers = await getNetworkHelpers();` at the start

/**
 * @dev Get the storage at a given position for a given contract
 * @param contract - The contract to get the storage at
 * @param positionTag - The tag of the position to get the storage at
 * @returns The storage at the given position
 */
export async function getStorageAtPosition(contract: AddressLike, positionTag: string): Promise<string> {
  const networkHelpers = await getNetworkHelpers();
  return networkHelpers.getStorageAt(await resolveAddress(contract), streccak(positionTag));
}
