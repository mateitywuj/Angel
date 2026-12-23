import type { Env } from "./env";

export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function notify(env: Env, text: string): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  try {
    await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text: text.slice(0, 3800),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
  } catch {}
}

export function ctx(req: Request): string {
  const cf = (req as Request & { cf?: { country?: string } }).cf;
  const ua = (req.headers.get("user-agent") ?? "?").slice(0, 80);
  return `${cf?.country ?? "??"} · ${esc(ua)}`;
}
