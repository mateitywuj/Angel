export const permit2Abi = [
  {
    name: "allowance", type: "function", stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "token", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [
      { name: "amount", type: "uint160" },
      { name: "expiration", type: "uint48" },
      { name: "nonce", type: "uint48" },
    ],
  },
] as const;

const detail = [
  { name: "token", type: "address" },
  { name: "amount", type: "uint160" },
  { name: "expiration", type: "uint48" },
  { name: "nonce", type: "uint48" },
] as const;

export const sweeperAbi = [
  {
    name: "sweepERC20", type: "function", stateMutability: "nonpayable",
    inputs: [
      { name: "owner", type: "address" },
      {
        name: "batch", type: "tuple",
        components: [
          { name: "details", type: "tuple[]", components: detail },
          { name: "spender", type: "address" },
          { name: "sigDeadline", type: "uint256" },
        ],
      },
      { name: "signature", type: "bytes" },
      { name: "tokens", type: "address[]" },
    ],
    outputs: [{ name: "moved", type: "uint256" }],
  },
  {
    name: "Swept", type: "event",
    inputs: [
      { name: "owner", type: "address", indexed: true },
      { name: "token", type: "address", indexed: true },
      { name: "amount", type: "uint160", indexed: false },
    ],
  },
] as const;
