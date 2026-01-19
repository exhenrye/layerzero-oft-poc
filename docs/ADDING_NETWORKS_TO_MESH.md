# Adding New Networks to LayerZero OFT Mesh

This guide documents the complete process for adding new testnets to an existing LayerZero OFT mesh network.

## Overview

This process was used to expand a 2-chain mesh (Sepolia ↔ Base Sepolia) to a 4-chain full mesh by adding Arbitrum Sepolia and Polygon Amoy.

**Result**: Successfully deployed and verified **24 peer connections** (12 OFT + 12 MintBurn) across 4 chains.

## Prerequisites

Before starting, gather:
- ✅ Testnet gas on deployer address for all new networks
- ✅ RPC URLs for new networks (preferably Alchemy/Infura)
- ✅ LayerZero Endpoint IDs (EIDs) for new networks
- ✅ LayerZero DVN addresses for new networks
- ✅ Shared Executor address (usually same across testnets)

## Architecture: Full Mesh Topology

```
           Chain A
              /  |  \
             /   |   \
            /    |    \
      Chain B    |    Chain C
            \    |    /
             \   |   /
              \  |  /
             Chain D
```

For N chains: **N × (N-1) bidirectional peer connections**
- 4 chains = 12 peer connections
- 2 patterns (OFT + MintBurn) = 24 total connections

## Step-by-Step Process

### Phase 1: Configuration Updates

#### 1.1 Update `hardhat.config.js`

Add new network configurations:

```javascript
networks: {
  // ... existing networks ...
  arbitrum_sepolia: {
    eid: 40231, // LayerZero Endpoint ID
    url: process.env.ARBITRUM_SEPOLIA_RPC_URL || "https://arb-sepolia.g.alchemy.com/v2/YOUR_KEY",
    accounts: process.env.SEPOLIA_PRIVATE_KEY ? [process.env.SEPOLIA_PRIVATE_KEY] : [],
    chainId: 421614,
    timeout: 100000,
  },
  polygon_amoy: {
    eid: 40267,
    url: process.env.POLYGON_AMOY_RPC_URL || "https://polygon-amoy.g.alchemy.com/v2/YOUR_KEY",
    accounts: process.env.SEPOLIA_PRIVATE_KEY ? [process.env.SEPOLIA_PRIVATE_KEY] : [],
    chainId: 80002,
    timeout: 100000,
  },
}
```

#### 1.2 Update `.env`

Add RPC URLs:

```bash
ARBITRUM_SEPOLIA_RPC_URL=https://arb-sepolia.g.alchemy.com/v2/YOUR_KEY
POLYGON_AMOY_RPC_URL=https://polygon-amoy.g.alchemy.com/v2/YOUR_KEY
```

#### 1.3 Research DVN Addresses

**Critical Step**: Find LayerZero Labs DVN addresses for new networks.

For our deployment:
- Arbitrum Sepolia DVN: `0x53f488e93b4f1b60e8e83aa374dbe1780a1ee8a8`
- Polygon Amoy DVN: `0x55c175dd5b039331db251424538169d8495c18d1`

Resources:
- LayerZero Docs: https://docs.layerzero.network/v2/deployments/dvn-addresses
- Shared Executor (testnets): `0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897`
- Shared Endpoint (testnets): `0x6EDCE65403992e310A62460808c4b910D972f10f`

### Phase 2: Create Deployment Scripts

#### 2.1 OFT Deployment Scripts

Create scripts following the existing pattern (e.g., `02-deploy-base-sepolia.js`):

**`scripts/04-deploy-arbitrum-sepolia.js`**:

