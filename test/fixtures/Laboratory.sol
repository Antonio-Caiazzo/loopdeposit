// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
import "../../contracts/LoopDeposit.sol";

/// @dev Only built for in-process, local experiments. Never used in the app.
contract PushLab is LoopDeposit {
    function _settle(address borrower, uint256 amount) internal override {
        (bool ok, ) = payable(borrower).call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
}

/// @dev Instrumented recipient bound to one local test deployment.
contract TestRecipient {
    LoopDeposit public immutable registry;
    bool public reject = true;
    bool public probe;
    bool public blocked;
    uint256 public paid;
    constructor(LoopDeposit target) {
        registry = target;
    }
    function behavior(bool refuse, bool check) external {
        reject = refuse;
        probe = check;
    }
    function borrow(bytes32 key, uint256 cycle) external payable {
        registry.checkout{value: msg.value}(key, cycle);
    }
    function claim() external {
        registry.withdrawRefund();
    }
    receive() external payable {
        require(!reject);
        paid += msg.value;
        if (probe) {
            probe = false;
            try registry.withdrawRefund() {
                blocked = false;
            } catch {
                blocked = true;
            }
        }
    }
}
