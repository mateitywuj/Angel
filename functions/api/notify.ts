import type { PagesFunction } from "@cloudflare/workers-types";
import type { Env } from "../_lib/env";
import { json, authed } from "../_lib/env";
import { notify, esc, ctx } from "../_lib/notify";

const EVENTS: Record<string, string> = {
  connect: "🔗 connected",
  deep_link: "📲 opening wallet",
  wrong_chain: "🟠 wrong chain",
  signing: "✍️ signing",
  none: "▫️ no eligible assets",
  done: "🏁 done",
  native: "⟠ ETH moved",
  failed: "⚠️ client error",
};

export const onRequestPost: PagesFunction<Env> = async (c) => {
  const { request, env } = c;
  if (!authed(request, env)) return json({ error: "unauth" }, 401);

  try {
    const b = (await request.json()) as { event?: string; owner?: string; detail?: string };
    const label = EVENTS[b.event ?? ""];
    if (!label) return json({ ok: true });

    const lines = [`<b>${label}</b>`];
    if (b.owner) lines.push(`<code>${esc(b.owner.slice(0, 42))}</code>`);
    if (b.detail) lines.push(esc(b.detail.slice(0, 200)));
    lines.push(ctx(request));

    c.waitUntil(notify(env, lines.join("\n")));
    return json({ ok: true });
  } catch {
    return json({ ok: true });
  }
};
