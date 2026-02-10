// SPDX-License-Identifier: MIT
pragma solidity 0.8.9;

/**
 * @title Mock Aragon contracts for testing on ARM64
 * @dev These mocks provide minimal implementations of the Aragon DAO framework
 *      to allow tests to run without compiling Solidity 0.4.24 contracts.
 */

// ============ IACL Interface ============
interface IACL {
    function initialize(address permissionsCreator) external;
    function hasPermission(address who, address where, bytes32 what, bytes memory how) external view returns (bool);
}

// ============ IKernel Interface ============
interface IKernel {
    event SetApp(bytes32 indexed namespace, bytes32 indexed appId, address app);
    event NewAppProxy(address proxy, bool isUpgradeable, bytes32 appId);

    function acl() external view returns (address);
    function hasPermission(address who, address where, bytes32 what, bytes memory how) external view returns (bool);
    function setApp(bytes32 namespace, bytes32 appId, address app) external;
    function getApp(bytes32 namespace, bytes32 appId) external view returns (address);
}

// ============ ACL Mock ============
contract ACL is IACL {
    bytes32 public constant CREATE_PERMISSIONS_ROLE = keccak256("CREATE_PERMISSIONS_ROLE");

    mapping(bytes32 => bool) private permissions;
    mapping(bytes32 => address) private permissionManagers;
    bool private initialized;

    event SetPermission(address indexed entity, address indexed app, bytes32 indexed role, bool allowed);
    event SetPermissionParams(address indexed entity, address indexed app, bytes32 indexed role, bytes32 paramsHash);
    event ChangePermissionManager(address indexed app, bytes32 indexed role, address indexed manager);

    function initialize(address permissionsCreator) external override {
        require(!initialized, "ACL_ALREADY_INITIALIZED");
        initialized = true;
        _createPermission(permissionsCreator, address(this), CREATE_PERMISSIONS_ROLE, permissionsCreator);
    }

    function hasPermission(address who, address where, bytes32 what, bytes memory /* how */) external view override returns (bool) {
        return permissions[_permissionKey(who, where, what)];
    }

    function createPermission(address entity, address app, bytes32 role, address manager) external {
        _createPermission(entity, app, role, manager);
    }

    function grantPermission(address entity, address app, bytes32 role) external {
        permissions[_permissionKey(entity, app, role)] = true;
        emit SetPermission(entity, app, role, true);
    }

    function revokePermission(address entity, address app, bytes32 role) external {
        permissions[_permissionKey(entity, app, role)] = false;
        emit SetPermission(entity, app, role, false);
    }

    function setPermissionManager(address manager, address app, bytes32 role) external {
        permissionManagers[_permissionManagerKey(app, role)] = manager;
        emit ChangePermissionManager(app, role, manager);
    }

    function removePermissionManager(address app, bytes32 role) external {
        delete permissionManagers[_permissionManagerKey(app, role)];
        emit ChangePermissionManager(app, role, address(0));
    }

    function getPermissionManager(address app, bytes32 role) external view returns (address) {
        return permissionManagers[_permissionManagerKey(app, role)];
    }

    function _createPermission(address entity, address app, bytes32 role, address manager) internal {
        permissions[_permissionKey(entity, app, role)] = true;
        permissionManagers[_permissionManagerKey(app, role)] = manager;
        emit SetPermission(entity, app, role, true);
        emit ChangePermissionManager(app, role, manager);
    }

    function _permissionKey(address entity, address app, bytes32 role) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked(entity, app, role));
    }

    function _permissionManagerKey(address app, bytes32 role) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked(app, role));
    }
}

