/**
 * Fix type-only imports for TypeChain types and ethers types.
 *
 * In Hardhat 3 with ESM, type-only exports (export type { ... }) get erased
 * at runtime. This means imports of these types must use 'import type' syntax.
 *
 * This script converts:
 *   import { SomeType } from "typechain-types";
 * to:
 *   import type { SomeType } from "typechain-types";
 *
 * And also fixes ethers type imports like Signer, BigNumberish, etc.
 *
 * Usage: npx tsx scripts/fix-type-imports.ts
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { glob } from "glob";

// Type-only exports from typechain-types (contract interfaces, not factories)
// All exports that end with __factory are runtime values
// All other exports are type-only

// Type-only exports from ethers (interfaces/types, not classes)
const ETHERS_TYPE_ONLY = new Set([
  'Signer',
  'BigNumberish',
  'AddressLike',
  'BytesLike',
  'Overrides',
  'TransactionRequest',
  'TransactionResponse',
  'TransactionReceipt',
  'EventLog',
  'Log',
  'ContractRunner',
  'ContractTransactionResponse',
  'ContractTransactionReceipt',
  'TypedDataDomain',
  'TypedDataField',
]);

async function main() {
  console.log("Fixing type-only imports...\n");

  const testFiles = await glob("test/**/*.ts", {
    ignore: ["**/node_modules/**"],
  });

  const libFiles = await glob("lib/**/*.ts", {
    ignore: ["**/node_modules/**"],
  });

  const allFiles = [...testFiles, ...libFiles];
  let filesFixed = 0;

  for (const file of allFiles) {
    const content = fs.readFileSync(file, "utf-8");
    const newContent = fixImports(content);

    if (content !== newContent) {
      fs.writeFileSync(file, newContent);
      console.log(`Fixed: ${file}`);
      filesFixed++;
    }
  }

  console.log(`\nFixed ${filesFixed} files`);
}

function fixImports(content: string): string {
  let result = content;

  // Fix typechain-types imports
  // Match: import { Type1, Type2 } from "typechain-types";
  // But not: import type { ... } from "typechain-types";
  result = result.replace(
    /^(import\s+)\{\s*([^}]+)\s*\}\s*from\s*(["']typechain-types["']);?$/gm,
    (match, importKeyword, imports, source) => {
      // Check if already a type import
      if (importKeyword.includes('type')) {
        return match;
      }

      const importList = imports.split(',').map((s: string) => s.trim());

      // Separate type-only imports (non-factory) from runtime imports (factory)
      const typeImports: string[] = [];
      const runtimeImports: string[] = [];

      for (const imp of importList) {
        // Skip empty strings
        if (!imp) continue;

        // Factory classes are runtime values
        if (imp.includes('__factory')) {
          runtimeImports.push(imp);
        } else {
          typeImports.push(imp);
        }
      }

      // Build the new import statements
      const statements: string[] = [];

      if (typeImports.length > 0) {
        statements.push(`import type { ${typeImports.join(', ')} } from ${source};`);
      }

      if (runtimeImports.length > 0) {
        statements.push(`import { ${runtimeImports.join(', ')} } from ${source};`);
      }

      return statements.join('\n');
    }
  );

  // Fix ethers imports for type-only exports
  result = result.replace(
    /^(import\s+)\{\s*([^}]+)\s*\}\s*from\s*(["']ethers["']);?$/gm,
    (match, importKeyword, imports, source) => {
      // Check if already a type import
      if (importKeyword.includes('type')) {
        return match;
      }

      const importList = imports.split(',').map((s: string) => s.trim());

      // Separate type-only imports from runtime imports
      const typeImports: string[] = [];
      const runtimeImports: string[] = [];

      for (const imp of importList) {
        if (!imp) continue;

        if (ETHERS_TYPE_ONLY.has(imp)) {
          typeImports.push(imp);
        } else {
          runtimeImports.push(imp);
        }
      }

      // Build the new import statements
      const statements: string[] = [];

      if (typeImports.length > 0) {
        statements.push(`import type { ${typeImports.join(', ')} } from ${source};`);
      }

      if (runtimeImports.length > 0) {
        statements.push(`import { ${runtimeImports.join(', ')} } from ${source};`);
      }

      return statements.join('\n');
    }
  );

  return result;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
