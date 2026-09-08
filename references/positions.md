# Positions

Read this file for position NFT lookup, position state, fees, rewards, APR, and burning.

## Read one position

```typescript
const nft = await sdk.position.getFields(positionNftId);
const position = await sdk.position.getPositionFields(positionNftId);

const tickLower = sdk.math.bitsToNumber(position.tick_lower_index.bits);
const tickUpper = sdk.math.bitsToNumber(position.tick_upper_index.bits);
```

Use `getPositionFieldsByPositionId(positionId)` only when the underlying position object ID is already known. `getPositionFields(nftId)` resolves it from the NFT.

## List positions owned by an address

Sui 2.x returns BCS content, so query through Core API and parse with the SDK's schema:

```typescript
import {
  bcsSchema,
  unstable_parseObjectFields,
  type Position,
  type TurbosSdk,
} from 'turbos-clmm-sdk';

interface OwnedPosition extends Position.PositionField {
  nftId: string;
  positionId: string;
  poolId: string;
  tickLower: number;
  tickUpper: number;
}

export async function getPositionsByOwner(
  sdk: TurbosSdk,
  owner: string,
): Promise<OwnedPosition[]> {
  const contract = await sdk.contract.getConfig();
  const nftType = `${contract.PackageIdOriginal}::position_nft::TurbosPositionNFT`;
  const nfts: Array<{ nftId: string; positionId: string; poolId: string }> = [];
  let cursor: string | null | undefined;

  do {
    const page = await sdk.provider.core.listOwnedObjects({
      owner,
      cursor,
      type: nftType,
      include: { content: true },
    });

    for (const object of page.objects) {
      const fields = unstable_parseObjectFields(object, bcsSchema.TurbosPositionNFT);
      nfts.push({
        nftId: object.objectId,
        positionId: fields.position_id,
        poolId: fields.pool_id,
      });
    }

    cursor = page.cursor;
    if (!page.hasNextPage) break;
  } while (true);

  return Promise.all(
    nfts.map(async (nft) => {
      const position = await sdk.position.getPositionFields(nft.nftId);
      return {
        ...position,
        ...nft,
        tickLower: sdk.math.bitsToNumber(position.tick_lower_index.bits),
        tickUpper: sdk.math.bitsToNumber(position.tick_upper_index.bits),
      };
    }),
  );
}
```

For accounts with many positions, bound concurrency instead of launching an unbounded `Promise.all`. Do not use the Sui 1.x helpers `unstable_getObjectFields` or `unstable_getObjectId`.

## Position ticks and liquidity value

```typescript
const [lower, upper, usdValue] = await Promise.all([
  sdk.position.getPositionTick(poolId, position.tick_lower_index),
  sdk.position.getPositionTick(poolId, position.tick_upper_index),
  sdk.position.getPositionLiquidityUSD({
    poolId,
    position,
    priceA,
    priceB,
  }),
]);
```

`getPositionLiquidityUSD` trusts the supplied prices. Record their source and timestamp when presenting the value to a user.

## Fees and rewards

For the common combined calculation:

```typescript
const amounts = await sdk.position.getUnclaimedFeesAndRewards({
  poolId,
  position,
  getPrice: async (coinType) => prices.get(coinType),
});
```

For separate calculations, obtain the pool and both ticks, then call `getUnclaimedFees` or `getUnclaimedRewards`:

```typescript
const pool = await sdk.pool.getPool(poolId);
const [tickLowerDetail, tickUpperDetail] = await Promise.all([
  sdk.position.getPositionTick(poolId, position.tick_lower_index),
  sdk.position.getPositionTick(poolId, position.tick_upper_index),
]);

if (!tickLowerDetail || !tickUpperDetail) {
  throw new Error('Position boundary tick was not found');
}

const fees = await sdk.position.getUnclaimedFees({
  pool,
  position,
  tickLowerDetail,
  tickUpperDetail,
  getPrice: async (coinType) => prices.get(coinType),
});
```

The optional `getPrice` affects fiat-denominated totals, not the raw owed-token fields.

## APR and burn

```typescript
const apr = await sdk.position.getPositionAPR({
  poolId,
  tickLower,
  tickUpper,
  fees24h,
  getPrice: async (coinType) => prices.get(coinType),
  liquidity: position.liquidity,
});

const burnTx = await sdk.position.burn({
  pool: poolId,
  nft: positionNftId,
});
```

Only burn a position after its liquidity and collectible balances are zero. Burning is irreversible and requires explicit authorization before execution.

