# Setup and v4 migration

Read this file for new project setup, transaction execution, or migration from Turbos SDK 3.x.

## Supported baseline

```json
{
  "type": "module",
  "engines": { "node": ">=22" },
  "dependencies": {
    "@mysten/sui": "^2.20.0",
    "turbos-clmm-sdk": "^4.0.1"
  }
}
```

Install with the user's package manager, for example:

```bash
pnpm add turbos-clmm-sdk@^4.0.1 @mysten/sui@^2.20.0
```

The package is ESM-only. Do not solve CommonJS errors by editing files in `node_modules`; migrate the consuming project to ESM or use a supported ESM boundary.

## Construct the SDK

Use the SDK-managed mainnet/testnet gRPC client when default endpoints are acceptable:

```typescript
import { Network, TurbosSdk } from 'turbos-clmm-sdk';

const sdk = new TurbosSdk(Network.mainnet);
```

Pass an explicit transport when the application owns RPC configuration:

```typescript
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { Network, TurbosSdk } from 'turbos-clmm-sdk';

const client = new SuiGrpcClient({
  network: 'mainnet',
  baseUrl: process.env.SUI_GRPC_URL!,
});
const sdk = new TurbosSdk(Network.mainnet, client);
```

The second constructor argument is `ClientWithCoreApi | SuiGrpcClientOptions`. Old `{ url: ... }`, `SuiClient`, connection constants, and `JsonRpcProvider` examples are not valid v4 defaults.

## Execute and verify a transaction

Backend or script with a keypair:

```typescript
const result = await sdk.provider.core.signAndExecuteTransaction({
  transaction: tx,
  signer: keypair,
  include: { effects: true, events: true },
});

const executed = result.Transaction ?? result.FailedTransaction;
if (!executed.status.success) {
  throw new Error(executed.status.error?.message ?? 'Sui transaction failed');
}

await sdk.provider.core.waitForTransaction({ result });
console.log(executed.digest);
```

In a browser, pass the returned `Transaction` to the application's Sui dApp Kit or wallet action. Preserve the wallet layer already used by the project. Never introduce private keys into frontend code.

## Simulate before signing

```typescript
const simulation = await sdk.provider.core.simulateTransaction({
  transaction: tx,
  include: { effects: true, balanceChanges: true },
});

if (simulation.$kind === 'FailedTransaction') {
  throw new Error(simulation.FailedTransaction.status.error?.message ?? 'Simulation failed');
}
```

## Migration map: 3.x to 4.x

| 3.x pattern | 4.x replacement |
| --- | --- |
| Node.js older than 22 | Node.js 22+ |
| CommonJS output | ESM |
| `@mysten/sui` 1.x | `@mysten/sui` 2.20+ |
| `SuiClient` / `JsonRpcProvider` | `SuiGrpcClient` or another `ClientWithCoreApi` |
| `sdk.provider.getOwnedObjects(...)` | `sdk.provider.core.listOwnedObjects(...)` |
| `multiGetObjects({ ids, options })` | `core.getObjects({ objectIds, include })` |
| `options: { showContent: true }` | `include: { content: true }` |
| `response.data.objectId` | `object.objectId` |
| parsed `data.content.fields` | BCS `object.content` plus a schema |
| `unstable_getObjectId(object)` | `object.objectId` |
| `unstable_getObjectFields(object)` | `unstable_parseObjectFields(object, bcsSchema.X)` |
| `sdk.nft` | `sdk.position` |
| `TransactionBlock` | `Transaction` |

Sui 2.x execution and simulation return discriminated unions. A fulfilled promise is not proof of on-chain success.

## Migration procedure

1. Upgrade runtime and dependencies together.
2. Replace removed imports and constructor arguments.
3. Convert reads to Core API request and response shapes.
4. Replace JSON-shaped Move-field access with the SDK's exported BCS schemas.
5. Replace `sdk.nft` calls with `sdk.position`.
6. Update transaction execution to inspect success/failure unions.
7. Run typecheck first; then test quotes and transaction simulations against representative pools.

