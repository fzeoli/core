/**
 * Generate TypeChain types for test harness and mock contracts, and
 * copy test artifacts to main artifacts directory for runtime resolution.
 *
 * In Hardhat 3, test contracts are compiled separately with scope="tests"
 * and TypeChain skips them by design. This script:
 * 1. Generates TypeChain types for test contracts
 * 2. Copies test artifacts to main artifacts directory so ethers.deployContract() can find them
 *
 * Usage: npx tsx scripts/generate-test-types.ts
 */

import * as path from "node:path";
import * as fs from "node:fs";
import { glob } from "glob";
import { runTypeChain } from "typechain";

const ROOT_PATH = process.cwd();
const TEST_ARTIFACTS_PATH = "cache/test-artifacts/test";
const MAIN_ARTIFACTS_PATH = "artifacts";
const OUTPUT_DIR = "typechain-types";

async function main() {
  console.log("Generating TypeChain types for all contracts (main + test)...\n");

  // Find test artifact JSON files
  const testArtifactPaths = await glob(`${TEST_ARTIFACTS_PATH}/**/contracts/**/*.json`, {
    ignore: ["**/build-info/**"],
  });

  // FIRST: Copy test artifacts to main artifacts directory
  // This ensures TypeChain sees all artifacts in a unified location
  await copyTestArtifacts(testArtifactPaths);

  // Now find ALL artifact JSON files (main + copied test artifacts)
  const allArtifactPaths = await glob(`${MAIN_ARTIFACTS_PATH}/**/*.json`, {
    ignore: ["**/build-info/**"],
  });

  if (allArtifactPaths.length === 0) {
    console.log("No artifacts found. Run 'npx hardhat build' first.");
    process.exit(1);
  }

  console.log(`Found ${allArtifactPaths.length} total artifacts\n`);

  // Run TypeChain with all artifacts from the unified directory
  const result = await runTypeChain({
    cwd: ROOT_PATH,
    filesToProcess: allArtifactPaths,
    allFiles: allArtifactPaths,
    outDir: OUTPUT_DIR,
    target: "ethers-v6",
    flags: {
      alwaysGenerateOverloads: false,
      discriminateTypes: false,
      tsNocheck: false,
      environment: "hardhat",
      node16Modules: true,
    },
  });

  console.log(`\nGenerated ${result.filesGenerated} type files`);

  // Fix the generated files to add .js extensions for ESM compatibility
  await fixEsmImports();

  console.log("Done!");
}

async function fixEsmImports() {
  // Find all generated .ts files and fix imports
  const tsFiles = await glob(`${OUTPUT_DIR}/**/*.ts`);

  for (const file of tsFiles) {
    let content = fs.readFileSync(file, "utf-8");
    let modified = false;

    // Fix relative imports without .js extension
    const importRegex = /^(import\s+.*?\s+from\s+['"])(\.[^'"]*?)(?<!\.js)(['"];?)$/gm;
    const newContent = content.replace(importRegex, (match, prefix, importPath, suffix) => {
      // Check if it's a directory import (needs /index.js)
      const resolvedPath = path.resolve(path.dirname(file), importPath);
      if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isDirectory()) {
        modified = true;
        return `${prefix}${importPath}/index.js${suffix}`;
      } else if (fs.existsSync(`${resolvedPath}.ts`)) {
        modified = true;
        return `${prefix}${importPath}.js${suffix}`;
      }
      return match;
    });

    if (modified) {
      fs.writeFileSync(file, newContent);
    }
  }
}

async function copyTestArtifacts(artifactPaths: string[]) {
  console.log("\nCopying test artifacts to main artifacts directory...");

  let copied = 0;
  for (const artifactPath of artifactPaths) {
    // Transform path: cache/test-artifacts/test/0.8.9/contracts/Foo.sol/Foo.json
    // to: artifacts/test/0.8.9/contracts/Foo.sol/Foo.json
    const relativePath = artifactPath.replace(/^cache\/test-artifacts\//, "");
    const destPath = path.join(MAIN_ARTIFACTS_PATH, relativePath);
    const destDir = path.dirname(destPath);

    // Create destination directory if it doesn't exist
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    // Copy the artifact file
    fs.copyFileSync(artifactPath, destPath);
    copied++;
  }

  console.log(`Copied ${copied} artifact files`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
