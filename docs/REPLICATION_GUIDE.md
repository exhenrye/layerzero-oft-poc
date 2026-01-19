# LayerZero OFT Mesh - Replication Guide

This guide explains how to replicate this LayerZero OFT mesh deployment, either for testing with existing contracts or deploying your own independent mesh.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Setup Steps](#setup-steps)
3. [Option A: Use Existing Mesh (Testing Only)](#option-a-use-existing-mesh-testing-only)
4. [Option B: Deploy Your Own Mesh (Full Replication)](#option-b-deploy-your-own-mesh-full-replication)
5. [Verification](#verification)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Tools

```bash
# Node.js (v18 or later)
node --version

# npm (comes with Node.js)
npm --version

# Git
git --version
```

### Required Accounts & Keys

1. **Wallet with Private Key**
   - Create a new wallet for testnet use (MetaMask, Rainbow, etc.)
   - Export the private key
   - **⚠️ NEVER use a mainnet wallet with real funds**

2. **Testnet Gas Tokens**
   - Sepolia ETH: https://www.alchemy.com/faucets/ethereum-sepolia
   - Base Sepolia ETH: https://www.alchemy.com/faucets/base-sepolia
   - Arbitrum Sepolia ETH: https://faucets.chain.link/arbitrum-sepolia
   - Polygon Amoy POL: https://faucet.polygon.technology/

   **Recommended amounts per network**: ~0.5 ETH/POL

3. **RPC Provider Account** (Alchemy or Infura)
   - Sign up at https://www.alchemy.com/ (free tier is sufficient)
   - Create apps for all 4 networks
   - Note down your API keys

---

## Setup Steps

### 1. Clone the Repository

```bash
git clone <repository-url>
cd layerzero-oft-poc
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env with your values
# See detailed instructions below
```

#### Editing `.env`

Open `.env` and fill in:

```bash
# Your wallet private key (0x... format)
SEPOLIA_PRIVATE_KEY=0xYOUR_PRIVATE_KEY_HERE

# Your Alchemy API keys
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY
BASE_SEPOLIA_RPC_URL=https://base-sepolia.g.alchemy.com/v2/YOUR_API_KEY
ARBITRUM_SEPOLIA_RPC_URL=https://arb-sepolia.g.alchemy.com/v2/YOUR_API_KEY
POLYGON_AMOY_RPC_URL=https://polygon-amoy.g.alchemy.com/v2/YOUR_API_KEY

# Contract addresses - leave blank for Option B (fresh deployment)
# Fill in existing addresses for Option A (see below)
```

### 4. Compile Contracts

```bash
npx hardhat compile
```

Expected output:
```
✨ Compiled 50 Solidity files successfully
```

---

## Option A: Use Existing Mesh (Testing Only)

Use this option if you want to test cross-chain transfers using the already-deployed contracts without deploying your own.

### What This Allows

- ✅ Send test transfers across the existing mesh
- ✅ Verify peer connections
- ✅ Monitor transactions on LayerZero Scan
- ❌ Cannot modify contract configurations
- ❌ Requires permission (MINTER_ROLE) from contract owner

### Setup for Option A

1. **Fill `.env` with existing contract addresses:**

```bash
# OFT Contracts
SEPOLIA_PROTOCOINEE_PROXY=0x15524f879f4A2C9a49CE384F1f92838758733794
BASE_SEPOLIA_PROTOCOINEE_PROXY=0x5b404eAeEdc91178a4BE0C464e81BA19E98e4A3B
ARBITRUM_SEPOLIA_PROTOCOINEE_PROXY=0x5b404eAeEdc91178a4BE0C464e81BA19E98e4A3B
POLYGON_AMOY_PROTOCOINEE_PROXY=0x5b404eAeEdc91178a4BE0C464e81BA19E98e4A3B

# MintBurn Adapters
SEPOLIA_MINTBURN_ADAPTER=0x6d7D99a7e719aB11f8AF2b69cc8DE68C1b31439F
BASE_SEPOLIA_MINTBURN_ADAPTER=0xb2886243dDb0D0f3322FA1164d0cc1690C732275
ARBITRUM_SEPOLIA_MINTBURN_ADAPTER=0x46d82E977CAB15e142FaAC9377D5098D63a4987e
POLYGON_AMOY_MINTBURN_ADAPTER=0x46d82E977CAB15e142FaAC9377D5098D63a4987e

# ElevatedMinterBurner Contracts
SEPOLIA_MINTERBURNER=0x4d4C14135960111227c8A84fC3A77f1805a66224
BASE_SEPOLIA_MINTERBURNER=0xB3CA07ecFcAdabf5C82aD210b1f8C59a7FE00FA9
ARBITRUM_SEPOLIA_MINTERBURNER=0x2C74bD3469559C7AF718962192707828741D839f
POLYGON_AMOY_MINTERBURNER=0x2C74bD3469559C7AF718962192707828741D839f
```

2. **Request MINTER_ROLE from contract owner**

Contact the deployer (Enea: 0x2B6D3bdFFFf573956c611a1Fc98c80548EE10f20) to grant MINTER_ROLE to your wallet address on Sepolia token contract.

3. **Verify mesh connections:**

```bash
npx hardhat run scripts/utils/verify-mesh.js
```

Expected output:
```
OFT Peers:        12/12 correct ✅
MintBurn Peers:   12/12 correct ✅
Total:            24/24 correct ✅
```

4. **Test a transfer:**

Create `scripts/my-test-transfer.js`:

```javascript
const { ethers } = require("hardhat");
const { Options } = require("@layerzerolabs/lz-v2-utilities");

async function main() {
  const [sender] = await ethers.getSigners();

  const adapter = await ethers.getContractAt(
    "ProtoCoinEEMintBurnAdapter",
    process.env.SEPOLIA_MINTBURN_ADAPTER
  );

  const token = await ethers.getContractAt(
    "IERC20",
    "0x15524f879f4A2C9a49CE384F1f92838758733794"
  );

  // Send 100 tokens from Sepolia to Base Sepolia
  const amountLD = ethers.parseEther("100");
  const dstEid = 40245; // Base Sepolia

  const sendParam = {
    dstEid,
    to: ethers.zeroPadValue(sender.address, 32),
    amountLD,
    minAmountLD: amountLD,
    extraOptions: Options.newOptions().addExecutorLzReceiveOption(200000, 0).toHex(),
    composeMsg: "0x",
    oftCmd: "0x"
  };

  // Check allowance and approve if needed
  const minterBurner = process.env.SEPOLIA_MINTERBURNER;
  const allowance = await token.allowance(sender.address, minterBurner);
  if (allowance < amountLD) {
    console.log("Approving MinterBurner...");
    await token.approve(minterBurner, amountLD);
  }

  // Get quote
  const feeQuote = await adapter.quoteSend(sendParam, false);
  console.log(`Fee: ${ethers.formatEther(feeQuote.nativeFee)} ETH`);

  // Send
  const tx = await adapter.send(
    sendParam,
    { nativeFee: feeQuote.nativeFee, lzTokenFee: 0 },
    sender.address,
    { value: feeQuote.nativeFee }
  );

  console.log(`Tx: ${tx.hash}`);
  console.log(`Track: https://testnet.layerzeroscan.com/tx/${tx.hash}`);
}

main().catch(console.error);
```

Run:
```bash
npx hardhat run scripts/my-test-transfer.js --network sepolia
```

---

## Option B: Deploy Your Own Mesh (Full Replication)

Use this option to deploy a completely independent mesh with your own contracts.

### What This Gives You

- ✅ Full control over all contracts
- ✅ Can modify configurations
- ✅ Learn the complete deployment process
- ✅ Independent testing environment
- ⚠️ Requires more testnet gas (~2 ETH/POL per network)

### Deployment Process

#### Phase 1: Deploy OFT Contracts

Deploy OFT contracts on all 4 networks:

```bash
# Deploy on each network
npx hardhat run scripts/04-deploy-arbitrum-sepolia.js --network arbitrum_sepolia
npx hardhat run scripts/05-deploy-polygon-amoy.js --network polygon_amoy

# Note: Sepolia and Base Sepolia may already exist in scripts/01-*.js
# Check scripts/ directory for existing deployment scripts
```

**After each deployment:**
1. Copy the printed contract address
2. Add to `.env` file under corresponding variable
3. Verify deployment with block explorer link

#### Phase 2: Deploy MintBurn Adapters

Deploy the MintBurn adapter architecture on all networks:

```bash
npx hardhat run scripts/06-deploy-mintburn-arbitrum-sepolia.js --network arbitrum_sepolia
npx hardhat run scripts/07-deploy-mintburn-polygon-amoy.js --network polygon_amoy

# For Sepolia and Base Sepolia, check scripts/02-*.js or scripts/03-*.js
```

**Each deployment creates 2 contracts:**
1. ElevatedMinterBurner (handles mint/burn operations)
2. ProtoCoinEEMintBurnAdapter (LayerZero interface)

Update `.env` with both addresses after each deployment.

#### Phase 3: Wire Peer Connections

Establish bidirectional trust between all chains:

**Wire OFT peers:**
```bash
npx hardhat run scripts/08-wire-oft-full-mesh.js --network sepolia
npx hardhat run scripts/08-wire-oft-full-mesh.js --network base_sepolia
npx hardhat run scripts/08-wire-oft-full-mesh.js --network arbitrum_sepolia
npx hardhat run scripts/08-wire-oft-full-mesh.js --network polygon_amoy
```

**Wire MintBurn adapter peers:**
```bash
npx hardhat run scripts/09-wire-mintburn-full-mesh.js --network sepolia
npx hardhat run scripts/09-wire-mintburn-full-mesh.js --network base_sepolia
npx hardhat run scripts/09-wire-mintburn-full-mesh.js --network arbitrum_sepolia
npx hardhat run scripts/09-wire-mintburn-full-mesh.js --network polygon_amoy
```

**Expected output for each:**
```
Wiring peers for [Network]...
✅ Sepolia → Base Sepolia
✅ Sepolia → Arbitrum Sepolia
✅ Sepolia → Polygon Amoy
Peer configuration complete!
```

#### Phase 4: Verify Mesh

Verify all 24 peer connections:

```bash
npx hardhat run scripts/utils/verify-mesh.js
```

**Expected output:**
```
Verifying OFT Peers...
✅ Sepolia → Base Sepolia
✅ Sepolia → Arbitrum Sepolia
✅ Sepolia → Polygon Amoy
... (12 total OFT connections)

Verifying MintBurn Peers...
✅ Sepolia → Base Sepolia (MintBurn)
... (12 total MintBurn connections)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Summary:
OFT Peers:        12/12 ✅
MintBurn Peers:   12/12 ✅
Total:            24/24 ✅
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

#### Phase 5: Test Transfers

Test cross-chain transfers with `scripts/batch-transfer.js`:

```bash
npx hardhat run scripts/batch-transfer.js --network sepolia
```

Monitor transactions on LayerZero Scan:
- https://testnet.layerzeroscan.com/

**Expected timeline:**
- Sent: Immediate
- DVN Verification: 2-5 minutes
- Delivered: 5-10 minutes
- Executed (tokens minted): 5-10 minutes

---

## Verification

### Check Deployed Addresses

Verify contracts on block explorers:

- **Sepolia**: https://sepolia.etherscan.io/address/YOUR_ADDRESS
- **Base Sepolia**: https://sepolia.basescan.org/address/YOUR_ADDRESS
- **Arbitrum Sepolia**: https://sepolia.arbiscan.io/address/YOUR_ADDRESS
- **Polygon Amoy**: https://amoy.polygonscan.com/address/YOUR_ADDRESS

### Check Peer Connections

Query peer configuration on-chain:

```javascript
// Example: Check Sepolia's peer for Base Sepolia
const oft = await ethers.getContractAt("ProtoCoinEEOFT", sepoliaAddress);
const peer = await oft.peers(40245); // Base Sepolia EID
console.log(peer); // Should match Base address in bytes32 format
```

### Check Token Balances

After transfers, verify balances on destination chains:

```bash
# On destination network
npx hardhat run scripts/check-balance.js --network base_sepolia
```

---

## Troubleshooting

### Issue: Insufficient Gas

**Error**: `insufficient funds for gas * price + value`

**Solution**: Get more testnet tokens from faucets listed in Prerequisites.

### Issue: RPC Connection Failed

**Error**: `could not detect network`

**Solution**:
- Verify Alchemy API key is correct
- Check RPC URL format in `.env`
- Try regenerating API key on Alchemy dashboard

### Issue: Peer Verification Fails

**Error**: Peer shows `0x0000...` instead of expected address

**Solution**:
- Wait 1-2 minutes for blockchain confirmation
- Re-run verification script
- Check that wiring script completed successfully (look for ✅ marks)

### Issue: quoteSend Reverts

**Error**: `execution reverted`

**Solution**:
1. Verify peer connections are set correctly
2. Check DVN/Executor configuration in [layerzero.config.ts](../../../fintech-lab/prototypes/layerzero-oft-poc/layerzero.config.ts)
3. Ensure you're using MintBurn adapter (not OFT) for transfers
4. Verify LayerZero Options are properly formatted

### Issue: Transfer Not Arriving

**Problem**: Tokens sent but not received on destination

**Solution**:
1. Check LayerZero Scan for transaction status
2. Look for "DVN Verification" step - may take 5-10 minutes
3. If stuck at "Sent", DVN configuration may be incorrect
4. Verify destination chain has enough gas for execution

### Issue: Contract Deployment Fails

**Error**: Various deployment errors

**Solution**:
- Ensure you have sufficient gas (~0.5 ETH/POL)
- Check network name matches hardhat.config.js
- Verify private key is correctly formatted (0x prefix)
- Confirm RPC URL is responding: `curl -X POST <RPC_URL> -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'`

---

## Network Information Reference

### Endpoint IDs (EIDs)

| Network | EID |
|---------|-----|
| Sepolia | 40161 |
| Base Sepolia | 40245 |
| Arbitrum Sepolia | 40231 |
| Polygon Amoy | 40267 |

### Chain IDs

| Network | Chain ID |
|---------|----------|
| Sepolia | 11155111 |
| Base Sepolia | 84532 |
| Arbitrum Sepolia | 421614 |
| Polygon Amoy | 80002 |

### LayerZero Testnet Infrastructure

| Component | Address |
|-----------|---------|
| Endpoint | `0x6EDCE65403992e310A62460808c4b910D972f10f` |
| Executor | `0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897` |
| Sepolia DVN | `0x8eebf8b423B73bFCa51a1Db4B7354AA0bFCA9193` |
| Base Sepolia DVN | `0xe1a12515f9ab2764b887bf60b923ca494ebbb2d6` |
| Arbitrum Sepolia DVN | `0x53f488e93b4f1b60e8e83aa374dbe1780a1ee8a8` |
| Polygon Amoy DVN | `0x55c175dd5b039331db251424538169d8495c18d1` |

---

## Additional Resources

- **Main Documentation**: [ADDING_NETWORKS_TO_MESH.md](./ADDING_NETWORKS_TO_MESH.md)
- **LayerZero V2 Docs**: https://docs.layerzero.network/v2
- **LayerZero Scan**: https://testnet.layerzeroscan.com/
- **DVN Documentation**: https://docs.layerzero.network/v2/deployments/dvn-addresses
- **Repository README**: [../README.md](../../../fintech-lab/prototypes/layerzero-oft-poc/README.md)

---

## Security Reminders

⚠️ **NEVER use mainnet private keys for testnet deployments**

⚠️ **NEVER commit `.env` file to version control**

⚠️ **ALWAYS verify contract addresses match expected deployments**

⚠️ **ALWAYS test with small amounts first**

---

**Questions or Issues?**

- Check existing deployment logs in `deployment-logs/`
- Review test scripts in `scripts/`
- Consult LayerZero documentation
- Open an issue in the repository

---

**Last Updated**: 2026-01-18
**Mesh Status**: ✅ Fully Operational (4 chains, 24 connections)
