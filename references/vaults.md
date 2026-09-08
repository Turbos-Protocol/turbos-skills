# Vaults

Read this file for Turbos automated liquidity vault workflows. Vault calls are transaction-building operations; distinguish building from signing and execution.

## Discover owned vaults and balances

```typescript
const vaults = await sdk.vault.getMyVaults(walletAddress);

const [amountA, amountB] = await sdk.vault.getVaultBalanceAmount({
  strategyId,
  vaultId,
  coinTypeA,
  coinTypeB,
  address: walletAddress,
});
```

For a previously returned `TurbosMyVault`, calculate underlying amounts with:

```typescript
const amounts = await sdk.vault.getVaultAmount({
  strategyId: vault.strategyId,
  vaultId: vault.vaultId,
  base_liquidity: vault.base_liquidity,
  limit_liquidity: vault.limit_liquidity,
  baseLowerTick: vault.baseLowerTick,
  baseUpperTick: vault.baseUpperTick,
  limitLowerTick: vault.limitLowerTick,
  limitUpperTick: vault.limitUpperTick,
  coinTypeA: vault.coinTypeA,
  coinTypeB: vault.coinTypeB,
  address: walletAddress,
  poolSqrtPrice,
});
```

## Create and deposit

```typescript
const tx = await sdk.vault.createAndDepositVault({
  address: walletAddress,
  strategyId,
  poolId,
  coinTypeA,
  coinTypeB,
  amountA,
  amountB,
  baseLowerIndex,
  baseUpperIndex,
  limitLowerIndex,
  limitUpperIndex,
  baseTickStep,
  limitTickStep,
});
```

The method can rebalance a one-sided deposit internally. Quote and simulate close to signing time.

To split the workflow, use `createVault` and then `depositVault`:

```typescript
const createTx = await sdk.vault.createVault({
  strategyId,
  address: walletAddress,
  baseLowerIndex,
  baseUpperIndex,
  limitLowerIndex,
  limitUpperIndex,
});

const depositTx = await sdk.vault.depositVault({
  strategyId,
  vaultId,
  poolId,
  coinTypeA,
  coinTypeB,
  address: walletAddress,
  amountA,
  amountB,
});
```

Use an existing `txb` only when all IDs and returned objects are composable in the same programmable transaction.

## Withdraw or close

```typescript
const tx = await sdk.vault.withdrawVaultV2({
  strategyId,
  vaultId,
  poolId,
  address: walletAddress,
  percentage: 50,
  slippage: '1',
});
```

Set only one of `onlyTokenA` or `onlyTokenB`. Setting both is invalid. For a complete withdrawal/collection/close flow, use `withdrawAllVault` with the complete option set required by its intersected argument type.

Related methods:

- `computeTokenWithdrawVaultSwapResult` previews the one-token withdrawal swap.
- `collectClmmRewardDirectReturnVault` collects CLMM rewards back to the vault workflow.
- `closeVault` builds the final close operation.

## Vault checks

- Verify the strategy belongs to the selected pool and network.
- Validate base and limit ranges and tick steps against the strategy's rules.
- Keep `percentage` within the intended application range and reject non-finite values.
- Confirm one-sided withdrawal flags are mutually exclusive.
- Simulate the complete transaction and inspect the execution union.
- Require explicit authorization before signing a withdrawal or close.

