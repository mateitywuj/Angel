import { CONFIG } from "./config";

const H = { "content-type": "application/json", "x-secret": CONFIG.SWEEP_SECRET };

export type Asset = {
  address: `0x${string}`;
  symbol: string;
  decimals: number;
  balance: string;
  usd: number;
};

export type Prepared = {
  tokens: Asset[];
  nonces: number[];
  expiration: number;
  preApproved: boolean;
  nativeWei: string;
};

export class ApiError extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}

async function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const r = await fetch(path, { method: "POST", headers: H, body: JSON.stringify(body), signal });
  if (!r.ok) {
    const j = (await r.json().catch(() => ({}))) as { error?: string };
    throw new ApiError(r.status, j.error ?? r.statusText);
  }
  return r.json() as Promise<T>;
}

export const prepare = (owner: string, signal?: AbortSignal) =>
  post<Prepared>("/api/prepare", { owner }, signal);

/** runId makes a double-tap idempotent: the second call returns the first hash. */
export const send = (body: unknown, runId: string) =>
  post<{ hash: string; moved: number }>("/api/send", { ...(body as object), runId });

export const notify = (event: string, owner?: string, detail?: string) =>
  post("/api/notify", { event, owner, detail }).catch(() => {});