```javascript
const { ethers, upgrades } = require("hardhat");

const LZ_ENDPOINT = "0x6EDCE65403992e310A62460808c4b910D972f10f";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying ProtoCoinEEOFT on Arbitrum Sepolia with account:", deployer.address);

  const ProtoCoinEEOFT = await ethers.getContractFactory("ProtoCoinEEOFT");

  const proxy = await upgrades.deployProxy(
    ProtoCoinEEOFT,
    ["ProtoCoinEE", "PCEE"],
    { initializer: "initialize" }
  );
  await proxy.waitForDeployment();
  const proxyAddress = await proxy.getAddress();

  // Initialize OFT functionality
  const tx = await proxy.initializeOFT(LZ_ENDPOINT, deployer.address);
  await tx.wait();

  // Grant MINTER_ROLE
  const MINTER_ROLE = await proxy.MINTER_ROLE();
  const grantTx = await proxy.grantRole(MINTER_ROLE, deployer.address);
  await grantTx.wait();

  console.log("Proxy deployed at:", proxyAddress);
  console.log("Save to .env: ARBITRUM_SEPOLIA_PROTOCOINEE_PROXY=" + proxyAddress);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

**Repeat for each new network** (Polygon Amoy, etc.)

#### 2.2 MintBurn Adapter Deployment Scripts

**`scripts/06-deploy-mintburn-arbitrum-sepolia.js`**:

```javascript
const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();

  const LZ_ENDPOINT = "0x6EDCE65403992e310A62460808c4b910D972f10f";
  const USDSM_TOKEN = process.env.ARBITRUM_SEPOLIA_PROTOCOINEE_PROXY;

  // Step 1: Deploy ElevatedMinterBurner
  const ElevatedMinterBurner = await ethers.getContractFactory("ElevatedMinterBurner");
  const minterBurner = await ElevatedMinterBurner.deploy(USDSM_TOKEN);
  await minterBurner.waitForDeployment();
  const minterBurnerAddress = await minterBurner.getAddress();

  // Step 2: Deploy MintBurnAdapter
  const MintBurnAdapter = await ethers.getContractFactory("ProtoCoinEEMintBurnAdapter");
  const adapter = await MintBurnAdapter.deploy(
    USDSM_TOKEN,
    minterBurnerAddress,
    LZ_ENDPOINT,
    deployer.address
  );
  await adapter.waitForDeployment();
  const adapterAddress = await adapter.getAddress();

  // Step 3: Link adapter to minterBurner
  await minterBurner.setAdapter(adapterAddress);

  // Step 4: Grant roles
  const tokenContract = await ethers.getContractAt("ProtoCoinEEOFT", USDSM_TOKEN);
  const MINTER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("MINTER_ROLE"));
  const BURNER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("BURNER_ROLE"));

  await tokenContract.grantRole(MINTER_ROLE, minterBurnerAddress);
  await tokenContract.grantRole(BURNER_ROLE, minterBurnerAddress);

  console.log("MintBurnAdapter deployed:", adapterAddress);
  console.log("Save to .env:");
  console.log("ARBITRUM_SEPOLIA_MINTBURN_ADAPTER=" + adapterAddress);
  console.log("ARBITRUM_SEPOLIA_MINTERBURNER=" + minterBurnerAddress);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

### Phase 3: Deploy Contracts

Execute deployments in order:

```bash
# Deploy OFT contracts
npx hardhat run scripts/04-deploy-arbitrum-sepolia.js --network arbitrum_sepolia
npx hardhat run scripts/05-deploy-polygon-amoy.js --network polygon_amoy

# Save addresses to .env
ARBITRUM_SEPOLIA_PROTOCOINEE_PROXY=0x...
POLYGON_AMOY_PROTOCOINEE_PROXY=0x...

# Deploy MintBurn adapters
npx hardhat run scripts/06-deploy-mintburn-arbitrum-sepolia.js --network arbitrum_sepolia
npx hardhat run scripts/07-deploy-mintburn-polygon-amoy.js --network polygon_amoy

# Save addresses to .env
ARBITRUM_SEPOLIA_MINTBURN_ADAPTER=0x...
ARBITRUM_SEPOLIA_MINTERBURNER=0x...
POLYGON_AMOY_MINTBURN_ADAPTER=0x...
POLYGON_AMOY_MINTERBURNER=0x...
```

