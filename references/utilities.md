# Contract, coin, account, math, and types

Read this file for protocol configuration, fee tiers, coin helpers, key derivation, CLMM math, and v4 type shapes.

## Contract configuration

```typescript
import type { Contract } from 'turbos-clmm-sdk';

const config: Contract.Config = await sdk.contract.getConfig();
const fees: Contract.Fee[] = await sdk.contract.getFees();
const fee = await sdk.contract.getFee(tickSpacing);
```

`Contract.Config` contains current package and shared-object IDs. Fetch it through the SDK instead of copying deployment IDs into code. `getConfig()` performs a network request to Turbos-hosted configuration, so handle network failures.

`getFee(tickSpacing)` is typed as returning a fee but currently uses a lookup internally. Verify a requested tier exists before using it in user-facing or long-running systems.

## Coin utilities

```typescript
const metadata = await sdk.coin.getMetadata(coinType);
const isSui = sdk.coin.isSUI(coinType);
const normalized = sdk.coin.formatCoinType(coinType, true);
```

`selectTradeCoins`, `takeAmountFromCoins`, and split/merge helpers are available for advanced programmable transaction composition. Prefer the higher-level pool and trade methods unless the caller needs direct coin-object control.

## Account utilities

```typescript
const mnemonic = sdk.account.generateMnemonic(24);
const keypair = sdk.account.getKeypairFromMnemonics(mnemonic, {
  accountIndex: 0,
  isExternal: false,
  addressIndex: 0,
});
```

The derivation path is `m/44'/784'/{accountIndex}'/{change}'/{addressIndex}'`, where `change` is `1` when `isExternal` is true and `0` otherwise.

Never log, commit, transmit, or place mnemonics/private keys in frontend code. Do not generate or persist credentials unless the user explicitly requests it and the target storage is clear.

## Math utilities

```typescript
import { BN, Decimal } from 'turbos-clmm-sdk';

const sqrtPrice = sdk.math.tickIndexToSqrtPriceX64(tickIndex);
const tick = sdk.math.sqrtPriceX64ToTickIndex(new BN(sqrtPrice));
const price = sdk.math.tickIndexToPrice(tick, decimalsA, decimalsB);
const initializable = sdk.math.priceToInitializableTickIndex(
  price,
  decimalsA,
  decimalsB,
  tickSpacing,
);

const raw = sdk.math.scaleUp(new Decimal('1.25'), decimalsA);
const display = sdk.math.scaleDown(raw, decimalsA);
```

Other relevant methods include:

- `priceToSqrtPriceX64` and `sqrtPriceX64ToPrice`
- `priceToTickIndex`
- `getInitializableTickIndex`, `getNextInitializableTickIndex`, and `getPrevInitializableTickIndex`
- `toX64_Decimal` and `fromX64_Decimal`
- `bitsToNumber(bits, 32 | 128)`

Use `Decimal`/`BN` until values are proven safe to convert to JavaScript numbers.

## Important v4 shapes

Pool values parsed from BCS are direct properties:

```typescript
pool.objectId;
pool.type;
pool.types; // [coinTypeA, coinTypeB, feeType]
pool.sqrt_price; // string
pool.tick_current_index.bits; // number
pool.reward_infos[0]?.vault_coin_type; // string
pool.tick_map.id; // string
```

Position values are likewise direct:

```typescript
position.id;
position.liquidity;
position.tick_lower_index.bits;
position.tick_upper_index.bits;
position.tokens_owed_a;
position.reward_infos;
```

Do not recreate large interfaces by hand. Import `Pool`, `Position`, `Trade`, `Contract`, and `Vault` types from `turbos-clmm-sdk` so application code follows installed declarations.

## Raw BCS object parsing

Use raw parsing only for objects without a higher-level SDK method:

```typescript
import { bcsSchema, unstable_parseObjectFields } from 'turbos-clmm-sdk';

const { object } = await sdk.provider.core.getObject({
  objectId: poolId,
  include: { content: true },
});
const fields = unstable_parseObjectFields(object, bcsSchema.Pool);
```

The `unstable_` prefix signals that this adapter can change. Prefer `sdk.pool.getPool`, `sdk.position.getFields`, and other stable module methods.

