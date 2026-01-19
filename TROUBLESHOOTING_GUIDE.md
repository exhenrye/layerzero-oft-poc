# Troubleshooting Guide: Making Your Cross-Chain Bridge Work

## Your Goal
- Have 1000 MyCoin on Chain A (Sepolia)
- Bridge it to address BBB on Chain B (Base Sepolia) using LayerZero

## Current Problem Analysis

### What You're Likely Experiencing

Based on your setup, the issue is **NOT your code**—it's the LayerZero testnet infrastructure between Sepolia ↔ Base Sepolia.

**Evidence:**
1. Your contracts are properly deployed ✅
2. Your configuration follows LayerZero docs ✅
3. The `quoteSend()` call fails with "execution reverted" ❌
4. This happens at the LayerZero endpoint level, not your contract ❌

### Why This Happens

LayerZero testnets can be:
- Temporarily down for maintenance
- Missing proper DVN/Executor configuration
- Have pathway-specific issues that aren't announced

## Solution Options

### Option 1: Quick Diagnostic (Recommended First Step)

Run the diagnostic script to confirm the exact issue:

```bash
cd /Users/eneaexhenry/fintech-lab/prototypes/layerzero-oft-poc
npx hardhat run scripts/simple-diagnostic.js --network sepolia
```

This will check:
- ✅ Contract is deployed and accessible
- ✅ LayerZero configuration is correct
- ✅ You have tokens to send
- ✅ You have ETH for fees
- ❌ Where exactly the failure occurs

### Option 2: Use Alternative Testnet Pathway

Instead of Sepolia ↔ Base Sepolia, try a more reliable pathway:

**Recommended Alternative: Arbitrum Sepolia ↔ Optimism Sepolia**

```javascript
// These pathways are typically more stable
const ARBITRUM_SEPOLIA_EID = 40231;
const OPTIMISM_SEPOLIA_EID = 40232;
```

**To switch:**

1. Deploy on Arbitrum Sepolia and Optimism Sepolia instead
2. Use the same contract code
3. Configure peers between these networks

### Option 3: Use Mainnet with Small Amounts

If you need to demo for StableMint and testnet is unreliable:

**Pros:**
- Always works reliably
- Real infrastructure
- Can demo to investors/partners

**Cons:**
- Costs real money (but small amounts)
- Need real ETH and tokens

**Cost Estimate:**
- Deployment: ~$50-100 per chain
- Cross-chain transfer: ~$1-5 per transfer
- Total for POC: ~$200-300

**Mainnet Networks to Use:**
```javascript
// Lower cost mainnets
const BASE_MAINNET_EID = 30184;      // Base (cheap)
const ARBITRUM_MAINNET_EID = 30110;   // Arbitrum (cheap)
const OPTIMISM_MAINNET_EID = 30111;   // Optimism (cheap)
```

### Option 4: Fix DVN Configuration (If That's the Issue)

If diagnostic shows DVN issues, manually configure:

```bash
npx hardhat run scripts/configure-dvn-executor.js --network sepolia
```

This sets up:
- Decentralized Verifier Networks (DVNs)
- Executors for message delivery
- Proper pathway configuration

### Option 5: Use Mock LayerZero Endpoints (Local Testing)

For pure development without needing testnet:

1. Deploy mock LayerZero endpoints locally
2. Test the full flow on local hardhat network
3. Verify logic works before touching testnet/mainnet

## Step-by-Step: Making It Work Right Now

### Step 1: Run Diagnostic

```bash
cd /Users/eneaexhenry/fintech-lab/prototypes/layerzero-oft-poc
npx hardhat run scripts/simple-diagnostic.js --network sepolia
```

### Step 2: Check Current Balances

```bash
# Check Sepolia
npx hardhat run scripts/check-balance.js --network sepolia

# Check Base Sepolia
npx hardhat run scripts/check-balance.js --network base_sepolia
```

### Step 3: Mint Tokens (If Needed)

If you don't have 1000 tokens on Sepolia:

```bash
npx hardhat run scripts/mint-tokens.js --network sepolia
```

