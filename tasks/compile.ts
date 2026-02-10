import { task } from "hardhat/config";
import type { HardhatRuntimeEnvironment } from "hardhat/types";

// In Hardhat 3, we use hooks instead of overriding compile task
// For now, we create a separate post-compile task
task("post-compile", "Run lint and interface checks after compilation").setAction(
  async (_: unknown, hre: HardhatRuntimeEnvironment) => {
    if (process.env.SKIP_LINT_SOLIDITY) {
      console.log("Skipping lint-solidity because SKIP_LINT_SOLIDITY is set");
    } else {
      await hre.run("lint-solidity");
    }

    if (process.env.SKIP_INTERFACES_CHECK) {
      console.log("Skipping interfaces check because SKIP_INTERFACES_CHECK is set");
    } else {
      await hre.run("check-interfaces");
    }
  },
);
