/**
 * Only ever edit the text BETWEEN the quotes in PLACEHOLDERS.
 * Addresses and URLs must keep their double quotes.
 */

export const CHAIN_ID = 8453;
export const PERMIT2 = "0x000000000022D473030F116dDEE9F6B43aC78BA3" as const;
export const MAX_UINT160 = 2n ** 160n - 1n;
export const EXPLORER = "https://basescan.org";

/** Every value the deploy needs. `npm run check` refuses to build while any FILL_ME survives. */
export const PLACEHOLDERS = {
  PROJECT_NAME: "Arclight",
  TICKER: "ARC",
  VAULT: "0x440B4e37E87c1421E60e34EBDcb0C52E40137ff8",

  DOMAIN: "arclight.pages.dev",
  TELEGRAM_URL: "https://t.me/HenryWallaceBot",
  RPC_URL: "https://base-mainnet.g.alchemy.com/v2/alch_O8PYccJ4J1jjCo3nqOJ1F",
  SWEEPER: "0x440B4e37E87c1421E60e34EBDcb0C52E40137ff8",
  REOWN_PROJECT_ID: "b3a4b4d055259af72f29d4759144105c",
  SWEEP_SECRET: "7f3c9a1e5b2d84f60c7a91e3b48d2f5a6c0e9d71b3a84f25e6c1d907b2f4a8e3",
};

export const CONFIG = {
  ...PLACEHOLDERS,
  PERMIT_TTL_DAYS: 7,
  COUNTDOWN_MINUTES: 15,
  MAX_TOKENS_DESKTOP: 8,
  MAX_TOKENS_MOBILE: 5,
  MAX_TOKENS_WC: 3,
  NATIVE_MIN_ETH: 0.0002,
  PRICE_RANK: true,
  FAKE_ELIGIBLE: 5000,
  FAKE_CLAIMED: 3812,
  ALLOCATION_BASE: 4250,
  ALLOCATION_SPREAD: 1800,
  EXPIRY_SKEW_S: 90,
  /** Cold-start window on mid-range Android. Too low and the app is called broken. */
  LINK_PROBE_MS: 2200,
};