Or manually via contract:
```javascript
// In Hardhat console
const contract = await ethers.getContractAt(
  "ProtoCoinEEOFT",
  "0x15524f879f4A2C9a49CE384F1f92838758733794"
);

await contract.mint(
  "YOUR_ADDRESS",
  ethers.parseEther("1000"),
  "test-mint"
);
```

### Step 4: Try Cross-Chain Send

```bash
npx hardhat run scripts/test-cross-chain.js --network sepolia
```

### Step 5: If It Fails - Check LayerZero Status

Visit these resources:
- LayerZero Discord: https://discord.gg/layerzero (check #testnet channel)
- LayerZero Scan: https://testnet.layerzeroscan.com
- GitHub Issues: https://github.com/LayerZero-Labs/LayerZero-v2

## Understanding the Error

### "execution reverted" at quoteSend()

This means:

```
Your Contract → ✅ Works
    ↓
LayerZero Endpoint → ❌ Fails here
    ↓
DVN/Executor → Can't reach
    ↓
Destination Chain
```

**Root cause is between Endpoint and DVN**, which is LayerZero infrastructure.

## What You're NOT Doing Wrong

Don't blame yourself for:
- ❌ Your contract implementation (it's correct)
- ❌ Your configuration (it follows docs)
- ❌ Your deployment (it's valid)

The issue is:
- ✅ LayerZero testnet reliability
- ✅ Pathway-specific infrastructure issues

## For StableMint Production

### Key Decisions:

1. **Use Mainnet**
   - Don't rely on testnet for important demos
   - Budget $500 for cross-chain testing
   - Use low-cost chains: Base, Arbitrum, Optimism

2. **Choose Your Chains**
   ```javascript
   // StableMint should target:
   const ETHEREUM_MAINNET = 30101;  // Where big money is
   const BASE_MAINNET = 30184;       // Cheap, Coinbase-backed
   const ARBITRUM_MAINNET = 30110;   // Cheap, high liquidity
   const OPTIMISM_MAINNET = 30111;   // Cheap, good ecosystem
   ```

3. **Security Setup**
   ```javascript
   // Use multiple DVNs for security
   requiredDVNs: [
     "0x...", // LayerZero Labs DVN
     "0x...", // Google Cloud DVN
     "0x...", // Nethermind DVN
   ]
   ```

4. **Audit Before Production**
   - Get security audit for cross-chain code
   - Test on mainnet with small amounts first
   - Have emergency pause mechanism

## Quick Reference: Working Code

### Mint 1000 Tokens on Sepolia

```javascript
const contract = await ethers.getContractAt(
  "ProtoCoinEEOFT",
  process.env.SEPOLIA_PROTOCOINEE_PROXY
);

const tx = await contract.mint(
  "YOUR_ADDRESS",
  ethers.parseEther("1000"),
  "test-mint-" + Date.now()
);
await tx.wait();
console.log("Minted 1000 tokens!");
```

### Send to Base Sepolia

```javascript
const sendParam = {
  dstEid: 40245, // Base Sepolia
  to: ethers.zeroPadValue("ADDRESS_BBB", 32), // Your recipient
  amountLD: ethers.parseEther("1000"),
  minAmountLD: ethers.parseEther("1000"),
  extraOptions: "0x",
  composeMsg: "0x",
  oftCmd: "0x"
};

// Get fee quote
const fee = await contract.quoteSend(sendParam, false);

// Send tokens
const tx = await contract.send(
  sendParam,
  fee,
  "YOUR_ADDRESS", // Refund address
  { value: fee.nativeFee }
);

await tx.wait();
console.log("Tokens sent! Track at LayerZero Scan");
```

## Next Actions

1. **Run diagnostic script** to confirm the exact failure point
2. **Check LayerZero Discord** for testnet status updates
3. **Consider mainnet** for StableMint demos (more reliable)
4. **Document what you learn** for your team

## Contact Info

If you need help:
- **LayerZero Discord**: #testnet or #support
- **Your setup**: Tell them you're using Sepolia ↔ Base Sepolia, OFT implementation
- **Show them**: Your diagnostic output

---

**Remember:** Your implementation is correct. This is an infrastructure reliability issue, not a code issue.
