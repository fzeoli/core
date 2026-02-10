// Transaction logging utilities for Hardhat 3
// Note: In Hardhat 3, extendEnvironment is no longer supported
// This file exports logging utilities that can be used directly

import chalk from "chalk";
import { formatUnits, Interface, type TransactionReceipt, type TransactionResponse } from "ethers";

const LOG_LEVEL = process.env.LOG_LEVEL || "info";
const DEFAULT_BLOCK_GAS_LIMIT = 30_000_000;
const FUNCTION_SIGNATURE_LENGTH = 10;

const interfaceCache = new Map<string, Interface>();
const callCache = new Map<string, Call>();

enum TransactionType {
  CONTRACT_DEPLOYMENT = "Contract deployment",
  ETH_TRANSFER = "ETH transfer",
  CONTRACT_CALL = "Contract call",
}

type Call = {
  contract: string;
  function: string;
};

interface ArtifactReader {
  getAllFullyQualifiedNames(): Promise<string[]>;
  readArtifact(name: string): Promise<{ abi: unknown[] }>;
}

function outputTransaction(
  tx: TransactionResponse,
  txType: TransactionType,
  receipt: TransactionReceipt,
  call: Call,
  gasLimit: number,
  gasPrice: string,
): void {
  const gasUsedPercent = (Number(receipt.gasUsed) * 100) / gasLimit;

  const txHash = chalk.yellow(receipt.hash);
  const txFrom = chalk.cyan(tx.from);
  const txTo = chalk.cyan(tx.to || receipt.contractAddress);
  const txGasPrice = chalk.yellow(gasPrice);
  const txGasLimit = chalk.yellow(gasLimit);
  const txGasUsed = chalk.yellow(`${receipt.gasUsed} (${gasUsedPercent.toFixed(2)}%)`);
  const txBlock = chalk.yellow(receipt.blockNumber);
  const txNonce = chalk.yellow(tx.nonce);
  const txStatus = receipt.status ? chalk.green("confirmed") : chalk.red("failed");
  const txContract = chalk.cyan(call.contract || "Contract deployment");
  const txFunction = chalk.cyan(call.function || "");
  const txCall = `${txContract}.${txFunction}`;

  console.log(`Transaction sent: ${txHash}`);
  console.log(`  From: ${txFrom}   To: ${txTo}`);
  console.log(`  Gas price: ${txGasPrice} gwei   Gas limit: ${txGasLimit}   Gas used: ${txGasUsed}`);
  console.log(`  Block: ${txBlock}   Nonce: ${txNonce}`);

  if (txType === TransactionType.CONTRACT_DEPLOYMENT) {
    console.log(`  Contract deployed: ${chalk.cyan(receipt.contractAddress)}`);
  } else if (txType === TransactionType.ETH_TRANSFER) {
    console.log(`  ETH transfer: ${chalk.yellow(tx.value)}`);
  } else {
    console.log(`  ${txCall} ${txStatus}`);
  }
  console.log();
}

// Transaction Processing
async function getCall(tx: TransactionResponse, artifacts: ArtifactReader): Promise<Call> {
  if (!tx.data || tx.data === "0x" || !tx.to) return { contract: "", function: "" };

  const cacheKey = `${tx.to}-${tx.data.slice(0, FUNCTION_SIGNATURE_LENGTH)}`;
  if (callCache.has(cacheKey)) {
    return callCache.get(cacheKey)!;
  }

  try {
    const call = await extractCallDetails(tx, artifacts);
    callCache.set(cacheKey, call);
    return call;
  } catch (error) {
    console.warn("Error getting call details:", error);
    const fallbackCall = { contract: tx.data.slice(0, FUNCTION_SIGNATURE_LENGTH), function: "" };
    callCache.set(cacheKey, fallbackCall);
    return fallbackCall;
  }
}

async function extractCallDetails(tx: TransactionResponse, artifacts: ArtifactReader): Promise<Call> {
  try {
    const artifactNames = await artifacts.getAllFullyQualifiedNames();
    for (const name of artifactNames) {
      const iface = await getOrCreateInterface(name, artifacts);
      const result = iface.parseTransaction({ data: tx.data });
      if (result) {
        return {
          contract: name.split(":").pop() || "",
          function: result.name || "",
        };
      }
    }
  } catch {
    // Ignore errors and return empty call
  }

  return { contract: "", function: "" };
}

async function getOrCreateInterface(artifactName: string, artifacts: ArtifactReader) {
  if (interfaceCache.has(artifactName)) {
    return interfaceCache.get(artifactName)!;
  }

  const artifact = await artifacts.readArtifact(artifactName);
  const iface = new Interface(artifact.abi as string[]);
  interfaceCache.set(artifactName, iface);
  return iface;
}

async function getTxType(tx: TransactionResponse, receipt: TransactionReceipt): Promise<TransactionType> {
  if (receipt.contractAddress) return TransactionType.CONTRACT_DEPLOYMENT;
  if (!tx.data || tx.data === "0x") return TransactionType.ETH_TRANSFER;
  return TransactionType.CONTRACT_CALL;
}

/**
 * Log transaction details. Can be called manually when needed.
 */
export async function logTransaction(
  tx: TransactionResponse,
  artifacts: ArtifactReader,
  gasLimit: number = DEFAULT_BLOCK_GAS_LIMIT,
) {
  if (LOG_LEVEL !== "debug" && LOG_LEVEL !== "all") return;

  const receipt = await tx.wait();
  if (!receipt) throw new Error("Transaction receipt not found");

  try {
    const txType = await getTxType(tx, receipt);
    const call = await getCall(tx, artifacts);
    const gasPrice = formatUnits(receipt.gasPrice || 0n, "gwei");

    outputTransaction(tx, txType, receipt, call, gasLimit, gasPrice);

    return receipt;
  } catch (error) {
    console.error("Error logging transaction:", error);
    return receipt;
  }
}

export { DEFAULT_BLOCK_GAS_LIMIT };
