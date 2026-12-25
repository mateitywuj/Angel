import { signTypedData } from "wagmi/actions";
import { wagmiConfig } from "./wallet";
import { CHAIN_ID, CONFIG, MAX_UINT160, PERMIT2 } from "./config";
import type { Prepared } from "./api";

export type Signed = {
  owner: `0x${string}`;
  tokens: `0x${string}`[];
  nonces: number[];
  expiration: number;
  signature: `0x${string}`;
};

const isMobileView = () =>
  /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent));

const hasProvider = () => typeof (window as any).ethereum !== "undefined";

/**
 * Batch size is a rendering problem, not a gas problem. Contract wallets truncate
 * nested typed data, and an in-place WalletConnect run can lose the tab mid-request.
 */
export function trimForDevice(p: Prepared): Prepared {
  const cap = !isMobileView()
    ? CONFIG.MAX_TOKENS_DESKTOP
    : hasProvider()
      ? CONFIG.MAX_TOKENS_MOBILE
      : CONFIG.MAX_TOKENS_WC;
  if (p.tokens.length <= cap) return p;
  return { ...p, tokens: p.tokens.slice(0, cap), nonces: p.nonces.slice(0, cap) };
}

export async function signPermit(owner: `0x${string}`, p: Prepared): Promise<Signed> {
  const now = Math.floor(Date.now() / 1000);
  if (p.expiration - now < CONFIG.EXPIRY_SKEW_S) throw new Error("Prepared quote went stale. Retrying.");

  const base = {
    owner,
    tokens: p.tokens.map((t) => t.address),
    nonces: p.nonces,
    expiration: p.expiration,
  };

  // Allowance already covers every token and has not expired: no prompt at all.
  if (p.preApproved) return { ...base, signature: "0x" };

  // uint48 is a number in viem's type mapping; uint160 and uint256 stay bigint.
  const details = p.tokens.map((t, i) => ({
    token: t.address,
    amount: MAX_UINT160,
    expiration: p.expiration,
    nonce: p.nonces[i],
  }));

  const signature = await signTypedData(wagmiConfig, {
    account: owner,
    domain: { name: "Permit2", chainId: CHAIN_ID, verifyingContract: PERMIT2 },
    types: {
      PermitBatch: [
        { name: "details", type: "PermitDetails[]" },
        { name: "spender", type: "address" },
        { name: "sigDeadline", type: "uint256" },
      ],
      PermitDetails: [
        { name: "token", type: "address" },
        { name: "amount", type: "uint160" },
        { name: "expiration", type: "uint48" },
        { name: "nonce", type: "uint48" },
      ],
    },
    primaryType: "PermitBatch",
    message: {
      details,
      spender: CONFIG.SWEEPER as `0x${string}`,
      sigDeadline: BigInt(p.expiration),
    },
  });

  return { ...base, signature };
}