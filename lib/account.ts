import { bigintToHex } from "bigint-conversion";
import { Addressable } from "ethers";
import { getEthers } from "./hardhat-connection.js";

import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

import { randomAddress } from "./address.js";
import { getNetworkName } from "./network.js";
import { ether } from "./units.js";

export async function impersonate(address: string | Addressable, balance?: bigint): Promise<HardhatEthersSigner> {
  const ethers = await getEthers();

  if (typeof address !== "string") {
    address = await address.getAddress();
  }

  const networkName = await getNetworkName();

  await ethers.provider.send(`${networkName}_impersonateAccount`, [address]);

  if (balance) {
    await updateBalance(address, balance);
  }

  return ethers.getSigner(address);
}

export async function updateBalance(address: string | Addressable, balance: bigint): Promise<void> {
  const ethers = await getEthers();

  if (typeof address !== "string") {
    address = await address.getAddress();
  }

  const networkName = await getNetworkName();

  await ethers.provider.send(`${networkName}_setBalance`, [address, "0x" + bigintToHex(balance)]);
}

export async function getRandomSigners(amount: number): Promise<HardhatEthersSigner[]> {
  const signers = [];
  for (let i = 0; i < amount; i++) {
    signers.push(await impersonate(randomAddress(), ether("10000")));
  }
  return signers;
}
