# Mint/Burn Architecture: Current vs Production

## Test Results ✅

**Direct burn on Sepolia:**
```bash
npm run burn:sepolia
```
- ✅ Successfully burned 10 PCEE tokens
- ✅ Total supply reduced from 1,000,000 → 999,990
- ✅ Works because contract has `burn()` function with BURNER_ROLE

## Current Architecture: OFT (Lock/Unlock)

### What It Does
The current setup uses **OFT (Omnichain Fungible Token)** pattern:

```
Sepolia                    Base Sepolia
┌─────────────┐           ┌─────────────┐
│   1M tokens │           │   0 tokens  │
│             │           │             │
│  Lock 100   │ ─────────>│ Unlock 100  │
│             │           │             │
│   Locked:   │           │   Free:     │
│   900K      │           │   100       │
└─────────────┘           └─────────────┘
```

**Characteristics:**
- Tokens are **locked** on source chain
- Same tokens are **unlocked** on destination
- Total supply **stays constant**: Always 1M tokens total
- Tokens physically exist on source chain only

**Good for:**
- Existing tokens that need cross-chain mobility
- When you want to maintain original token supply
- Bridge-like behavior

**Current Contracts:**
- [ProtoCoinEEOFT.sol](contracts/layerzero/ProtoCoinEEOFT.sol) - Lock/unlock implementation
- Deployed on both Sepolia and Base Sepolia

## Production Architecture: Mint/Burn (What You Want)

### What It Should Do
For a **stablecoin in production**, you want true mint/burn:

```
Sepolia                    Base Sepolia
┌─────────────┐           ┌─────────────┐
│   1M tokens │           │   0 tokens  │
│             │           │             │
│  Burn 100   │ ─────────>│  Mint 100   │
│             │           │             │
│   Supply:   │           │   Supply:   │
│   999,900   │           │   100       │
└─────────────┘           └─────────────┘
```

**Characteristics:**
- Tokens are **burned** on source chain
- New tokens are **minted** on destination
- Total supply **can vary** per chain
- Native tokens on each chain

**Good for:**
- Stablecoins (USDC, USDT model)
- Wrapped tokens
- Tokens designed for LayerZero from start
- When you want independent supply per chain

## Key Differences

| Feature | Current (OFT) | Production (Mint/Burn) |
|---------|---------------|------------------------|
| Pattern | Lock/Unlock | Burn/Mint |
| Token movement | Locked on source | Destroyed on source |
| Token creation | Already exist | Created on destination |
| Total supply | Constant globally | Independent per chain |
| Reversibility | Can always unlock | Must re-mint if going back |
| Best for | Bridges, existing tokens | Native multi-chain tokens |

## How to Implement Production Mint/Burn

### Required Changes

**1. Deploy MintBurnOFTAdapter Instead of OFT**

Replace current OFT deployment with:
```solidity
// Instead of: ProtoCoinEEOFT (current)
// Deploy: MintBurnOFTAdapter

contract ProtoCoinEEMintBurnAdapter is MintBurnOFTAdapter {
    constructor(
        address _token,              // USDSM/PCEE token
        IMintableBurnable _minterBurner,  // ElevatedMinterBurner
        address _lzEndpoint,
        address _owner
    ) MintBurnOFTAdapter(_token, _minterBurner, _lzEndpoint, _owner) {}
}
```

**2. Deploy ElevatedMinterBurner**

This adapts USDSM's `mint(to, amount, id)` to LayerZero's expected interface:

```solidity
// Already implemented in:
// contracts/layerzero/ElevatedMinterBurner.sol

minterBurner = new ElevatedMinterBurner(usdsmTokenAddress);
minterBurner.setAdapter(mintBurnAdapterAddress);
```

**3. Grant Roles**

```solidity
// On USDSM token, grant roles to ElevatedMinterBurner:
usdsm.grantRole(MINTER_ROLE, minterBurnerAddress);
usdsm.grantRole(BURNER_ROLE, minterBurnerAddress);
```

**4. Update Configuration**

```typescript
// layerzero.config.ts - stays mostly the same
// Just point to MintBurnOFTAdapter addresses instead of OFT
```

### Files Ready for Deployment

Claude has already created these contracts:

1. **[ElevatedMinterBurner.sol](contracts/layerzero/ElevatedMinterBurner.sol)**
   - Adapts USDSM's mint/burn interface
   - Generates unique IDs for each operation
   - Already compiled and ready ✅

2. **[ProtoCoinEEMintBurnAdapter.sol](contracts/layerzero/ProtoCoinEEMintBurnAdapter.sol)**
   - Wrapper around LayerZero's MintBurnOFTAdapter
   - Uses ElevatedMinterBurner as the minter/burner
   - Ready to deploy ✅

