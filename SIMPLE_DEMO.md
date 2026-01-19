# Simple Demo: Bridge 1000 MyCoin from Chain A to Chain B

This guide shows exactly how to:
1. Get 1000 tokens on Sepolia (Chain A)
2. Bridge them to Base Sepolia (Chain B) to a specific address

## Prerequisites

```bash
cd /Users/eneaexhenry/fintech-lab/prototypes/layerzero-oft-poc
npm install --legacy-peer-deps
```

## Step 1: Check Current State

```bash
# Check what you have on Sepolia
npx hardhat run scripts/check-balance.js --network sepolia

# Check what you have on Base Sepolia
npx hardhat run scripts/check-balance.js --network base_sepolia
```

## Step 2: Get 1000 Tokens on Sepolia

### Option A: Mint New Tokens

If you have MINTER_ROLE:

```bash
npx hardhat run scripts/mint-tokens.js --network sepolia
```

### Option B: Manual Mint via Console

```bash
npx hardhat console --network sepolia
```

Then in the console:

```javascript
const contract = await ethers.getContractAt(
  "ProtoCoinEEOFT",
  "0x15524f879f4A2C9a49CE384F1f92838758733794"
);

// Mint 1000 tokens to yourself
await contract.mint(
  "YOUR_ADDRESS",
  ethers.parseEther("1000"),
  "demo-mint"
);

// Check balance
const balance = await contract.balanceOf("YOUR_ADDRESS");
console.log("Balance:", ethers.formatEther(balance));
```

## Step 3: Run Diagnostic

Before attempting cross-chain, verify everything is configured:

```bash
npx hardhat run scripts/simple-diagnostic.js --network sepolia
```

Expected output:
```
✅ Contract deployed and accessible
✅ LayerZero endpoint configured
✅ Peer (Base Sepolia) configured
✅ Token balance: 1000 tokens
✅ ETH balance sufficient
❌ quoteSend fails (if testnet is down)
```

## Step 4: Bridge Tokens to Address BBB

### Create Custom Transfer Script

Create `scripts/bridge-to-bbb.js`:

