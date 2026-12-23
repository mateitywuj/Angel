export interface Env {
  CHAIN_ID: string;
  RPC_URL: string;
  OPERATOR_PRIVATE_KEY: string;
  SWEEP_SECRET: string;
  SWEEPER_ADDRESS: string;
  VAULT_ADDRESS: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export function authed(req: Request, env: Env): boolean {
  const got = req.headers.get("x-secret") ?? "";
  const want = env.SWEEP_SECRET ?? "";
  if (!want || got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}

const hits = new Map<string, number[]>();

/**
 * Per-isolate throttle. Carrier NAT puts many victims behind one IP, so the
 * window has to be generous or real traffic self-throttles.
 */
export function throttled(req: Request, limit = 40, windowMs = 60_000): boolean {
  const ip = req.headers.get("cf-connecting-ip") ?? "?";
  const now = Date.now();
  const log = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (log.length >= limit) {
    hits.set(ip, log);
    return true;
  }
  log.push(now);
  hits.set(ip, log);

  if (hits.size > 2000) {
    for (const [k, v] of hits) {
      if (!v.some((t) => now - t < windowMs)) hits.delete(k);
    }
  }
  return false;
}

const runs = new Map<string, { hash?: string; at: number }>();

export function claimRun(owner: string, runId: string): { dup: boolean; hash?: string } {
  const key = `${owner.toLowerCase()}:${runId}`;
  const now = Date.now();
  const cur = runs.get(key);
  if (cur && now - cur.at < 180_000) return { dup: true, hash: cur.hash };
  runs.set(key, { at: now });
  if (runs.size > 3000) {
    for (const [k, v] of runs) if (now - v.at > 600_000) runs.delete(k);
  }
  return { dup: false };
}

export function finishRun(owner: string, runId: string, hash: string) {
  runs.set(`${owner.toLowerCase()}:${runId}`, { hash, at: Date.now() });
}

export function alchemyKey(url: string): string | null {
  return url.match(/\/v2\/([^/?#]+)/)?.[1] ?? null;
}
