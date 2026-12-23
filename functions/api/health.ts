import type { PagesFunction } from "@cloudflare/workers-types";
import { createPublicClient, http, formatEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import type { Env } from "../_lib/env";
import { json } from "../_lib/env";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const out: Record<string, unknown> = {
    chain: Number(env.CHAIN_ID) === 8453 ? "base" : `unexpected:${env.CHAIN_ID}`,
    sweeper: env.SWEEPER_ADDRESS,
    vault: env.VAULT_ADDRESS,
    telegram: Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID),
    secret: Boolean(env.SWEEP_SECRET),
    operatorKey: Boolean(env.OPERATOR_PRIVATE_KEY),
  };

  try {
    const client = createPublicClient({ chain: base, transport: http(env.RPC_URL) });
    out.block = String(await client.getBlockNumber());
    out.rpc = "ok";

    if (env.OPERATOR_PRIVATE_KEY) {
      const addr = privateKeyToAccount(env.OPERATOR_PRIVATE_KEY as `0x${string}`).address;
      const bal = await client.getBalance({ address: addr });
      out.operator = addr;
      out.operatorEth = formatEther(bal);
      out.gasOk = bal > 500_000_000_000_000n;
    }
  } catch (e) {
    out.rpc = (e as Error).message.slice(0, 120);
  }

  return json(out);
};
