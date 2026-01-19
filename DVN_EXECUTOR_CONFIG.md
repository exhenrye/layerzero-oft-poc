# DVN and Executor Configuration Guide

This guide explains how to configure DVN (Decentralized Verifier Network) and Executor for LayerZero OFT cross-chain messaging.

## Overview

DVN and Executor are critical components for LayerZero V2:
- **DVN**: Verifies cross-chain messages (like oracles)
- **Executor**: Executes messages on the destination chain

## Configuration Status

### Files
- **[layerzero.config.ts](layerzero.config.ts)**: ✅ DVN and Executor addresses defined
- **[ProtoCoinEEOFTv2.sol](contracts/layerzero/ProtoCoinEEOFTv2.sol)**: ✅ On-chain configuration method available

### Current Configuration

**Sepolia → Base Sepolia:**
- DVN: `0x4f675C48FaD936cb4C3Ca07D7CBf421ceeae0c75`
- Executor: `0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897`

**Base Sepolia → Sepolia:**
- DVN: `0xDf04ABB599C7b37DD5fFc0f8E94f6898120874eF`
- Executor: `0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897`

## Step-by-Step Setup

### Step 1: Upgrade to v2 (Required)

The deployed contracts need to be upgraded to ProtoCoinEEOFTv2 to support DVN configuration.

```bash
# Upgrade Sepolia contract to v2
npm run v2:sepolia

# Upgrade Base Sepolia contract to v2
npm run v2:base
```

This upgrade:
- Adds the `configureDVN()` method
- Maintains all existing state and functionality
- Is fully backward compatible

### Step 2: Apply Configuration

After upgrading both contracts, apply the DVN and Executor configuration:

```bash
# Configure Sepolia → Base Sepolia pathway
npm run config:sepolia

# Configure Base Sepolia → Sepolia pathway
npm run config:base
```

Each configuration script:
1. Reads configuration from [layerzero.config.ts](layerzero.config.ts)
2. Calls `configureDVN(dstEid, dvnAddress, executorAddress)`
3. Verifies the configuration was applied correctly
4. Reports success/failure

### Step 3: Verify

Both scripts automatically verify configuration after applying it. You can also manually verify:

```javascript
// Get send library
const sendLib = await lzEndpoint.getSendLibrary(oftAddress, dstEid);

// Check ULN config (DVN)
const ulnConfig = await sendLib.getUlnConfig(oftAddress, dstEid);
console.log("Required DVNs:", ulnConfig.requiredDVNs);

// Check Executor config
const executorConfig = await sendLib.getExecutorConfig(oftAddress, dstEid);
console.log("Executor:", executorConfig.executor);
```

## Complete Workflow

```bash
# 1. Compile contracts
npm run compile

# 2. Upgrade both networks to v2
npm run v2:sepolia
npm run v2:base

# 3. Apply configuration on both networks
npm run config:sepolia
npm run config:base

# 4. Test cross-chain transfer (should now work)
```

## What Each Script Does

### `upgrade-to-v2.js`
- Upgrades proxy to ProtoCoinEEOFTv2 implementation
- Validates upgrade compatibility
- Verifies `configureDVN()` method is available
- Preserves all existing state

### `apply-dvn-executor-config.js`
- Checks current configuration
- Applies DVN and Executor config via `configureDVN()`
- Verifies configuration on-chain
- Reports detailed status

## Troubleshooting

### "Contract does not have configureDVN method"
**Solution**: Run the v2 upgrade script first (`npm run v2:sepolia` or `npm run v2:base`)

### "No send library configured"
**Solution**: The pathway may not be initialized. This is normal for fresh deployments. The script will proceed and configure anyway.

### "Only admin can call this function"
**Solution**: Ensure the deployer wallet has `DEFAULT_ADMIN_ROLE`. Check with:
```javascript
const hasRole = await contract.hasRole(DEFAULT_ADMIN_ROLE, deployerAddress);
```

### Configuration applied but messages still fail
**Possible causes:**
1. Configuration not applied on both sides (need to run on both Sepolia and Base)
2. Peers not set correctly (check with `contract.peers(dstEid)`)
3. Testnet issues (LayerZero testnets can have temporary problems)

## Technical Details

### Configuration Structure

The `configureDVN()` method sets two types of configuration:

**ULN Config (Config Type 2):**
```solidity
struct UlnConfig {
    uint64 confirmations;      // Block confirmations (1 for testnet)
    uint8 requiredDVNCount;    // Number of required DVNs (1)
    uint8 optionalDVNCount;    // Number of optional DVNs (0)
    uint8 optionalDVNThreshold; // Required optional DVNs (0)
    address[] requiredDVNs;    // DVN addresses
    address[] optionalDVNs;    // Optional DVN addresses
}
```

**Executor Config (Config Type 1):**
```solidity
struct ExecutorConfig {
    uint32 maxMessageSize;  // Max message size in bytes (10000)
    address executor;       // Executor contract address
}
```

### DVN Addresses

**Sepolia Testnet:**
- Address: `0x4f675C48FaD936cb4C3Ca07D7CBf421ceeae0c75`
- Use for: Messages originating from Sepolia

**Base Sepolia Testnet:**
- Address: `0xDf04ABB599C7b37DD5fFc0f8E94f6898120874eF`
- Use for: Messages originating from Base Sepolia

**Common Testnet Executor:**
- Address: `0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897`
- Use for: Both networks

### Why This Architecture?

**ProtoCoinEEOFTv2 Approach:**
- Contract calls `sendLibrary.setConfig()` directly
- Requires upgrade to add configuration method
- Provides on-chain configurability
- Admin-controlled via access control

**Alternative (Disabled):**
- LayerZero CLI tools (`@layerzerolabs/toolbox-hardhat`)
- Disabled due to dependency conflicts
- Would use `layerzero.config.ts` automatically

## Next Steps After Configuration

1. **Test send/receive**: Try a small cross-chain transfer
2. **Monitor transactions**: Check LayerZero scan for message status
3. **Set enforced options**: Configure gas limits if needed
4. **Production planning**: Review DVN selection for mainnet

## References

- [LayerZero DVN Configuration Docs](https://docs.layerzero.network/v2/developers/evm/configuration/dvn-executor-config)
- [ProtoCoinEEOFTv2 Contract](contracts/layerzero/ProtoCoinEEOFTv2.sol)
- [Configuration File](layerzero.config.ts)
