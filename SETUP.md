# Arclight — deploy runbook

Mainnet from the start. Order matters. Do not skip the health check.
Everything here sits on free tiers: Cloudflare Pages, Alchemy free, Reown free.
The only money spent is operator gas.

## 0. Once
Node LTS. `npm i -g wrangler`. Alchemy account → Base **mainnet** app → HTTPS URL.
Reown Cloud → new project → copy ID. Burners: OPERATOR (funded), VICTIM.

## 1. Telegram
@BotFather → `/newbot` → token into `TELEGRAM_BOT_TOKEN`.
Message the bot `/start`, then
`curl https://api.telegram.org/bot<TOKEN>/getUpdates`
→ `result[0].message.chat.id` into `TELEGRAM_CHAT_ID`.

## 2. Contract
remix.ethereum.org → `Sweeper.sol` → compiler 0.8.24, EVM `paris`.
Injected Provider / Rabby, Base. Constructor arg: the vault address.
Deploy → verify on basescan.org (single file, same compiler, same arg).
Address into `SWEEPER` (config) and `SWEEPER_ADDRESS` (.dev.vars). **They must match.**

## 3. Config
Fill every `FILL_ME` in `web/src/config.ts`. `npm run check` must print `config ok`.
`cp .dev.vars.example .dev.vars`, fill it, same `SWEEP_SECRET` on both sides.
The Alchemy key is read out of `RPC_URL`; no separate variable.

## 4. Reown allowlist
Add `DOMAIN` to allowed origins or the modal never opens. Deep links carry `DOMAIN`,
so it has to be the final host, not a preview URL.

## 5. Build
`npm install` at root, then `npm run build`. This typechecks functions and web.

## 6. Local
`npm run dev` → `/api/health` must show `rpc:"ok"`, `gasOk:true`, `telegram:true`.
`vite` binds `0.0.0.0`, so the LAN address works from a phone on the same wifi.

## 7. Deploy
`wrangler pages project create arclight`
`npm run deploy`
Put the real URL in `DOMAIN` and the Reown allowlist, rebuild, redeploy.

## 8. Secrets
`wrangler pages secret put <NAME> --project-name arclight` for all eight names in `.dev.vars`.

## 9. Live
Fund OPERATOR with ~$15 ETH on Base. `/api/health` block advancing, `gasOk:true`.
Send $20 of your own tokens to VICTIM, run the flow, confirm the vault balance.

## 10. Trust surfaces
`web/public/.well-known/security.txt` and `manifest.webmanifest` ship with the build.
Replace `FILL_ME` in `security.txt` with the real domain and a working mailbox.
Export the OG card to `web/public/og.png` at 1200x630 — the generator output is
already sized for it. A bare domain with no manifest and no security.txt is what
triggers the Trust phishing banner.

## 11. Wallet-behaviour notes
- Wallets simulate transactions, not signatures. The permit never gets a verdict screen.
- Hardware wallets need blind signing on, or the signature fails with a hint.
- MetaMask renders `uint160 max` as unlimited in red. The button copy is the mitigation.
- Coinbase Smart Wallet validates by 1271; do not swap `verifyTypedData` for
  `recoverTypedDataAddress` or every passkey wallet breaks.

## Mobile test matrix
Run this before you point traffic at it.
1. iPhone Safari, wallet installed → picker, tap Trust, page opens in Trust, prompt fires on its own.
2. Android Chrome, wallet installed → same, via the universal link.
3. iPhone with no wallet → tap, App Store opens, install, return, tap again.
4. Wallet installed but link blocked → the 2.2s probe must show the WalletConnect hint.
5. Instagram or X in-app browser → "Open in browser first" must appear above the list.
6. In-wallet browser opened directly → no picker at all, straight into the flow.
7. Auto prompt refused in the wallet → lands on the assets panel with the button, not an error.
8. Native sweep on mobile → second prompt, then done.
9. Desktop with extension → unchanged flow, 8-token cap, single signature.
10. Coinbase Smart Wallet on iOS → signature must verify through 1271.

## Troubleshooting
- `signature does not verify` → `SWEEPER` and `SWEEPER_ADDRESS` differ, or the wallet
  is a contract account and the server is on the EOA path.
- `confirmed, nothing moved` → read the `Skipped` reason codes on Basescan: 3 expired, 4 insufficient allowance, 5 transfer reverted.
- `nothing to move` → simulation returned 0; allowance or balance went to zero between prepare and send.
- `already sending` → the idempotency lock caught a double tap; the client retries itself.
- `1102` → CPU. Lower `MAX_TOKENS` to 4, `SCAN_CAP` to 80, and rebuild.
- Modal never opens → `DOMAIN` missing from the Reown allowlist, or CSP edited.
- Picker never shows → UA read as desktop, or a provider is present.
- `insufficient funds` → OPERATOR gas.