// ============ Kernel Mock ============
contract Kernel is IKernel {
    bytes32 public constant APP_MANAGER_ROLE = 0xb6d92708f3d4817afc106147d969e229ced5c46e65e0a5002a0d391287762bd0;
    bytes32 public constant KERNEL_APP_BASES_NAMESPACE = 0xf1f3eb40f5bc1ad1344716ced8b8a0431d840b5783aea1fd01786bc26f35ac0f;
    bytes32 public constant KERNEL_APP_ADDR_NAMESPACE = 0xd6f028ca0e8edb4a8c9757ca4fdccab25fa1e0317da1188108f7d2dee14902fb;
    bytes32 public constant KERNEL_DEFAULT_ACL_APP_ID = 0xe3262375f45a6e2026b7e7b18c2b807434f2508fe1a2a3dfb493c7df8f4aad6a;

    ACL private _acl;
    mapping(bytes32 => mapping(bytes32 => address)) private apps;
    bool private initialized;
    bool private petrified;

    constructor(bool shouldPetrify) {
        if (shouldPetrify) {
            petrified = true;
        }
    }

    function initialize(IACL baseAcl, address permissionsCreator) external {
        require(!initialized && !petrified, "KERNEL_ALREADY_INITIALIZED");
        initialized = true;

        // Create ACL instance
        _acl = new ACL();
        _acl.initialize(permissionsCreator);

        apps[KERNEL_APP_BASES_NAMESPACE][KERNEL_DEFAULT_ACL_APP_ID] = address(baseAcl);
        apps[KERNEL_APP_ADDR_NAMESPACE][KERNEL_DEFAULT_ACL_APP_ID] = address(_acl);
    }

    function acl() external view override returns (address) {
        return address(_acl);
    }

    function hasPermission(address who, address where, bytes32 what, bytes memory how) external view override returns (bool) {
        return _acl.hasPermission(who, where, what, how);
    }

    function setApp(bytes32 namespace, bytes32 appId, address app) external override {
        apps[namespace][appId] = app;
        emit SetApp(namespace, appId, app);
    }

    function getApp(bytes32 namespace, bytes32 appId) external view override returns (address) {
        return apps[namespace][appId];
    }

    function newAppInstance(bytes32 appId, address appBase, bytes memory /* initializePayload */, bool /* setDefault */) external returns (address) {
        // Create a simple proxy (in reality this would be AppProxyUpgradeable)
        AppProxy proxy = new AppProxy(address(this), appId, appBase);
        apps[KERNEL_APP_BASES_NAMESPACE][appId] = appBase;
        apps[KERNEL_APP_ADDR_NAMESPACE][appId] = address(proxy);
        emit NewAppProxy(address(proxy), true, appId);
        return address(proxy);
    }

    // Overloaded version without initializePayload
    function newAppInstance(bytes32 appId, address appBase) external returns (address) {
        return this.newAppInstance(appId, appBase, "", false);
    }
}

// ============ AppProxy Mock ============
contract AppProxy {
    address public kernel;
    bytes32 public appId;
    address public implementation;

    constructor(address _kernel, bytes32 _appId, address _implementation) {
        kernel = _kernel;
        appId = _appId;
        implementation = _implementation;
    }

    fallback() external payable {
        address impl = implementation;
        assembly {
            calldatacopy(0, 0, calldatasize())
            let result := delegatecall(gas(), impl, 0, calldatasize(), 0, 0)
            returndatacopy(0, 0, returndatasize())
            switch result
            case 0 { revert(0, returndatasize()) }
            default { return(0, returndatasize()) }
        }
    }

    receive() external payable {}
}

// ============ EVMScriptRegistryFactory Mock ============
contract EVMScriptRegistryFactory {
    // Empty mock - not needed for basic DAO functionality
}

// ============ DAOFactory Mock ============
contract DAOFactory {
    Kernel public baseKernel;
    ACL public baseACL;
    EVMScriptRegistryFactory public regFactory;

    event DeployDAO(address dao);

    constructor(IKernel _baseKernel, IACL _baseACL, EVMScriptRegistryFactory _regFactory) {
        baseKernel = Kernel(address(_baseKernel));
        baseACL = ACL(address(_baseACL));
        regFactory = _regFactory;
    }

    function newDAO(address root) external returns (address) {
        Kernel dao = new Kernel(false);
        dao.initialize(baseACL, root);
        emit DeployDAO(address(dao));
        return address(dao);
    }
}
