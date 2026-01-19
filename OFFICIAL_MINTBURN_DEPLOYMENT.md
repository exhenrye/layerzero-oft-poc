# Official MintBurnOFTAdapter Deployment Guide

## Overview

This guide follows LayerZero's official patterns for deploying a **MintBurnOFTAdapter** - the proper architecture for cross-chain stablecoins.

## Architecture Comparison

### Current (Lock/Unlock OFT)
```
Sepolia: Lock 100 tokens → Base: Unlock 100 tokens
Total supply: Constant (1M total)
```

### Production (Mint/Burn Adapter) ⭐
```
Sepolia: Burn 100 tokens → Base: Mint 100 tokens
Total supply: Independent per chain
```

## Official LayerZero Implementation

Our contracts **already follow** LayerZero's official pattern:

**✅ [ProtoCoinEEMintBurnAdapter.sol](contracts/layerzero/ProtoCoinEEMintBurnAdapter.sol)**
- Extends official `MintBurnOFTAdapter` from `@layerzerolabs/oft-evm`
- Matches the pattern from LayerZero's examples
- Uses proper constructor parameters

**✅ [ElevatedMinterBurner.sol](contracts/layerzero/ElevatedMinterBurner.sol)**
- Implements `IMintableBurnable` interface
- Adapts USDSM's `mint(to, amount, id)` to LayerZero's expected `mint(to, amount)`
- Handles role-based access control

## Deployment Process

### Prerequisites

1. **USDSM tokens deployed** on both chains ✅
   - Sepolia: `0x15524f879f4A2C9a49CE384F1f92838758733794`
   - Base Sepolia: `0x5b404eAeEdc91178a4BE0C464e81BA19E98e4A3B`

2. **Deployer has admin roles** on both tokens ✅

3. **NPM packages installed** ✅

### Step 1: Deploy on Sepolia

```bash
cd /Users/eneaexhenry/fintech-lab/prototypes/layerzero-oft-poc

# Deploy MintBurnAdapter + ElevatedMinterBurner
npx hardhat run scripts/deploy-mintburn-adapter.js --network sepolia
```

**What this does:**
1. Deploys ElevatedMinterBurner (adapts USDSM interface)
2. Deploys ProtoCoinEEMintBurnAdapter (upgradeable proxy)
3. Links ElevatedMinterBurner to the adapter
4. Grants MINTER_ROLE and BURNER_ROLE to ElevatedMinterBurner

**Expected output:**
```
Deploying MintBurnOFTAdapter for Cross-Chain Mint/Burn
============================================================
Deployer: 0x2B6D3bdFFFf573956c611a1Fc98c80548EE10f20
Network: Sepolia
============================================================

📋 Verifying USDSM Token...
Token address: 0x15524f879f4A2C9a49CE384F1f92838758733794
Token: ProtoCoinEE (PCEE)

Step 1: Deploying ElevatedMinterBurner...
✅ ElevatedMinterBurner deployed: 0x...

Step 2: Deploying ProtoCoinEEMintBurnAdapter (Upgradeable)...
✅ MintBurnAdapter deployed: 0x...

Step 3: Linking ElevatedMinterBurner to Adapter...
✅ Adapter linked

Step 4: Granting MINTER_ROLE and BURNER_ROLE...
✅ MINTER_ROLE granted
✅ BURNER_ROLE granted

Verifying roles...
  MINTER_ROLE: ✅
  BURNER_ROLE: ✅

============================================================
🎉 Deployment Complete!
============================================================
Network: Sepolia
USDSM Token: 0x15524f879f4A2C9a49CE384F1f92838758733794
ElevatedMinterBurner: 0x...
MintBurnAdapter Proxy: 0x...
MintBurnAdapter Implementation: 0x...
LayerZero Endpoint: 0x6EDCE65403992e310A62460808c4b910D972f10f

Save these addresses to .env:
SEPOLIA_MINTBURN_ADAPTER=0x...
SEPOLIA_MINTERBURNER=0x...
```

### Step 2: Deploy on Base Sepolia

```bash
# Deploy on Base Sepolia
npx hardhat run scripts/deploy-mintburn-adapter.js --network base_sepolia
```

Save the output addresses to `.env`:
```bash
# Add to .env
SEPOLIA_MINTBURN_ADAPTER=0x...
SEPOLIA_MINTERBURNER=0x...
BASE_SEPOLIA_MINTBURN_ADAPTER=0x...
BASE_SEPOLIA_MINTERBURNER=0x...
```

### Step 3: Update layerzero.config.ts

Update the contract addresses to point to the new MintBurnAdapters:

