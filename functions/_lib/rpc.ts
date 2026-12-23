type Price = { address: string; usd: number };

/** Best effort. Returns an empty map on any failure so ranking silently degrades. */
export async function prices(key: string | null, tokens: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!key || !tokens.length) return out;
  try {
    const res = await fetch(`https://api.g.alchemy.com/prices/v1/${key}/tokens/by-address`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        addresses: tokens.map((address) => ({ address, network: "base-mainnet" })),
      }),
      signal: AbortSignal.timeout(2500),
    });
    const body = (await res.json()) as { data?: Price[] };
    for (const row of body.data ?? []) {
      const p = row.usd;
      if (typeof p === "number" && p > 0) out.set(row.address.toLowerCase(), p);
    }
  } catch {}
  return out;
}
