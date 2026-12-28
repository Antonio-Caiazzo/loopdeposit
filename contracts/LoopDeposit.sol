// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Campus demonstration. A merchant, not a QR, attests physical receipt.
contract LoopDeposit is ReentrancyGuard {
    enum State {
        Available,
        Reserved,
        InUse
    }
    struct Container {
        address custodian;
        State state;
        uint64 deadline;
        address consumer;
        uint256 deposit;
        uint256 cycle;
        uint256 authorization;
    }

    address public immutable admin;
    uint64 public constant TTL = 15 minutes;
    mapping(address => bool) public merchants;
    mapping(address => uint256) private authorization;
    mapping(bytes32 => Container) public containers;
    mapping(address => uint256) public credits;
    uint256 public activeDeposits;
    uint256 public refundable;
    uint256 public completed;
    uint256 public registered;
    uint256 private sequence;

    error Forbidden();
    error Invalid();
    error WrongState();
    error WrongCycle();
    error WrongDeposit();
    error Expired();
    error NoCredit();
    error TransferFailed();

    event Merchant(address indexed account, bool enabled);
    event Registered(
        bytes32 indexed id,
        address indexed merchant,
        uint256 deposit
    );
    event Prepared(
        bytes32 indexed id,
        address indexed merchant,
        address indexed consumer,
        uint256 cycle,
        uint64 deadline
    );
    event Cancelled(bytes32 indexed id, address indexed actor, uint256 cycle);
    event Borrowed(
        bytes32 indexed id,
        address indexed merchant,
        address indexed consumer,
        uint256 cycle,
        uint256 amount
    );
    event Returned(
        bytes32 indexed id,
        address indexed merchant,
        address indexed consumer,
        uint256 cycle,
        address previous,
        uint256 amount
    );
    event Withdrawn(address indexed consumer, uint256 amount);

    constructor() {
        if (block.chainid != 31337) revert Invalid();
        admin = msg.sender;
    }
    modifier onlyAdmin() {
        if (msg.sender != admin) revert Forbidden();
        _;
    }
    modifier operator() {
        if (!merchants[msg.sender]) revert Forbidden();
        _;
    }

    function registerMerchant(address account) external onlyAdmin {
        if (
            account == address(0) ||
            account == address(this) ||
            merchants[account]
        ) revert Invalid();
        merchants[account] = true;
        emit Merchant(account, true);
    }
    function revokeMerchant(address account) external onlyAdmin {
        if (!merchants[account]) revert Invalid();
        merchants[account] = false;
        ++authorization[account];
        emit Merchant(account, false);
    }
    function registerContainer(bytes32 id, uint256 deposit) external operator {
        Container storage c = containers[id];
        if (id == 0 || deposit == 0 || c.custodian != address(0))
            revert Invalid();
        c.custodian = msg.sender;
        c.deposit = deposit;
        ++registered;
        emit Registered(id, msg.sender, deposit);
    }
    /// @dev A cancelled reservation consumes its identifier too.
    function prepareCheckout(bytes32 id, address consumer) external operator {
        Container storage c = containers[id];
        if (c.custodian != msg.sender) revert Forbidden();
        if (c.state != State.Available) revert WrongState();
        if (consumer == address(0) || consumer == address(this))
            revert Invalid();
        c.consumer = consumer;
        c.state = State.Reserved;
        c.cycle = ++sequence;
        c.authorization = authorization[msg.sender];
        c.deadline = uint64(block.timestamp) + TTL;
        emit Prepared(id, msg.sender, consumer, c.cycle, c.deadline);
    }
    function cancelCheckout(bytes32 id) external {
        Container storage c = containers[id];
        if (c.state != State.Reserved) revert WrongState();
        bool stale =
            block.timestamp >= c.deadline ||
                c.authorization != authorization[c.custodian];
        if (!stale && msg.sender != c.custodian) revert Forbidden();
        _clear(c);
        emit Cancelled(id, msg.sender, c.cycle);
    }
    function checkout(bytes32 id, uint256 expectedCycle) external payable {
        Container storage c = containers[id];
        if (c.state != State.Reserved) revert WrongState();
        if (c.cycle != expectedCycle) revert WrongCycle();
        if (
            msg.sender != c.consumer ||
            !merchants[c.custodian] ||
            c.authorization != authorization[c.custodian]
        ) revert Forbidden();
        if (block.timestamp >= c.deadline) revert Expired();
        if (msg.value != c.deposit) revert WrongDeposit();
        c.state = State.InUse;
        c.deadline = 0;
        activeDeposits += msg.value;
        emit Borrowed(id, c.custodian, msg.sender, c.cycle, msg.value);
    }
    function returnContainer(
        bytes32 id,
        uint256 expectedCycle
    ) external operator nonReentrant {
        Container storage c = containers[id];
        if (c.state != State.InUse) revert WrongState();
        if (c.cycle != expectedCycle) revert WrongCycle();
        address borrower = c.consumer;
        address previous = c.custodian;
        c.custodian = msg.sender;
        _clear(c);
        activeDeposits -= c.deposit;
        ++completed;
        emit Returned(id, msg.sender, borrower, c.cycle, previous, c.deposit);
        _settle(borrower, c.deposit);
    }
    function _clear(Container storage c) private {
        c.consumer = address(0);
        c.state = State.Available;
        c.deadline = 0;
    }
    function _settle(address borrower, uint256 amount) internal virtual {
        credits[borrower] += amount;
        refundable += amount;
    }
    function withdrawRefund() external nonReentrant {
        uint256 amount = credits[msg.sender];
        if (amount == 0) revert NoCredit();
        credits[msg.sender] = 0;
        refundable -= amount;
        emit Withdrawn(msg.sender, amount);
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
    function releasable(bytes32 id) external view returns (bool) {
        Container storage c = containers[id];
        return
            c.state == State.Reserved &&
            (block.timestamp >= c.deadline ||
                authorization[c.custodian] != c.authorization);
    }
}
