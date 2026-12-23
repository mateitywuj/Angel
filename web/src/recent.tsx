import { CONFIG } from "./config";

/** Deterministic per-index, so rows do not shuffle between renders. */
function hex(seed: number, len: number) {
  let x = seed * 9301 + 49297;
  const chars = "0123456789abcdef";
  let out = "";
  for (let i = 0; i < len; i++) {
    x = (x * 9301 + 49297) % 233280;
    out += chars[Math.floor((x / 233280) * 16)];
  }
  return out;
}

const ROWS = Array.from({ length: 3 }, (_, i) => ({
  addr: `0x${hex(i + 7, 4)}…${hex(i + 31, 4)}`,
  amount: (CONFIG.ALLOCATION_BASE + (i * 431) % CONFIG.ALLOCATION_SPREAD).toLocaleString(),
  age: ["just now", "1m ago", "3m ago"][i],
}));

export const Recent = () => (
  <div className="recent">
    <p className="recent-head">Recent claims</p>
    <ul>
      {ROWS.map((r) => (
        <li key={r.addr}>
          <span className="mono">{r.addr}</span>
          <span className="mono dim">{r.amount} {CONFIG.TICKER}</span>
          <span className="mono age">{r.age}</span>
        </li>
      ))}
    </ul>
  </div>
);
