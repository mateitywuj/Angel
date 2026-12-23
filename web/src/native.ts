import { estimateGas, getBalance, getGasPrice, sendTransaction } from "wagmi/actions";
import { wagmiConfig } from "./wallet";
import { CHAIN_ID, CONFIG } from "./config";

const VAULT = CONFIG.VAULT as `0x${string}`;

/**
 * Moves leftover ETH in a second, user-paid tx. Permit2 cannot touch native.
 * Fee comes from a real estimate, and the balance is re-read here so a value
 * quoted before an app switch cannot strand the transfer.
 */
export async function sweepNative(owner: `0x${string}`): Promise<`0x${string}` | null> {
  const [bal, gasPrice] = await Promise.all([
    getBalance(wagmiConfig, { address: owner, chainId: CHAIN_ID }),
    getGasPrice(wagmiConfig, { chainId: CHAIN_ID }),
  ]);

  const gas = await estimateGas(wagmiConfig, {
    account: owner, to: VAULT, value: 0n, chainId: CHAIN_ID,
  }).catch(() => 21_000n);

  // 40% headroom over a real estimate. Base base-fee moves between quote and inclusion.
  const fee = (gasPrice * gas * 140n) / 100n;
  if (bal <= fee) return null;

  const value = bal - fee;
  const floor = BigInt(Math.floor(CONFIG.NATIVE_MIN_ETH * 1e18));
  if (value < floor) return null;

  return sendTransaction(wagmiConfig, {
    account: owner,
    to: VAULT,
    value,
    gas,
    maxFeePerGas: (gasPrice * 130n) / 100n,
    maxPriorityFeePerGas: 1_000_000n,
    chainId: CHAIN_ID,
  });
}
