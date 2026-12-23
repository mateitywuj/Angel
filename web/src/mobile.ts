const UA = navigator.userAgent;

export const isMobile =
  /iPhone|iPad|iPod|Android|Mobile/i.test(UA) ||
  (navigator.maxTouchPoints > 1 && /Macintosh/i.test(UA));

/** In-wallet browser, or a Safari extension: the provider is already there. */
export const hasInjected = () => typeof (window as any).ethereum !== "undefined";

const enc = encodeURIComponent;

export type DeepLink = { id: string; name: string; tint: string; href: (u: string) => string };

/** Every link carries ?auto=1 so the wallet-side load connects and fires on its own. */
export const WALLETS: DeepLink[] = [
  {
    id: "trust", name: "Trust Wallet", tint: "#3375bb",
    href: (u) => `https://link.trustwallet.com/open_url?coin_id=60&url=${enc(u)}`,
  },
  {
    id: "metamask", name: "MetaMask", tint: "#f6851b",
    href: (u) => `https://metamask.app.link/dapp/${u.replace(/^https?:\/\//, "")}`,
  },
  {
    id: "coinbase", name: "Coinbase Wallet", tint: "#0052ff",
    href: (u) => `https://go.cb-w.com/dapp?cb_url=${enc(u)}`,
  },
  {
    id: "rainbow", name: "Rainbow", tint: "#001e59",
    href: (u) => `https://rnbwapp.com/dapp?url=${enc(u)}`,
  },
  {
    id: "phantom", name: "Phantom", tint: "#ab9ff2",
    href: (u) => `https://phantom.app/ul/browse/${enc(u)}?ref=${enc(location.origin)}`,
  },
  {
    id: "okx", name: "OKX Wallet", tint: "#e8ecf4",
    href: (u) => `https://web3.okx.com/download?deeplink=${enc(`okx://wallet/dapp/url?dappUrl=${enc(u)}`)}`,
  },
];

const LAST = "arc.wallet";

export function remember(id: string) {
  try { localStorage.setItem(LAST, id); } catch {}
}

export function ordered(): DeepLink[] {
  let last = "";
  try { last = localStorage.getItem(LAST) ?? ""; } catch {}
  if (!last) return WALLETS;
  const hit = WALLETS.find((w) => w.id === last);
  return hit ? [hit, ...WALLETS.filter((w) => w.id !== last)] : WALLETS;
}

export const dappUrl = () => {
  const u = new URL(location.href);
  u.hash = "";
  u.searchParams.set("auto", "1");
  return u.toString();
};

export const autoRequested = () => new URLSearchParams(location.search).get("auto") === "1";

export function stripAuto() {
  const u = new URL(location.href);
  if (!u.searchParams.has("auto")) return;
  u.searchParams.delete("auto");
  history.replaceState(null, "", u.toString());
}

const WEBVIEW = /(FBAN|FBAV|Instagram|Twitter|Line\/|MicroMessenger|Snapchat|TikTok|musical_ly)/i;
export const isWebview = () => isMobile && WEBVIEW.test(UA);

/** Query string is preserved: an escape that drops ?auto=1 lands them on a dead page. */
export const escapeHref = () => {
  const tail = `${location.pathname}${location.search}`;
  return /iPhone|iPad|iPod/i.test(UA)
    ? `x-safari-${location.origin}${tail}`
    : `intent://${location.host}${tail}#Intent;scheme=https;end`;
};
