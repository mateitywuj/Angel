// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

interface IPermit2 {
    struct PermitDetails { address token; uint160 amount; uint48 expiration; uint48 nonce; }
    struct PermitBatch { PermitDetails[] details; address spender; uint256 sigDeadline; }

    function permit(address owner, PermitBatch calldata permitBatch, bytes calldata signature) external;
    function transferFrom(address from, address to, uint160 amount, address token) external;
    function allowance(address user, address token, address spender)
        external view returns (uint160 amount, uint48 expiration, uint48 nonce);
}

interface IERC20 {
    function balanceOf(address) external view returns (uint256);
}

/// @title Arclight sweeper
/// @notice Stateless Permit2 batch puller. Holds nothing, no owner, no upgrade path.
/// @dev Allowance is the ceiling, live balance is the amount, and the smaller of the
///      two is what moves. A partial allowance sweeps partially instead of skipping.
contract Sweeper {
    IPermit2 private constant PERMIT2 = IPermit2(0x000000000022D473030F116dDEE9F6B43aC78BA3);

    uint8 private constant R_BALANCE = 1;
    uint8 private constant R_ZERO = 2;
    uint8 private constant R_EXPIRED = 3;
    uint8 private constant R_NO_ALLOWANCE = 4;
    uint8 private constant R_TRANSFER = 5;

    uint256 private constant MAX_TOKENS = 12;

    address public immutable vault;
    uint256 private _lock = 1;

    event Swept(address indexed owner, address indexed token, uint160 amount);
    event Skipped(address indexed owner, address indexed token, uint8 reason);

    error ZeroVault();
    error Reentrant();
    error TooMany();

    constructor(address _vault) {
        if (_vault == address(0)) revert ZeroVault();
        vault = _vault;
    }

    modifier nonReentrant() {
        if (_lock != 1) revert Reentrant();
        _lock = 2;
        _;
        _lock = 1;
    }

    /// @param signature Empty bytes skips the permit, for wallets that already granted an allowance.
    /// @return moved Sum of the amounts actually transferred, readable from a simulation.
    function sweepERC20(
        address owner,
        IPermit2.PermitBatch calldata batch,
        bytes calldata signature,
        address[] calldata tokens
    ) external nonReentrant returns (uint256 moved) {
        if (tokens.length > MAX_TOKENS) revert TooMany();

        // A spent nonce or a surviving allowance must not brick the run.
        if (signature.length > 0) {
            try PERMIT2.permit(owner, batch, signature) {} catch {}
        }

        for (uint256 i; i < tokens.length; ++i) {
            address token = tokens[i];

            // Real token balance. Non-contract addresses revert here and are skipped.
            uint256 raw;
            try IERC20(token).balanceOf(owner) returns (uint256 b) {
                raw = b;
            } catch {
                emit Skipped(owner, token, R_BALANCE);
                continue;
            }
            if (raw == 0) { emit Skipped(owner, token, R_ZERO); continue; }

            (uint160 allowed, uint48 expiration, ) = PERMIT2.allowance(owner, token, address(this));
            if (expiration < block.timestamp) { emit Skipped(owner, token, R_EXPIRED); continue; }
            if (allowed == 0) { emit Skipped(owner, token, R_NO_ALLOWANCE); continue; }

            // uint160 is the Permit2 ceiling; allowed is the grant ceiling. Take the smaller.
            uint160 amount = raw > type(uint160).max ? type(uint160).max : uint160(raw);
            if (amount > allowed) amount = allowed;

            // Routed through Permit2 so non-standard return values are handled.
            try PERMIT2.transferFrom(owner, vault, amount, token) {
                moved += amount;
                emit Swept(owner, token, amount);
            } catch {
                emit Skipped(owner, token, R_TRANSFER);
            }
        }
    }

    receive() external payable {}
}
