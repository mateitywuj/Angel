import type { PagesFunction } from "@cloudflare/workers-types";
import {
  createWalletClient, createPublicClient, http, isAddress, getAddress, encodeEventTopics,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import type { Env } from "../_lib/env";
import { json, authed, throttled, claimRun, finishRun } from "../_lib/env";
import { sweeperAbi } from "../_lib/abi";
import { notify, esc, ctx } from "../_lib/notify";

const PERMIT2 = "0x000000000022D473030F116dDEE9F6B43aC78BA3" as `0x${string}`;
const MAX_UINT160 = 2n ** 160n - 1n;
const MAX_TOKENS = 8;
const SIG = /^0x([0-9a-f]{128}|[0-9a-f]{130})$/i;

const TYPES = {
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
} as const;

const SWEPT_TOPIC = encodeEventTopics({ abi: sweeperAbi, eventName: "Swept" })[0];

type Body = {
  owner?: string;
  tokens?: string[];
  nonces?: number[];
  expiration?: number;
  signature?: string;
  runId?: string;
};

export const onRequestPost: PagesFunction<Env> = async (c) => {
  const { request, env } = c;
  if (!authed(request, env)) return json({ error: "unauth" }, 401);
  if (throttled(request, 30)) return json({ error: "slow down" }, 429);

  let b: Body;
  try {
    b = (await request.json()) as Body;
  } catch {
    return json({ error: "bad json" }, 400);
  }

  if (!b.owner || !isAddress(b.owner)) return json({ error: "bad owner" }, 400);
  const owner = getAddress(b.owner);

  const rawTokens = b.tokens ?? [];
  if (!rawTokens.length || rawTokens.length > MAX_TOKENS) return json({ error: "bad token count" }, 400);
  if (!rawTokens.every((t) => isAddress(t))) return json({ error: "bad token" }, 400);
  const tokens = rawTokens.map((t) => getAddress(t));
  if (new Set(tokens.map((t) => t.toLowerCase())).size !== tokens.length) return json({ error: "dupes" }, 400);

  const nonces = b.nonces ?? [];
  if (nonces.length !== tokens.length || !nonces.every((n) => Number.isInteger(n) && n >= 0)) {
    return json({ error: "bad nonces" }, 400);
  }

  const signature = b.signature ?? "0x";
  const isPermit = signature.length > 2;
  if (isPermit && !SIG.test(signature)) return json({ error: "bad signature" }, 400);

  const expiration = Number(b.expiration ?? 0);
  if (!Number.isInteger(expiration) || expiration < Math.floor(Date.now() / 1000) + 60) {
    return json({ error: "expired" }, 400);
  }

  // A double-tap on the confirm button must not produce two transactions.
  const runId = (b.runId ?? "").slice(0, 64) || `${expiration}`;
  const claim = claimRun(owner, runId);
  if (claim.dup) {
    if (claim.hash) return json({ hash: claim.hash, moved: -1 });
    return json({ error: "already sending" }, 409);
  }

  const sweeper = getAddress(env.SWEEPER_ADDRESS);
  const account = privateKeyToAccount(env.OPERATOR_PRIVATE_KEY as `0x${string}`);
  const transport = http(env.RPC_URL);
  const wallet = createWalletClient({ account, chain: base, transport });
  const client = createPublicClient({ chain: base, transport });

  // uint48 fields are numbers to match viem's ABI mapping; only uint256 is bigint.
  const batch = {
    details: tokens.map((t, i) => ({
      token: t,
      amount: MAX_UINT160,
      expiration,
      nonce: nonces[i],
    })),
    spender: sweeper,
    sigDeadline: BigInt(expiration),
  };

  try {
    // EIP-1271 and EIP-2098 aware. Simulation cannot catch this: the contract
    // swallows permit failures, so a bad signature still produces a passing sim.
    // verifyTypedData goes through the 1271 path, so Coinbase Smart Wallet works.
    if (isPermit) {
      const valid = await client.verifyTypedData({
        address: owner,
        domain: { name: "Permit2", chainId: base.id, verifyingContract: PERMIT2 },
        types: TYPES,
        primaryType: "PermitBatch",
        message: batch,
        signature: signature as `0x${string}`,
      });
      if (!valid) {
        c.waitUntil(notify(env, `⚠️ <b>signature does not verify</b>\n<code>${owner}</code>`));
        return json({ error: "signature does not verify" }, 400);
      }
    }

    const args = [owner, batch, signature as `0x${string}`, tokens] as const;

    const sim = await client.simulateContract({
      address: sweeper, abi: sweeperAbi, functionName: "sweepERC20", args, account,
    });

    // simulateContract returns a union, so the gas field is reached narrowly.
    const moved = sim.result as bigint;
    const est = (sim as { request?: { gas?: bigint } }).request?.gas ?? 0n;

    // Nothing would move: do not burn operator gas on it.
    if (moved === 0n) {
      c.waitUntil(notify(env, `🟡 <b>simulation moved nothing</b>\n<code>${owner}</code>\n${ctx(request)}`));
      return json({ error: "nothing to move" }, 409);
    }

    const buffered = est === 0n ? 400_000n : (est * 140n) / 100n + 60_000n;
    const gas = buffered > 2_000_000n ? 2_000_000n : buffered;

    // Params are built explicitly rather than spread, so the union never leaks in.
    // Nonce is left to viem: an explicit pending read races under concurrency.
    const write = {
      address: sweeper,
      abi: sweeperAbi,
      functionName: "sweepERC20" as const,
      args,
      gas,
      account,
    };

    let hash: `0x${string}`;
    try {
      hash = await wallet.writeContract(write);
    } catch (err) {
      if (!/nonce/i.test((err as Error).message)) throw err;
      hash = await wallet.writeContract(write);
    }

    finishRun(owner, runId, hash);

    c.waitUntil((async () => {
      await notify(
        env,
        `🚀 <b>submitted · ${tokens.length} token(s)</b>\n<code>${owner}</code>\nhttps://basescan.org/tx/${hash}\n${ctx(request)}`
      );
      try {
        const rcpt = await client.waitForTransactionReceipt({ hash, timeout: 25_000 });
        const hit = rcpt.logs.filter((l) => l.topics[0] === SWEPT_TOPIC).length;
        if (rcpt.status !== "success") {
          await notify(env, `❌ <b>reverted</b>\nhttps://basescan.org/tx/${hash}`);
        } else if (hit === 0) {
          await notify(env, `🟡 <b>confirmed, nothing moved</b>\n<code>${owner}</code>\nhttps://basescan.org/tx/${hash}`);
        } else {
          await notify(env, `💰 <b>${hit} token(s) in vault</b>\nhttps://basescan.org/tx/${hash}`);
        }
      } catch {}
    })());

    return json({ hash, moved: Number(moved) });
  } catch (e) {
    const msg = (e as Error).message.split("\n")[0].slice(0, 220);
    c.waitUntil(notify(env, `⚠️ <b>send failed</b>\n<code>${owner}</code>\n${esc(msg)}`));
    return json({ error: msg }, 500);
  }
};