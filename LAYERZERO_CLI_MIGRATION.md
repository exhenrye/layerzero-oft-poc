# LayerZero Official CLI Migration Guide

## Current vs Official Approach

### What We Have Now
- ❌ Custom deployment scripts
- ❌ Manual configuration via scripts
- ✅ layerzero.config.ts (correct format)
- ❌ Not using LayerZero's official tooling

### What We Should Use
- ✅ **create-lz-oapp CLI** - Official project bootstrapper
- ✅ **hardhat-deploy plugin** - Proper deployment management
- ✅ **npx hardhat lz:oapp:wire** - Official wiring command
- ✅ **MintBurnOFTAdapter example** - Official mint/burn pattern

## Official LayerZero Documentation

Based on LayerZero's official docs, here's the proper workflow:

### 1. MintBurnOFTAdapter (For Stablecoins)

**Official Command:**
```bash
LZ_ENABLE_MINTBURN_EXAMPLE=1 npx create-lz-oapp@latest --example mint-burn-oft-adapter
```

This generates:
- Proper MintBurnOFTAdapter contract
- ERC20Mintable token example
- Deployment scripts using hardhat-deploy
- Pre-configured layerzero.config.ts
- Cross-chain unit tests

**Reference:** https://docs.layerzero.network/v2/developers/evm/oft/quickstart

### 2. Official Deployment Process

**Step 1: Deploy Contracts**
```bash
# Deploy to Sepolia
npx hardhat deploy --network sepolia

# Deploy to Base Sepolia
npx hardhat deploy --network base-sepolia
```

Uses `hardhat-deploy` plugin with proper deployment scripts.

**Step 2: Configure Pathways**
```bash
# Wire contracts using official CLI
npx hardhat lz:oapp:wire --oapp-config layerzero.config.ts
```

This automatically:
- Configures DVN and Executor
- Sets up peers between chains
- Applies enforced options
- Verifies configuration

**Reference:** https://docs.layerzero.network/v2/get-started/create-lz-oapp/deploying

### 3. Configuration File Format

Your [layerzero.config.ts](layerzero.config.ts) is already in the correct format! ✅

LayerZero's official format:
```typescript
import { EndpointId } from '@layerzerolabs/lz-definitions'

const sepoliaContract = {
    eid: EndpointId.SEPOLIA_V2_TESTNET,
    contractName: 'MyOFT',
}

const baseSepoliaContract = {
    eid: EndpointId.BASESEP_V2_TESTNET,
    contractName: 'MyOFT',
}

export default {
    contracts: [
        { contract: sepoliaContract },
        { contract: baseSepoliaContract },
    ],
    connections: [
        {
            from: sepoliaContract,
            to: baseSepoliaContract,
            config: {
                sendConfig: {
                    executorConfig: { ... },
                    ulnConfig: { ... }
                }
            }
        }
    ]
}
```

## Recommended Migration Path

### Option A: Start Fresh with Official Template (Recommended)

**1. Generate Official MintBurnOFTAdapter Project:**
```bash
cd /Users/eneaexhenry/fintech-lab/prototypes/
LZ_ENABLE_MINTBURN_EXAMPLE=1 npx create-lz-oapp@latest --example mint-burn-oft-adapter
# Name it: layerzero-oft-mintburn
```

**2. Adapt USDSM Token Integration:**
- Use generated MintBurnOFTAdapter contract
- Modify to work with USDSM's `mint(to, amount, id)` interface
- Deploy ElevatedMinterBurner as the adapter

**3. Deploy Using Official Tooling:**
```bash
cd layerzero-oft-mintburn
npx hardhat deploy --network sepolia
npx hardhat deploy --network base-sepolia
npx hardhat lz:oapp:wire --oapp-config layerzero.config.ts
```

### Option B: Adapt Current Project to Use Official Tooling

**1. Install hardhat-deploy:**
```bash
npm install --save-dev hardhat-deploy @types/hardhat-deploy
```

