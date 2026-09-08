---
name: turbos-skills
description: Build, migrate, debug, or review TypeScript integrations with the Turbos Finance CLMM SDK on Sui, including swaps, pools, liquidity, positions, rewards, vaults, coin selection, and transaction execution. Use for turbos-clmm-sdk code or when upgrading Turbos integrations to Sui TypeScript SDK 2.x; do not use for unrelated Sui protocols or Move contract development.
license: MIT
metadata:
  author: "turbos-finance"
  version: "2.0.0"
  sdk-version: "4.0.1"
---

# Turbos CLMM SDK

Use this skill to produce correct `turbos-clmm-sdk` 4.x integrations. The bundled references target SDK 4.0.1 and Sui TypeScript SDK 2.20.x.

Runtime requirements: Node.js 22+, ESM, `turbos-clmm-sdk` 4.0.1+, `@mysten/sui` 2.20.0+, and Sui RPC access for live operations.

## Workflow

1. Inspect the target project's `package.json`, lockfile, imports, and installed typings before changing code.
2. Determine whether the task is a fresh integration, a 3.x-to-4.x migration, or a focused API operation.
3. Read only the relevant reference files listed below.
4. Preserve the user's wallet, signer, RPC provider, package manager, and transaction-composition choices unless they are incompatible with Sui 2.x.
5. Keep token amounts in raw base units and use strings for values that may exceed JavaScript's safe integer range.
6. Build or simulate before execution when practical. Never submit a transaction, request a signature, or use production credentials without explicit user authorization.
7. Run the target project's typecheck and the smallest relevant tests. Treat installed TypeScript declarations as authoritative when they differ from examples.

## Route to references

- For installation, SDK construction, ESM requirements, transaction execution, or migration from 3.x, read [setup and migration](references/setup-and-migration.md).
- For pool discovery, creation, tick data, or liquidity operations, read [pools and liquidity](references/pools-and-liquidity.md).
- For swap quotes, routes, partner swaps, slippage, or composed swaps, read [trading](references/trading.md).
- For position NFTs, owner queries, fee/reward calculations, APR, or burning positions, read [positions](references/positions.md).
- For contract config, coin helpers, account derivation, math, or type interpretation, read [utilities](references/utilities.md).
- For automated liquidity vault creation, deposits, withdrawals, balances, or owned vaults, read [vaults](references/vaults.md).

Do not load every reference for a focused request.

## Non-negotiable v4 rules

- Use ESM imports and Node.js 22 or newer.
- Import the default transport from `@mysten/sui/grpc`; do not import the removed `SuiClient` from `@mysten/sui/client`.
- `sdk.provider` is a `ClientWithCoreApi`. For transport-neutral library code, query through `sdk.provider.core.*`.
- Sui 2.x objects expose fields such as `objectId`, `type`, and `content` directly. Do not use the old `data.content.fields` response shape.
- Parse BCS content with `unstable_parseObjectFields(object, schema)` and an exported `bcsSchema`; do not use removed `unstable_getObjectFields` or `unstable_getObjectId` helpers.
- Use `sdk.position`; `sdk.nft` was removed in Turbos SDK 4.0.
- Use `Transaction` from `@mysten/sui/transactions`; do not use the old `TransactionBlock` name.
- A resolved execution call can still represent an on-chain failure. Check the returned discriminated union before reporting success.

## Minimal initialization

```typescript
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { Network, TurbosSdk } from 'turbos-clmm-sdk';

const client = new SuiGrpcClient({
  network: 'mainnet',
  baseUrl: 'https://fullnode.mainnet.sui.io:443',
});

export const sdk = new TurbosSdk(Network.mainnet, client);
```

The SDK can also construct its default gRPC client:

```typescript
const sdk = new TurbosSdk(Network.mainnet);
```

## Verification checklist

- Confirm `turbos-clmm-sdk`, `@mysten/sui`, Node.js, and module-system versions.
- Confirm mainnet/testnet selection and the signer's chain match.
- Confirm pool coin ordering and every route's `a2b` direction.
- Confirm tick indexes align with the selected fee tier's tick spacing.
- Confirm amounts are raw units and slippage is a percentage in `[0, 100)`.
- Simulate or inspect the transaction where the application supports it.
- Check `result.$kind` or `result.Transaction ?? result.FailedTransaction` after execution.