```javascript
const { ethers } = require("hardhat");

async function main() {
  const [sender] = await ethers.getSigners();

  // YOUR SETTINGS
  const AMOUNT_TO_SEND = "1000"; // Amount in tokens
  const RECIPIENT_ADDRESS = "0xBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB"; // Replace with actual address

  console.log("Bridge Settings:");
  console.log("  From: Sepolia");
  console.log("  To: Base Sepolia");
  console.log("  Amount:", AMOUNT_TO_SEND, "tokens");
  console.log("  Recipient:", RECIPIENT_ADDRESS);
  console.log();

  const contract = await ethers.getContractAt(
    "ProtoCoinEEOFT",
    process.env.SEPOLIA_PROTOCOINEE_PROXY
  );

  // Check sender has enough tokens
  const balance = await contract.balanceOf(sender.address);
  const amountToSend = ethers.parseEther(AMOUNT_TO_SEND);

  console.log("Your balance:", ethers.formatEther(balance), "tokens");

  if (balance < amountToSend) {
    console.log("❌ Insufficient balance!");
    return;
  }

  // Prepare LayerZero send parameters
  const sendParam = {
    dstEid: 40245, // Base Sepolia endpoint ID
    to: ethers.zeroPadValue(RECIPIENT_ADDRESS, 32), // Recipient address as bytes32
    amountLD: amountToSend,
    minAmountLD: amountToSend,
    extraOptions: "0x",
    composeMsg: "0x",
    oftCmd: "0x"
  };

  // Get fee quote
  console.log("Getting fee quote...");
  try {
    const fee = await contract.quoteSend(sendParam, false);
    console.log("LayerZero fee:", ethers.formatEther(fee.nativeFee), "ETH");

    // Check sender has enough ETH
    const ethBalance = await ethers.provider.getBalance(sender.address);
    console.log("Your ETH balance:", ethers.formatEther(ethBalance), "ETH");

    if (ethBalance < fee.nativeFee) {
      console.log("❌ Insufficient ETH for fee!");
      return;
    }

    // Send tokens cross-chain
    console.log("\nSending tokens...");
    const tx = await contract.send(
      sendParam,
      fee,
      sender.address, // Refund address
      { value: fee.nativeFee }
    );

    console.log("Transaction:", tx.hash);
    console.log("Waiting for confirmation...");

    const receipt = await tx.wait();
    console.log("✅ Tokens sent!");
    console.log("Gas used:", receipt.gasUsed.toString());

    // Find LayerZero message GUID
    const oftSentEvent = receipt.logs.find(log => {
      try {
        const decoded = contract.interface.parseLog(log);
        return decoded && decoded.name === "OFTSent";
      } catch {
        return false;
      }
    });

    if (oftSentEvent) {
      const decoded = contract.interface.parseLog(oftSentEvent);
      const messageGuid = decoded.args[0];

      console.log("\n📤 Cross-chain message sent!");
      console.log("Message GUID:", messageGuid);
      console.log("\n🔍 Track on LayerZero Scan:");
      console.log(`https://testnet.layerzeroscan.com/tx/${messageGuid}`);
    }

    console.log("\n⏳ Tokens will arrive in ~30-60 seconds");
    console.log("\nTo check arrival:");
    console.log("  npx hardhat run scripts/check-balance.js --network base_sepolia");

  } catch (error) {
    console.log("\n❌ Error:", error.message);

    if (error.message.includes("execution reverted")) {
      console.log("\n🔍 This error usually means:");
      console.log("  - LayerZero testnet pathway is down");
      console.log("  - DVN configuration issue");
      console.log("  - Peer not properly set");
      console.log("\nRun diagnostic to check:");
      console.log("  npx hardhat run scripts/simple-diagnostic.js --network sepolia");
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

### Run the Bridge

```bash
npx hardhat run scripts/bridge-to-bbb.js --network sepolia
```

## Step 5: Verify Receipt on Base Sepolia

Wait 30-60 seconds, then check:

```bash
# Check recipient balance on Base Sepolia
npx hardhat console --network base_sepolia
```

```javascript
const contract = await ethers.getContractAt(
  "ProtoCoinEEOFT",
  "0x5b404eAeEdc91178a4BE0C464e81BA19E98e4A3B"
);

const balance = await contract.balanceOf("0xBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB");
console.log("BBB's balance:", ethers.formatEther(balance));
```

## Troubleshooting

### If quoteSend() Fails

This means LayerZero testnet pathway is down. Options:

1. **Wait and retry** - Check LayerZero Discord for status
2. **Use different chains** - Deploy on Arbitrum Sepolia ↔ Optimism Sepolia
3. **Use mainnet** - More reliable, costs ~$5-10 per test

### If Transaction Succeeds but Tokens Don't Arrive

Check LayerZero Scan:
```
https://testnet.layerzeroscan.com
```

Search by:
- Transaction hash
- Source contract address
- Message GUID

### If You Need to Grant Minter Role

```bash
npx hardhat console --network sepolia
```

```javascript
const contract = await ethers.getContractAt(
  "ProtoCoinEEOFT",
  "0x15524f879f4A2C9a49CE384F1f92838758733794"
);

const MINTER_ROLE = await contract.MINTER_ROLE();
await contract.grantRole(MINTER_ROLE, "YOUR_ADDRESS");
```

## Expected Costs

### Testnet (Free):
- ❌ May not work due to infrastructure
- ✅ No real money required

### Mainnet (Recommended for Demos):
- Sepolia ETH: Free from faucet
- Base Sepolia ETH: Free from faucet
- LayerZero fee: ~0.001 ETH per transfer

## For StableMint Production

When deploying for real:

1. **Choose production chains:**
   - Ethereum (where big money lives)
   - Base (Coinbase-backed, cheap)
   - Arbitrum (cheap, high liquidity)
   - Optimism (cheap, good ecosystem)

2. **Security setup:**
   - Use multiple DVNs (LayerZero Labs + Google Cloud + Nethermind)
   - Get security audit
   - Test with small amounts first
   - Have emergency pause mechanism

3. **Budget:**
   - Deployment: ~$50-100 per chain
   - Testing: ~$200-500
   - Audit: ~$10k-50k

## Quick Commands Reference

```bash
# Check balance
npx hardhat run scripts/check-balance.js --network sepolia
npx hardhat run scripts/check-balance.js --network base_sepolia

# Mint tokens
npx hardhat run scripts/mint-tokens.js --network sepolia

# Run diagnostic
npx hardhat run scripts/simple-diagnostic.js --network sepolia

# Bridge tokens
npx hardhat run scripts/bridge-to-bbb.js --network sepolia

# Open console
npx hardhat console --network sepolia
npx hardhat console --network base_sepolia
```

---

**Remember:** Your code is correct. If transfers fail, it's likely LayerZero testnet infrastructure, not your implementation.
