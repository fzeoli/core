// SPDX-FileCopyrightText: 2024 Lido <info@lido.fi>
// SPDX-License-Identifier: GPL-3.0

pragma solidity 0.8.25;

import {UpgradeableBeacon} from "@openzeppelin/contracts-v5.2/proxy/beacon/UpgradeableBeacon.sol";

/**
 * @notice Re-export of OpenZeppelin's UpgradeableBeacon for testing purposes.
 * This contract exists to ensure TypeChain generates types for UpgradeableBeacon.
 */
contract UpgradeableBeacon__Harness is UpgradeableBeacon {
    constructor(address implementation, address initialOwner) UpgradeableBeacon(implementation, initialOwner) {}
}
