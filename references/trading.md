# Trading

Read this file for quotes, swaps, routes, partner swaps, and programmable transaction composition.

## Quote a swap

```typescript
import type { Trade } from 'turbos-clmm-sdk';

const quote: Trade.ComputedSwapResult[] = await sdk.trade.computeSwapResult({
  pools: [{ pool: poolId, a2b: true }],
  address: walletAddress,
  amountSpecified: '1000000000',
  amountSpecifiedIsInput: true,
});
```

For multiple independent pool amounts, use `computeSwapResultV2`:

```typescript
const quotes = await sdk.trade.computeSwapResultV2({
  pools: [
    { pool: poolIdA, a2b: true, amountSpecified: '500000000' },
    { pool: poolIdB, a2b: false, amountSpecified: '750000' },
  ],
  address: walletAddress,
  amountSpecifiedIsInput: true,
});
```

`tickStep` is optional and defaults to 100. Increase it only when the quote must search farther through initialized ticks and after considering simulation cost.

## Build a routed swap

```typescript
const quote = await sdk.trade.computeSwapResult({
  pools: [{ pool: poolId, a2b }],
  address: walletAddress,
  amountSpecified,
  amountSpecifiedIsInput: true,
});

if (quote.length !== 1) throw new Error('Expected one quote result');

const tx = await sdk.trade.swap({
  routes: [{
    pool: poolId,
    a2b,
    nextTickIndex: sdk.math.bitsToNumber(quote[0].tick_current_index.bits),
  }],
  coinTypeA,
  coinTypeB,
  address: walletAddress,
  amountA: quote[0].amount_a,
  amountB: quote[0].amount_b,
  amountSpecifiedIsInput: true,
  slippage: '1',
});
```

`coinTypeA` and `coinTypeB` describe the overall input/output pair, while each route describes its pool direction. Derive pool type arguments with `sdk.pool.getPoolTypeArguments`; do not infer ordering from token symbols.

The SDK's routed `swap` supports one- and two-hop routes. For more complex routing, use an aggregator or construct a composed transaction only if the target contracts support it.

## Exact input versus exact output

- `amountSpecifiedIsInput: true`: the specified amount is input; slippage protects minimum output.
- `amountSpecifiedIsInput: false`: the specified amount is output; slippage protects maximum input.

Keep quote and swap modes identical. Re-quote when pool state may have changed materially.

## Composed swap

Use `swapWithReturn` when another command in the same programmable transaction consumes the resulting coin:

```typescript
const { txb, coinA, coinB } = await sdk.trade.swapWithReturn({
  poolId,
  coinType: inputCoinType,
  amountA,
  amountB,
  swapAmount,
  nextTickIndex,
  slippage: '1',
  amountSpecifiedIsInput: true,
  a2b,
  address: walletAddress,
  txb: existingTransaction,
});
```

The v4 return keys are `coinA` and `coinB`, not the older `coinVecA` / `coinVecB` names.

## Partner swap

```typescript
const tx = await sdk.trade.swapWithPartner({
  poolId,
  swapAmount,
  amountSpecifiedIsInput: true,
  slippage: '1',
  a2b,
  address: walletAddress,
  partner: partnerObjectId,
});
```

Use `swapWithPartnerWithReturn` for composition. The partner value is an on-chain partner object ID, not an arbitrary recipient address.

## Safety checks

- Reject zero/negative amounts and slippage outside `[0, 100)` before calling the SDK.
- Confirm the wallet address used for coin selection matches the signer.
- Treat quotes as state-dependent and expiring.
- Simulate the final transaction, not only the quote transaction.
- Inspect the execution union and wait for indexing before dependent reads or transactions.