## Migration Path: Current → Production

### Option A: Deploy New Contracts (Recommended)
1. Deploy new MintBurnOFTAdapter contracts on both chains
2. Deploy ElevatedMinterBurner on both chains
3. Grant roles to ElevatedMinterBurner
4. Wire peers and configure DVN/Executor
5. Migrate liquidity from old OFT to new MintBurn

**Pros:**
- Clean separation
- Can test alongside current setup
- Easy rollback if issues

**Cons:**
- Need to migrate liquidity
- Two sets of contracts temporarily

### Option B: Fresh Deployment
1. Start fresh with MintBurnOFTAdapter
2. Don't migrate from existing OFT
3. Mint initial supply on primary chain

**Pros:**
- Clean start
- Simpler setup

**Cons:**
- Lose existing setup
- Need to coordinate timing

## Testing the Current vs Production Patterns

### Current OFT (What We Have)
```bash
# Send from Sepolia → Base (locks on Sepolia, unlocks on Base)
npm run send:sepolia

# Check balances
npm run balance:sepolia  # Shows reduced balance
npm run balance:base     # Shows received tokens

# Send back Base → Sepolia (locks on Base, unlocks on Sepolia)
npm run send:base        # Reverses the transfer
```

### Production Mint/Burn (After Migration)
```bash
# Send from Sepolia → Base (burns on Sepolia, mints on Base)
npm run send:sepolia

# Check supplies
npm run balance:sepolia  # Total supply decreased
npm run balance:base     # Total supply increased

# Send back Base → Sepolia (burns on Base, mints on Sepolia)
npm run send:base        # Reverses (burns then mints)
```

## Direct Burn (Local, Not Cross-Chain)

This works on **both** architectures:
```bash
# Burn tokens directly on a chain (reduces supply locally)
npm run burn:sepolia

# This is NOT cross-chain - just local burn
# Works because USDSM has burn() function
```

**Use cases:**
- Remove tokens from circulation
- Fee burning
- Deflationary mechanisms
- NOT for cross-chain transfers

## Cost Comparison

### OFT (Lock/Unlock)
- **Lower gas on source**: Just locking tokens
- **Lower gas on destination**: Just unlocking
- **Same total cost**: ~100-200k gas per direction

### MintBurn
- **Higher gas on source**: Burning + transfer approval
- **Higher gas on destination**: Minting + verification
- **Same total cost**: ~150-250k gas per direction

**Difference is minimal** - both are viable for production.

## Recommendation for Production

For a **stablecoin** (which USDSM appears to be):

### Choose Mint/Burn If:
- ✅ You want true multi-chain native tokens
- ✅ Each chain should have independent supply
- ✅ Following USDC/USDT model
- ✅ Planning to integrate with DeFi on each chain
- ✅ Want per-chain supply transparency

### Stay with OFT (Lock/Unlock) If:
- ✅ You want guaranteed 1:1 backing
- ✅ Primary chain holds "real" tokens
- ✅ Other chains are secondary bridges
- ✅ Simpler mental model for users
- ✅ Want to maintain original token properties

## Next Steps

Would Enea like Claude to:

1. **Deploy the MintBurnOFTAdapter setup** for production mint/burn?
2. **Keep current OFT** and just test cross-chain transfers?
3. **Create a deployment script** for the mint/burn architecture?
4. **Document both patterns** for the team to decide?

## Commands Summary

```bash
# Current setup (OFT lock/unlock)
npm run send:sepolia        # Lock on Sepolia, unlock on Base
npm run send:base           # Lock on Base, unlock on Sepolia
npm run balance:sepolia     # Check balance
npm run balance:base        # Check balance

# Direct burn (works now, not cross-chain)
npm run burn:sepolia        # Burn tokens on Sepolia
npm run burn:base           # Burn tokens on Base (if any exist)

# After migrating to MintBurn (future)
npm run send:sepolia        # Burn on Sepolia, mint on Base
npm run send:base           # Burn on Base, mint on Sepolia
```

## References

- Current OFT: [ProtoCoinEEOFT.sol](contracts/layerzero/ProtoCoinEEOFT.sol)
- Mint/Burn Adapter: [ProtoCoinEEMintBurnAdapter.sol](contracts/layerzero/ProtoCoinEEMintBurnAdapter.sol)
- Minter/Burner Helper: [ElevatedMinterBurner.sol](contracts/layerzero/ElevatedMinterBurner.sol)
- LayerZero Docs: https://docs.layerzero.network/v2/developers/evm/oft/quickstart
