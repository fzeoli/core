import path from "node:path";
import * as process from "node:process";

import { globSync } from "glob";

// In Hardhat 3, subtask overriding is handled differently through hooks
// This file now exports configuration that can be used by the build process

/**
 * Get additional source paths for compilation.
 * This includes Solidity files in the test directory.
 */
export function getAdditionalSourcePaths(rootPath: string): string[] {
  const otherDirectoryGlob = path.join(rootPath, "test", "**", "*.sol");
  // Exclude test, helper and script files (those ending with .t.sol, .h.sol, or .s.sol)
  // as they are not part of the contracts that need to be compiled for Hardhat.
  return globSync(otherDirectoryGlob).filter((x) => !/\.([ths]\.sol)$/.test(x));
}

/**
 * Filter test files based on coverage mode.
 */
export function filterTestFiles(paths: string[]): string[] {
  if (process.env.COVERAGE === "unit") {
    return paths.filter((x: string) => !x.includes("test/integration/"));
  }
  if (process.env.COVERAGE === "integration") {
    return paths.filter((x: string) => !x.includes(".test.ts"));
  }
  return paths;
}