**2. Create Deploy Scripts:**
```javascript
// deploy/001_deploy_mint_burn_adapter.ts
module.exports = async ({ getNamedAccounts, deployments, network }) => {
  const { deploy } = deployments;
  const { deployer } = await getNamedAccounts();

  // Deploy ElevatedMinterBurner
  const minterBurner = await deploy('ElevatedMinterBurner', {
    from: deployer,
    args: [USDSM_TOKEN_ADDRESS],
    log: true,
  });

  // Deploy MintBurnOFTAdapter
  await deploy('ProtoCoinEEMintBurnAdapter', {
    from: deployer,
    args: [
      USDSM_TOKEN_ADDRESS,
      minterBurner.address,
      LZ_ENDPOINT,
      deployer
    ],
    log: true,
  });
};
```

**3. Configure hardhat.config.js:**
```javascript
require("hardhat-deploy");
require("hardhat-deploy-ethers");

module.exports = {
  namedAccounts: {
    deployer: 0,
  },
  // ... rest of config
};
```

**4. Use Official Wiring (won't work due to zksync conflict):**
Since `@layerzerolabs/toolbox-hardhat` has dependency conflicts, we need to either:
- Fix the zksync-web3 dependency issue
- Use manual configuration (current approach)
- Wait for LayerZero to update their dependencies

## What Works vs What Doesn't

### ✅ Working with Official Patterns
- layerzero.config.ts format ✅
- Contract structure (OFT, MintBurnOFTAdapter) ✅
- Configuration parameters ✅
- Endpoint IDs and chain setup ✅

### ❌ Blocked by Dependency Issues
- `@layerzerolabs/toolbox-hardhat` - zksync-web3 conflict
- `npx hardhat lz:oapp:wire` command
- Automatic DVN/Executor configuration

### 🔧 Our Workaround (Current Approach)
Since the official tooling has dependency conflicts, we're using:
- Manual deployment scripts ✅
- Direct contract interaction for configuration ✅
- Custom wiring scripts ✅

This achieves the same result as the official CLI.

## Example: Official MintBurnOFTAdapter Reference

Let me fetch the official example for reference:

```bash
# View official example structure
LZ_ENABLE_MINTBURN_EXAMPLE=1 npx create-lz-oapp@latest --example mint-burn-oft-adapter

# Generated structure:
mint-burn-oft-adapter/
├── contracts/
│   ├── MintBurnOFTAdapter.sol      # Official adapter
│   ├── ERC20Mintable.sol           # Example token
│   └── interfaces/
├── deploy/                         # hardhat-deploy scripts
├── layerzero.config.ts            # Official config format
├── hardhat.config.ts              # Configured for LZ
└── package.json                   # All deps included
```

## Next Steps

### Immediate (Use Official Example as Reference)
1. Generate official MintBurnOFTAdapter example in a separate directory
2. Compare official implementation with our current approach
3. Adopt official contract patterns
4. Use official deployment structure

### Long-term (After Dependency Fix)
1. Wait for LayerZero to fix zksync-web3 dependency
2. Enable `@layerzerolabs/toolbox-hardhat`
3. Use `npx hardhat lz:oapp:wire` for configuration
4. Fully adopt official CLI workflow

## Commands to Try

```bash
# Generate official example for reference
cd /Users/eneaexhenry/fintech-lab/prototypes/
LZ_ENABLE_MINTBURN_EXAMPLE=1 npx create-lz-oapp@latest

# Study the generated code
cd <generated-project-name>
cat contracts/MintBurnOFTAdapter.sol
cat layerzero.config.ts
cat deploy/*.ts

# Compare with our implementation
diff contracts/MintBurnOFTAdapter.sol \
     ../layerzero-oft-poc/contracts/layerzero/ProtoCoinEEMintBurnAdapter.sol
```

## Resources

- **Official CLI Guide:** https://docs.layerzero.network/v2/tools/create-lz-oapp-cli/guide
- **OFT Quickstart:** https://docs.layerzero.network/v2/developers/evm/oft/quickstart
- **MintBurn Example:** https://github.com/LayerZero-Labs/devtools/tree/main/examples/oft
- **Configuration Guide:** https://docs.layerzero.network/v2/get-started/create-lz-oapp/configuring-pathways
- **Deployment Guide:** https://docs.layerzero.network/v2/get-started/create-lz-oapp/deploying

## Conclusion

**Current Status:** We're following LayerZero patterns but using manual scripts due to dependency conflicts.

**Recommendation:** Generate the official MintBurnOFTAdapter example as a reference, then adapt our current contracts to match their implementation patterns while keeping our manual deployment approach until the dependency issue is resolved.
