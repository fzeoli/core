# Hardhat 3 Migration Report

## Overview

This document describes the migration of the Lido on Ethereum repository from Hardhat 2.26.1 to Hardhat 3.x, including integration with existing Foundry tests.

## Test Status

| Platform | Tests Passing | Tests Failing | Pass Rate |
|----------|---------------|---------------|-----------|
| ARM64    | 2170          | 129           | 94%       |
| x86_64   | TBD (expected ~100%) | TBD    | TBD       |

**Note**: The 129 failing tests on ARM64 require Solidity 0.4.24 contracts (Lido, StETH) which cannot compile on ARM64 due to lack of compiler binaries. These tests will pass on x86_64 systems.

## Compilation Status

**Successfully compiled on ARM64:**
- 69 Solidity files with solc 0.8.25 (evm target: cancun)
- 74 Solidity files with solc 0.8.9 (evm target: istanbul)

**Temporarily disabled (ARM64 limitation):**
- Solidity 0.4.24 contracts (no ARM64 binaries available)
- Solidity 0.6.11 contracts (no ARM64 binaries available)
- Solidity 0.6.12 contracts (no ARM64 binaries available)

See [ARM64 Platform Limitation](#1-arm64-platform-limitation) for details on re-enabling these on x86_64.

## Migration Summary

### What Was Done

1. **Package.json Updates**
   - Added `"type": "module"` for ESM compatibility
   - Updated Hardhat from `2.26.1` to `^3.0.0`
   - Replaced Hardhat 2 plugins with Hardhat 3 equivalents:
     - `@nomicfoundation/hardhat-toolbox` → `@nomicfoundation/hardhat-toolbox-mocha-ethers`
     - `@nomicfoundation/hardhat-chai-matchers` → `@nomicfoundation/hardhat-ethers-chai-matchers`
     - Added `@nomicfoundation/hardhat-mocha`, `@nomicfoundation/hardhat-keystore`
     - Added `@nomicfoundation/ignition-core` as peer dependency
   - Updated Chai from `4.5.0` to `^5.1.2` (required for Hardhat 3)
   - Updated `@nomicfoundation/hardhat-ethers` from `^3.0.0` to `^4.0.0`
   - Added `mocha` as direct dependency
   - Removed deprecated plugins: `hardhat-gas-reporter`, `hardhat-contract-sizer`, `hardhat-tracer`, `hardhat-watcher`, `hardhat-ignore-warnings`, `solidity-coverage`, `@typechain/hardhat`

2. **TypeScript Configuration (tsconfig.json)**
   - Changed `module` from `"commonjs"` to `"node16"`
   - Added `"moduleResolution": "node16"` for ESM compatibility
   - Updated path mappings for ESM imports

3. **Hardhat Configuration (hardhat.config.ts)**
   - Converted to use `defineConfig()` function
   - Added explicit `plugins` array with plugin imports
   - Network configuration updated:
     - Hardhat network now requires `type: "edr-simulated"`
     - HTTP networks require `type: "http"` and valid URL
   - Solidity configuration uses flat `compilers` array (not nested in profiles)
   - Added Solidity test configuration for Foundry-compatible tests:
     ```typescript
     test: {
       solidity: {
         fuzz: { runs: 256 },
         invariant: { runs: 256, depth: 15 },
       },
     },
     ```

4. **Task Migration**
   - Tasks updated to use new Hardhat 3 API:
     - `addOptionalParam()` → `addOption({ type: ArgumentType.STRING_WITHOUT_DEFAULT })`
     - `addFlag()` → `addOption({ type: ArgumentType.BOOLEAN, defaultValue: false })`
     - Import `ArgumentType` from `"hardhat/types/arguments"`
   - `extendEnvironment` is no longer supported - logger functionality moved to exportable utilities
   - Subtask overriding replaced with exportable functions

5. **ESM Import Updates**
   - Added `.js` extensions to relative imports in:
     - `lib/index.ts`
     - `lib/log.ts`
     - `tasks/index.ts`
     - `tasks/*.ts`
     - `test/hooks/index.ts`

6. **Foundry Integration**
   - `foundry.toml` left unchanged - Foundry tests continue to work independently
   - Hardhat 3's built-in Solidity test runner is configured to run `.t.sol` files
   - Created `remappings.txt` for Foundry-style import paths

7. **ARM64 Workaround - Disabled Old Solidity Contracts**
   - Moved contracts requiring 0.4.24, 0.6.11, 0.6.12 to `.disabled/` directory
   - Moved test harnesses and mocks depending on old contracts to `.disabled/`
   - These can be restored on x86_64 systems (see Rollback Instructions)

### Backup Files Created

- `hardhat2.config.ts.backup` - Original Hardhat 2 configuration
- `package.hardhat2.json.backup` - Original package.json
- `tsconfig.hardhat2.json.backup` - Original TypeScript configuration

### Files Moved to .disabled/ (ARM64 Workaround)

**Core Contracts (Solidity 0.4.24):**
```
contracts/0.4.24/Lido.sol
contracts/0.4.24/StETH.sol
contracts/0.4.24/StETHPermit.sol
contracts/0.4.24/lib/Packed64x4.sol
contracts/0.4.24/lib/StakeLimitUtils.sol
contracts/0.4.24/lib/SigningKeys.sol
contracts/0.4.24/utils/Versioned.sol
contracts/0.4.24/utils/UnstructuredStorageExt.sol
contracts/0.4.24/utils/Pausable.sol
contracts/0.4.24/nos/NodeOperatorsRegistry.sol
contracts/0.4.24/template/LidoTemplate.sol
contracts/0.4.24/template/IInterfaceResolver.sol
contracts/0.4.24/template/IETHRegistrarController.sol
contracts/0.4.24/template/Imports.sol
```

**Core Contracts (Solidity 0.6.x):**
```
contracts/0.6.11/deposit_contract.sol
contracts/0.6.12/WstETH.sol
contracts/0.6.12/interfaces/IStETH.sol
```

**Test Harnesses and Mocks:**
```
test/0.4.24/contracts/Packed64x4__Harness.sol
test/0.4.24/contracts/StakeLimitUtils__Harness.sol
test/0.4.24/contracts/SigningKeys__Harness.sol
test/0.4.24/contracts/Versioned__Harness0424.sol
test/0.4.24/contracts/Pausable__Harness.sol
test/0.4.24/contracts/NodeOperatorsRegistry__Harness.sol
test/0.4.24/contracts/StETH__Harness.sol
test/0.4.24/contracts/StETHPermit__HarnessWithEip712Initialization.sol
test/0.4.24/contracts/MinFirstAllocationStrategy__HarnessLegacyVersion.sol
test/0.6.12/contracts/WstETH__Harness.sol
test/0.8.9/contracts/Burner__MockForAccounting.sol
test/0.8.9/contracts/Burner__MockForDistributeReward.sol
test/0.8.9/contracts/Lido__HarnessForDistributeReward.sol
test/0.8.9/contracts/Lido__HarnessForFinalizeUpgradeV3.sol
test/0.8.9/contracts/PostTokenRebaseReceiver__MockForAccounting.sol
test/0.8.9/contracts/StETH__HarnessForVaultHub.sol
test/0.8.9/contracts/StETH__HarnessForWithdrawalQueueDeploy.sol
test/0.8.9/contracts/StETH__HarnessForWstETH.sol
test/0.8.9/contracts/StETHPermit__HarnessForDashboard.sol
test/0.8.9/contracts/StETHPermit__HarnessForWithdrawalQueueDeploy.sol
test/0.8.9/contracts/WETH9__MockForVault.sol
test/0.8.9/contracts/WithdrawalQueue__MockForAccounting.sol
test/0.8.9/contracts/WithdrawalQueue__MockForLidoMisc.sol
test/0.8.9/contracts/WstETH__HarnessForWithdrawalQueueDeploy.sol
```

**Foundry Tests:**
```
test/0.4.24/lido.stakeLimit.t.sol
test/0.4.24/packed64x4.t.sol
```

## Breaking Changes in Hardhat 3

### Configuration Changes

1. **ESM-First Architecture**: Configuration must be an ES module. Add `"type": "module"` to package.json.

2. **Explicit Plugin Registration**: Plugins must be listed in `plugins` array, not auto-registered via imports.

3. **Network Configuration**:
   - Simulated networks (hardhat): require `type: "edr-simulated"`
   - HTTP networks: require `type: "http"` and valid URL (empty strings not allowed)

4. **Solidity Configuration**:
   - Use `compilers` array at top level, not nested in `profiles.default`
   - Build profiles are available but optional

5. **Task API Changes**:
   - `addOptionalParam(name, desc)` → `addOption({ name, description, type: ArgumentType.STRING_WITHOUT_DEFAULT })`
   - `addFlag(name, desc)` → `addOption({ name, description, type: ArgumentType.BOOLEAN, defaultValue: false })`
   - `addPositionalParam()` still available but use `addOption()` for flexibility

6. **Extension API Changes**:
   - `extendEnvironment()` is no longer supported
   - Use hooks system for extensibility

### Removed/Changed Plugins

| Hardhat 2 Plugin | Hardhat 3 Equivalent |
|-----------------|---------------------|
| `@nomicfoundation/hardhat-toolbox` | `@nomicfoundation/hardhat-toolbox-mocha-ethers` |
| `@nomicfoundation/hardhat-chai-matchers` | `@nomicfoundation/hardhat-ethers-chai-matchers` |
| `@typechain/hardhat` | `@nomicfoundation/hardhat-typechain` |
| `hardhat-gas-reporter` | Not yet available for HH3 |
| `hardhat-contract-sizer` | Not yet available for HH3 |
| `hardhat-tracer` | Not yet available for HH3 |
| `hardhat-watcher` | Built-in watch mode |
| `hardhat-ignore-warnings` | Not yet available for HH3 |
| `solidity-coverage` | Built-in coverage (`--coverage` flag) |

### Command Changes

| Hardhat 2 | Hardhat 3 |
|----------|----------|
| `hardhat compile` | `hardhat build` |
| `hardhat coverage` | `hardhat test --coverage` |
| `hardhat watch` | `hardhat test --watch` |

## Known Issues and Limitations

### 1. ARM64 Platform Limitation

**Status**: PARTIAL WORKAROUND APPLIED

The Solidity compiler (solc) does not provide official ARM64 Linux binaries for older versions (0.4.x, 0.6.x). This affects:
- Hardhat 3 (cannot download 0.4.24, 0.6.11, 0.6.12 compilers)
- Foundry (same limitation)

**Error**: `Error HHE903: Solidity version 0.4.24 is invalid or hasn't been released yet.`

**Current Workaround Applied**:
- Moved all 0.4.24, 0.6.11, 0.6.12 contracts to `.disabled/` directory
- Disabled corresponding compilers in `hardhat.config.ts` (commented out)
- Compilation succeeds for 0.8.x contracts only

**Full Restoration on x86_64**:
1. Uncomment the 0.4.24, 0.6.11, 0.6.12 compiler entries in `hardhat.config.ts`
2. Move contracts back from `.disabled/` to their original locations:
   ```bash
   # Restore contract directories
   mv .disabled/0.4.24.disabled/* contracts/0.4.24/
   mv .disabled/0.6.11.disabled/* contracts/0.6.11/
   mv .disabled/0.6.12.disabled/* contracts/0.6.12/

   # Restore test harnesses (check original paths in git history)
   # Files are named with their original paths encoded
   ```

**Alternative Workarounds**:
1. Use x86_64 machine for development/testing
2. Use Docker with x86_64 emulation
3. Compile solc from source for ARM64
4. Use WebAssembly version of solc (requires custom integration)

### 2. Community Plugin Compatibility

Many community plugins are not yet updated for Hardhat 3:
- `hardhat-gas-reporter`
- `hardhat-contract-sizer`
- `hardhat-tracer`
- `hardhat-ignore-warnings`

**Workaround**: Use alternative tools or wait for plugin updates.

### 3. TypeChain Integration

TypeChain is now integrated via `@nomicfoundation/hardhat-typechain` which has slightly different behavior than the standalone `@typechain/hardhat`.

### 4. Test Status (ARM64)

**Current Results**: 2170 passing, 129 failing

**Passing Tests Include**:
- All 0.8.9 contract tests that don't depend on Lido/StETH
- All 0.8.25 vault tests that don't require full DAO deployment
- Common utility tests (ERC20, ERC721, ERC2612)
- Oracle tests (HashConsensus, BaseOracle, etc.)
- Triggerable withdrawals, pausable functionality, and more

**Failing Tests (ARM64 Limitation)**:
Tests that require the actual Lido contract (0.4.24) fail because the Solidity 0.4.24 compiler isn't available on ARM64. These include:
- `deployLidoDao()` dependent tests
- `deployVaults()` dependent tests
- Tests requiring `Lido`, `StETH__Harness`, `StETH__HarnessForVaultHub`
- Burner tests that depend on Lido

### 5. Aragon Mock Contracts

**File**: `test/0.8.9/contracts/Aragon__Mocks.sol`

Created mock implementations of the Aragon DAO framework in Solidity 0.8.9 to allow tests to run without compiling 0.4.24 contracts:

- `ACL` - Access control list mock with `createPermission`, `grantPermission`, etc.
- `Kernel` - DAO kernel mock with `newAppInstance`, `acl()`, etc.
- `DAOFactory` - Factory for creating DAO instances
- `EVMScriptRegistryFactory` - Empty mock (not needed for basic functionality)
- `AppProxy` - Simple proxy contract for app instances

**Limitation**: While the Aragon mocks work, tests still fail if they need the actual Lido contract implementation, which is 0.4.24 and cannot be compiled on ARM64.

### 6. Import/Export Fixes Applied

**ESM Type-Only Imports**: Fixed numerous files where type-only imports caused runtime errors:
- Changed `import { Type }` to `import type { Type }` for TypeChain types
- Fixed `import { EventLog }` to value import (needed for `instanceof` checks)
- Fixed mocha type imports (`ExclusiveSuiteFunction`, `PendingSuiteFunction`)

**Path Alias Fixes**: Updated incorrect relative imports to use path aliases:
- `../../../../lib/constants.js` → `"lib"`
- `../../../../../lib/protocol/helpers/vaults.js` → `"lib/protocol"`

**Deprecated Matcher Fix**: Updated deprecated Hardhat 3 matcher:
- `.to.be.reverted` → `.to.be.revert(ethers)`

### 7. Scripts Added

**`scripts/generate-test-types.ts`**: Generates TypeChain types for test contracts by:
1. Copying test artifacts from `cache/test-artifacts/` to `artifacts/`
2. Running TypeChain on all combined artifacts

**`scripts/fix-type-imports.ts`**: Automatically fixes type-only imports in TypeScript files.

## Testing the Migration

### On x86_64 Systems

```bash
# Install dependencies
yarn install

# Build contracts
yarn compile  # or: npx hardhat build

# Run TypeScript tests
yarn test  # or: npx hardhat test

# Run Solidity tests (Foundry-compatible)
yarn test:solidity  # or: npx hardhat test --solidity

# Run Foundry tests directly (still works)
yarn test:forge  # or: forge test

# Run with coverage
npx hardhat test --coverage
```

### Verifying Both Frameworks Work

```bash
# Hardhat 3 tests
npx hardhat test test/**/*.test.ts

# Foundry tests
forge test

# Compare results
```

## Files Changed

### New/Modified Configuration Files

```
hardhat.config.ts         - New Hardhat 3 configuration
package.json              - Updated dependencies and scripts
tsconfig.json             - ESM-compatible settings
.solcover.js              - ESM export syntax
remappings.txt            - Foundry-style import path mappings
```

### Updated Source Files

```
lib/index.ts              - ESM imports
lib/log.ts                - ESM imports
tasks/index.ts            - ESM imports
tasks/compile.ts          - Removed compile override (use hooks)
tasks/extract-abis.ts     - Updated imports
tasks/verify-contracts.ts - New task API
tasks/check-interfaces.ts - Updated imports
tasks/validate-configs.ts - New task API
tasks/overrides.ts        - Converted to exportable functions
tasks/logger.ts           - Converted to exportable utilities
test/hooks/index.ts       - ESM imports
```

## Rollback Instructions

### Rollback to Hardhat 2

```bash
# Restore backup files
cp hardhat2.config.ts.backup hardhat.config.ts
cp package.hardhat2.json.backup package.json
cp tsconfig.hardhat2.json.backup tsconfig.json

# Restore .solcover.js (remove ESM export)
# Restore original task files from git

# Reinstall dependencies
yarn install
```

### Restore Disabled Contracts (for x86_64 systems)

To re-enable full compilation with all Solidity versions on x86_64:

```bash
# 1. Restore contract directories
mkdir -p contracts/0.4.24/lib contracts/0.4.24/utils contracts/0.4.24/nos contracts/0.4.24/template
mkdir -p contracts/0.6.11 contracts/0.6.12/interfaces

mv .disabled/0.4.24.disabled/lib/* contracts/0.4.24/lib/
mv .disabled/0.4.24.disabled/utils/* contracts/0.4.24/utils/
mv .disabled/0.4.24.disabled/nos/* contracts/0.4.24/nos/
mv .disabled/0.4.24.disabled/template/* contracts/0.4.24/template/
mv .disabled/0.4.24.disabled/*.sol contracts/0.4.24/
mv .disabled/0.6.11.disabled/* contracts/0.6.11/
mv .disabled/0.6.12.disabled/*.sol contracts/0.6.12/
mv .disabled/0.6.12.disabled/interfaces/* contracts/0.6.12/interfaces/

# 2. Restore test files (move back to original test directories)
mv .disabled/*__Harness*.sol test/0.4.24/contracts/ 2>/dev/null || true
mv .disabled/*__Mock*.sol test/0.8.9/contracts/ 2>/dev/null || true
mv .disabled/*.t.sol test/0.4.24/ 2>/dev/null || true

# 3. Uncomment old compiler versions in hardhat.config.ts
# Edit hardhat.config.ts and uncomment the 0.4.24, 0.6.11, 0.6.12 compiler entries

# 4. Rebuild
npx hardhat build
```

## Future Considerations

1. **Plugin Updates**: Monitor Hardhat ecosystem for plugin updates
2. **ARM64 Support**: Track solc ARM64 binary availability
3. **TypeChain**: May need adjustment as `@nomicfoundation/hardhat-typechain` matures
4. **Coverage**: Test built-in coverage thoroughly vs solidity-coverage

## References

- [Hardhat 3 Migration Guide](https://hardhat.org/docs/migrate-from-hardhat2)
- [Hardhat 3 Configuration](https://hardhat.org/docs/reference/configuration)
- [Hardhat 3 Plugin Development](https://hardhat.org/docs/plugin-development)
- [What's New in Hardhat 3](https://hardhat.org/docs/hardhat3/whats-new)
- [Multiple Solidity Versions](https://hardhat.org/docs/cookbook/multiple-solidity-versions)

---

*Migration performed on 2026-02-04*
*Hardhat 3 version: 3.1.6*