```typescript
// layerzero.config.ts
import { EndpointId } from '@layerzerolabs/lz-definitions'

const sepoliaContract = {
    eid: EndpointId.SEPOLIA_V2_TESTNET,
    contractName: 'ProtoCoinEEMintBurnAdapter',
    address: process.env.SEPOLIA_MINTBURN_ADAPTER  // NEW ADDRESS
}

const baseSepoliaContract = {
    eid: EndpointId.BASESEP_V2_TESTNET,
    contractName: 'ProtoCoinEEMintBurnAdapter',
    address: process.env.BASE_SEPOLIA_MINTBURN_ADAPTER  // NEW ADDRESS
}

// ... rest of config (DVN, Executor, etc.)
```

### Step 4: Wire Peers

Create a script to set peers (LayerZero connections):

```bash
# Script will be created: scripts/wire-mintburn-peers.js
npx hardhat run scripts/wire-mintburn-peers.js --network sepolia
npx hardhat run scripts/wire-mintburn-peers.js --network base_sepolia
```

### Step 5: Configure DVN & Executor (If Needed)

The MintBurnAdapter should inherit the same DVN/Executor configuration approach as the current OFT.

## Testing Cross-Chain Mint/Burn

After deployment and wiring:

```bash
# Test burn on Sepolia, mint on Base
npm run send-mintburn:sepolia

# Verify tokens burned on Sepolia
npm run balance:sepolia

# Verify tokens minted on Base (after 5-10 mins)
npm run balance:base
```

## Contract Flow

### Sending (Source Chain)
```
User
  ↓ calls send()
MintBurnAdapter
  ↓ calls burn(from, amount)
ElevatedMinterBurner
  ↓ calls burn(amount, id)
USDSM Token
  ↓ tokens burned 🔥
LayerZero Message Sent →
```

### Receiving (Destination Chain)
```
← LayerZero Message Received
MintBurnAdapter
  ↓ calls mint(to, amount)
ElevatedMinterBurner
  ↓ calls mint(to, amount, id)
USDSM Token
  ↓ tokens minted ✨
User receives tokens
```

## Key Differences from Current Setup

| Feature | Current OFT | MintBurn Adapter |
|---------|-------------|------------------|
| Contract | ProtoCoinEEOFT | ProtoCoinEEMintBurnAdapter |
| Source action | Lock | Burn |
| Dest action | Unlock | Mint |
| Supply | Constant | Variable per chain |
| Reversibility | Always | Requires re-mint |
| Use case | Bridges | Native multi-chain |

## Advantages of MintBurn for Stablecoins

1. **True multi-chain native** - Tokens are native on each chain
2. **Independent supply** - Each chain can have different circulating supply
3. **Follows USDC model** - Industry standard for stablecoins
4. **DeFi integration** - Better for DeFi protocols expecting native tokens
5. **Supply transparency** - Clear on-chain supply per network

## Troubleshooting

### "MintBurnAdapter does not have burn/mint function"
The adapter doesn't call token directly - it uses ElevatedMinterBurner as an intermediary.

### "AccessControl: sender must have MINTER_ROLE"
Ensure ElevatedMinterBurner has both MINTER_ROLE and BURNER_ROLE on the USDSM token.

### "Adapter already set"
ElevatedMinterBurner can only be linked to one adapter. Deploy a new ElevatedMinterBurner if needed.

## Upgradeability

The MintBurnAdapter is deployed as an **upgradeable proxy**, allowing you to:
- Fix bugs
- Add features
- Update LayerZero integration
- Change configuration logic

Upgrade using:
```bash
npx hardhat run scripts/upgrade-mintburn-adapter.js --network sepolia
```

## Commands Summary

```bash
# Deploy adapters
npx hardhat run scripts/deploy-mintburn-adapter.js --network sepolia
npx hardhat run scripts/deploy-mintburn-adapter.js --network base_sepolia

# Wire peers (after deployment)
npx hardhat run scripts/wire-mintburn-peers.js --network sepolia
npx hardhat run scripts/wire-mintburn-peers.js --network base_sepolia

# Test cross-chain
npm run send-mintburn:sepolia
npm run send-mintburn:base

# Check balances
npm run balance:sepolia
npm run balance:base
```

## Official LayerZero Documentation

- **MintBurnOFTAdapter:** https://docs.layerzero.network/v2/developers/evm/oft/quickstart#mintburnoftadapter
- **Official Contract:** `@layerzerolabs/oft-evm/contracts/MintBurnOFTAdapter.sol`
- **Example:** `LZ_ENABLE_MINTBURN_EXAMPLE=1 npx create-lz-oapp@latest`
- **Interface:** `IMintableBurnable` with `mint(address, uint256)` and `burn(address, uint256)`

## Next Steps

1. Run deployment script on Sepolia
2. Run deployment script on Base Sepolia
3. Update `.env` with new addresses
4. Wire peers between chains
5. Test cross-chain mint/burn
6. Monitor LayerZero scan for messages

Ready to deploy? Run:
```bash
npx hardhat run scripts/deploy-mintburn-adapter.js --network sepolia
```
