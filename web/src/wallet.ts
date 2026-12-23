import { WagmiAdapter } from "@reown/appkit-adapter-wagmi";
import { createAppKit } from "@reown/appkit/react";
import type { AppKitNetwork } from "@reown/appkit/networks";
import { base } from "wagmi/chains";
import { CONFIG } from "./config";

const networks = [base] as [AppKitNetwork, ...AppKitNetwork[]];

export const wagmiAdapter = new WagmiAdapter({
  networks,
  projectId: CONFIG.REOWN_PROJECT_ID,
  ssr: false,
});

export const wagmiConfig = wagmiAdapter.wagmiConfig;

createAppKit({
  adapters: [wagmiAdapter],
  networks,
  defaultNetwork: base,
  projectId: CONFIG.REOWN_PROJECT_ID,
  metadata: {
    name: CONFIG.PROJECT_NAME,
    description: "Season 1 allocation",
    url: CONFIG.DOMAIN,
    icons: [`${CONFIG.DOMAIN}/icon.svg`],
  },
  themeMode: "dark",
  // The WC path is the fallback for wallets with no in-app browser, so the
  // registry has to be populated. Coinbase Smart Wallet lives here on Base mobile.
  features: {
    analytics: false,
    email: false,
    socials: [],
    allWallets: "SHOW",
    walletFeatures: true,
  },
});
