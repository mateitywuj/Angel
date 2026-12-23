/** Inline marks. No network, no CSP, no 404s. */

export const Logo = () => (
  <svg viewBox="0 0 64 64" width="18" height="18" aria-hidden>
    <path d="M14 44a18 18 0 0 1 36 0" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    <circle cx="32" cy="44" r="4" fill="var(--accent)" />
  </svg>
);

export const BaseMark = () => (
  <svg viewBox="0 0 20 20" width="13" height="13" aria-hidden>
    <circle cx="10" cy="10" r="10" fill="#0052ff" />
    <rect x="4" y="8.4" width="12" height="3.2" rx="1.6" fill="#fff" />
  </svg>
);

export const CoinbaseMark = () => (
  <svg viewBox="0 0 20 20" width="13" height="13" aria-hidden>
    <circle cx="10" cy="10" r="10" fill="#0052ff" />
    <rect x="7" y="7" width="6" height="6" rx="1.4" fill="#fff" />
  </svg>
);

export const WalletConnectMark = () => (
  <svg viewBox="0 0 20 20" width="13" height="13" aria-hidden>
    <path d="M4 8.2c3.3-3.3 8.7-3.3 12 0l.6.6-1.6 1.6-.6-.6a6.4 6.4 0 0 0-8.8 0l-.6.6L3.4 8.8z" fill="#3b99fc" />
    <path d="M7.1 11.3 10 14.2l2.9-2.9-1.3-1.3-1.6 1.6-1.6-1.6z" fill="#3b99fc" />
  </svg>
);

export const VerifiedMark = () => (
  <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
    <circle cx="8" cy="8" r="8" fill="var(--ok)" />
    <path d="m4.6 8.2 2.2 2.2 4.6-4.6" fill="none" stroke="#07080b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const TrustStrip = () => (
  <div className="trust">
    <span><BaseMark />Base</span>
    <span><CoinbaseMark />Coinbase</span>
    <span><WalletConnectMark />WalletConnect</span>
    <span className="plain">Permit2</span>
  </div>
);