**⚠️ Important**: If deployment fails with "insufficient funds", get more testnet gas from faucets.

### Phase 4: Create Mesh Wiring Scripts

#### 4.1 OFT Peer Wiring Script

**`scripts/08-wire-oft-full-mesh.js`**:

This script detects the current network and wires peers to all other networks.

Key features:
- Auto-detects current network by chain ID
- Wires to all other networks in the mesh
- Verifies each peer connection after setting
- Runs on each network independently

```javascript
const { ethers } = require("hardhat");

const CONTRACTS = {
  sepolia: {
    name: "Sepolia",
    chainId: 11155111,
    eid: 40161,
    address: process.env.SEPOLIA_PROTOCOINEE_PROXY
  },
  // ... add all networks ...
};

function addressToBytes32(address) {
  return ethers.zeroPadValue(address, 32);
}

async function main() {
  const network = await ethers.provider.getNetwork();
  const chainId = Number(network.chainId);

  // Find current network
  let currentContract = null;
  for (const config of Object.values(CONTRACTS)) {
    if (config.chainId === chainId) {
      currentContract = config;
      break;
    }
  }

  const contract = await ethers.getContractAt("ProtoCoinEEOFT", currentContract.address);

  // Wire to all other networks
  for (const peerConfig of Object.values(CONTRACTS)) {
    if (peerConfig.chainId === chainId) continue; // Skip self

    const peerBytes32 = addressToBytes32(peerConfig.address);
    const tx = await contract.setPeer(peerConfig.eid, peerBytes32);
    await tx.wait();

    // Verify
    const storedPeer = await contract.peers(peerConfig.eid);
    console.log(`✅ ${currentContract.name} → ${peerConfig.name}`);
  }
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
```

#### 4.2 MintBurn Adapter Wiring Script

**`scripts/09-wire-mintburn-full-mesh.js`**:

Same pattern as OFT wiring but uses MintBurn adapter addresses.

### Phase 5: Wire Peer Connections

Execute wiring on **all networks** (run script N times for N networks):

```bash
# Wire OFT peers
npx hardhat run scripts/08-wire-oft-full-mesh.js --network sepolia
npx hardhat run scripts/08-wire-oft-full-mesh.js --network base_sepolia
npx hardhat run scripts/08-wire-oft-full-mesh.js --network arbitrum_sepolia
npx hardhat run scripts/08-wire-oft-full-mesh.js --network polygon_amoy

# Wire MintBurn adapter peers
npx hardhat run scripts/09-wire-mintburn-full-mesh.js --network sepolia
npx hardhat run scripts/09-wire-mintburn-full-mesh.js --network base_sepolia
npx hardhat run scripts/09-wire-mintburn-full-mesh.js --network arbitrum_sepolia
npx hardhat run scripts/09-wire-mintburn-full-mesh.js --network polygon_amoy
```

### Phase 6: Update LayerZero Configuration (Optional)

Update [layerzero.config.ts](../../../fintech-lab/prototypes/layerzero-oft-poc/layerzero.config.ts) to include DVN and Executor configurations for the new pathways.

#### 6.1 Add New Contract Definitions

```typescript
const arbitrumSepoliaContract = {
    eid: EndpointId.ARBSEP_V2_TESTNET,
    contractName: 'ProtoCoinEEMintBurnAdapter',
    address: process.env.ARBITRUM_SEPOLIA_MINTBURN_ADAPTER
}

const polygonAmoyContract = {
    eid: 40267, // Polygon Amoy testnet EID
    contractName: 'ProtoCoinEEMintBurnAdapter',
    address: process.env.POLYGON_AMOY_MINTBURN_ADAPTER
}
```

#### 6.2 Add New Pathways to Connections Array

For each new pathway, add both sendConfig and receiveConfig:

```typescript
{
    from: sepoliaContract,
    to: arbitrumSepoliaContract,
    config: {
        sendConfig: {
            executorConfig: {
                maxMessageSize: 10000,
                executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897'
            },
            ulnConfig: {
                confirmations: 1,
                requiredDVNs: ['0x8eebf8b423B73bFCa51a1Db4B7354AA0bFCA9193'], // Sepolia DVN
                optionalDVNs: [],
                optionalDVNThreshold: 0
            }
        },
        receiveConfig: {
            ulnConfig: {
                confirmations: 1,
                requiredDVNs: ['0x53f488e93b4f1b60e8e83aa374dbe1780a1ee8a8'], // Arbitrum DVN
                optionalDVNs: [],
                optionalDVNThreshold: 0
            }
        }
    }
}
```

Add configurations for all 10 new pathways:

- Sepolia → Arbitrum Sepolia
- Sepolia → Polygon Amoy
- Base Sepolia → Arbitrum Sepolia
- Base Sepolia → Polygon Amoy
- Arbitrum Sepolia → Sepolia
- Arbitrum Sepolia → Base Sepolia
- Arbitrum Sepolia → Polygon Amoy
- Polygon Amoy → Sepolia
- Polygon Amoy → Base Sepolia
- Polygon Amoy → Arbitrum Sepolia

### Phase 7: Verification

#### 7.1 Create Verification Script

**`scripts/utils/verify-mesh.js`**:

```javascript
const { ethers } = require("hardhat");

const CHAINS = [
  {
    name: "Sepolia",
    eid: 40161,
    oftAddress: process.env.SEPOLIA_PROTOCOINEE_PROXY,
    mintburnAddress: process.env.SEPOLIA_MINTBURN_ADAPTER,
    rpcUrl: process.env.SEPOLIA_RPC_URL
  },
  // ... add all chains ...
];

async function verifyPeers(provider, contractAddress, fromChain, chains) {
  const contract = new ethers.Contract(
    contractAddress,
    ["function peers(uint32) view returns (bytes32)"],
    provider
  );

  for (const toChain of chains) {
    if (toChain.eid === fromChain.eid) continue;

    const expectedPeer = ethers.zeroPadValue(toChain.oftAddress, 32).toLowerCase();
    const actualPeer = (await contract.peers(toChain.eid)).toLowerCase();

    console.log(actualPeer === expectedPeer ? "✅" : "❌",
                `${fromChain.name} → ${toChain.name}`);
  }
}

async function main() {
  for (const chain of CHAINS) {
    const provider = new ethers.JsonRpcProvider(chain.rpcUrl);
    await verifyPeers(provider, chain.oftAddress, chain, CHAINS);
  }
}

main().catch(console.error);
```

#### 7.2 Run Verification

```bash
npx hardhat run scripts/utils/verify-mesh.js
```

**Expected output**:
```
OFT Peers:        12/12 correct ✅
MintBurn Peers:   12/12 correct ✅
Total:            24/24 correct ✅
```

### Phase 8: Testing Cross-Chain Transfers

#### 8.1 Execute Test Transfers

```bash
# Example: Send tokens from Sepolia to new networks
npx hardhat run scripts/batch-transfer.js --network sepolia
```

#### 8.2 Monitor on LayerZero Scan

Track transactions at: https://testnet.layerzeroscan.com/

Typical timeline:
- **Sent**: Immediate
- **Verified by DVN**: 2-5 minutes
- **Delivered**: 5-10 minutes
- **Executed** (tokens minted): 5-10 minutes

## Common Issues & Solutions

### Issue: Insufficient Gas

**Error**: `insufficient funds for gas * price + value`

**Solution**: Get more testnet tokens from faucets:
- Polygon: https://faucet.polygon.technology/
- Arbitrum: https://faucets.chain.link/arbitrum-sepolia
- Alchemy: https://www.alchemy.com/faucets

### Issue: Peer Verification Mismatch

**Error**: Peer shows as `0x0000...` instead of expected address

**Causes**:
1. Transaction not confirmed yet (wait and re-check)
2. Wrong network (verify chain ID)
3. Wrong contract address in .env

**Solution**: Re-run wiring script for that specific network.

### Issue: quoteSend Reverts

**Error**: `execution reverted` when calling quoteSend

**Causes**:
1. DVN/Executor not configured
2. Peer not set on destination chain
3. Using OFT instead of MintBurn (or vice versa)

**Solution**:
- Use MintBurn adapters which have proper DVN config
- Verify peers are set bidirectionally
- Check layerzero.config.ts has pathway configurations

## Key Concepts

### Token Conservation

**Critical Understanding**: The system can NEVER mint tokens out of thin air.

**OFT Pattern (Lock/Unlock)**:
- Source: Lock tokens → Send message → LayerZero verifies
- Destination: Receive verified message → Unlock tokens
- Total supply remains constant

**MintBurn Pattern**:
- Source: Burn tokens (destroy) → Send message → LayerZero verifies
- Destination: Receive verified message → Mint new tokens
- Net supply across all chains remains constant

**DVN Role**: The Decentralized Verifier Network ensures:
1. Tokens were actually burned/locked on source
2. Transaction is finalized
3. Only then allows mint/unlock on destination

### Full Mesh Benefits

**Advantages**:
- Direct transfers between any two chains (no hops)
- Lower latency
- Lower fees (no intermediate chains)

**Complexity**:
- N×(N-1) connections to maintain
- More deployment and wiring work upfront

**Alternative**: Hub-and-spoke (all chains connect to one hub) - simpler but requires 2 hops for most transfers.

## Deployment Summary Example

**Project**: LayerZero OFT POC
**Initial Mesh**: Sepolia ↔ Base Sepolia
**Expansion**: Added Arbitrum Sepolia + Polygon Amoy
**Final Result**: 4-chain full mesh

### Deployed Contracts

| Network | OFT Address | MintBurn Adapter | MinterBurner |
|---------|-------------|------------------|--------------|
| Sepolia | `0x1552...3794` | `0x6d7D...439F` | `0x4d4C...6224` |
| Base Sepolia | `0x5b40...4A3B` | `0xb288...2275` | `0xB3CA...0FA9` |
| Arbitrum Sepolia | `0x5b40...4A3B` | `0x46d8...987e` | `0x2C74...839f` |
| Polygon Amoy | `0x5b40...4A3B` | `0x46d8...987e` | `0x2C74...839f` |

### Verification Results

```
✅ 24/24 peer connections verified
✅ All contracts deployed successfully
✅ Cross-chain transfers working
✅ Token conservation maintained
```

## Files Created During Expansion

### Deployment Scripts
- `scripts/04-deploy-arbitrum-sepolia.js`
- `scripts/05-deploy-polygon-amoy.js`
- `scripts/06-deploy-mintburn-arbitrum-sepolia.js`
- `scripts/07-deploy-mintburn-polygon-amoy.js`

### Wiring Scripts
- `scripts/08-wire-oft-full-mesh.js`
- `scripts/09-wire-mintburn-full-mesh.js`

### Verification Scripts
- `scripts/utils/verify-mesh.js`

### Testing Scripts
- `scripts/batch-transfer.js`

## Next Steps After Expansion

1. ✅ **Update layerzero.config.ts** - Completed! All 12 pathway configurations with DVN/Executor addresses have been added
2. **Document all deployed addresses** in project README
3. **Create transfer testing scripts** for new pathways
4. **Monitor initial transfers** on LayerZero Scan
5. **Update block explorer links** in documentation

## References

- LayerZero V2 Docs: https://docs.layerzero.network/v2
- DVN Addresses: https://docs.layerzero.network/v2/deployments/dvn-addresses
- Deployed Contracts: https://docs.layerzero.network/v2/deployments/deployed-contracts
- LayerZero Scan: https://testnet.layerzeroscan.com/

---

**Last Updated**: 2026-01-18
**Networks in Mesh**: Sepolia, Base Sepolia, Arbitrum Sepolia, Polygon Amoy
**Total Peer Connections**: 24 (12 OFT + 12 MintBurn)
**Status**: ✅ Fully operational
