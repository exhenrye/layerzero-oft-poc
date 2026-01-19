# Cross-Chain Testing Guide

This guide shows how to test cross-chain token transfers using the CLI.

## Quick Start Commands

### Check Token Balances
```bash
# Check balance on Sepolia
npm run balance:sepolia

# Check balance on Base Sepolia
npm run balance:base
```

### Send Cross-Chain Transfers
```bash
# Send from Sepolia → Base Sepolia
npm run send:sepolia

# Send from Base Sepolia → Sepolia
npm run send:base
```

### Check Configuration
```bash
# Verify DVN/Executor config
npm run check:dvn:sepolia
npm run check:dvn:base
```

## Understanding Lock/Unlock vs Mint/Burn

### Current Setup: Lock/Unlock (OFT)
The deployed contracts use **OFT (Omnichain Fungible Token)** which:
- **Locks** tokens on the source chain
- **Unlocks** tokens on the destination chain
- Token supply remains constant across all chains
- Best for: Existing tokens that need cross-chain mobility

### Alternative: Mint/Burn (OFTAdapter)
For true mint/burn cross-chain functionality:
- **Burns** tokens on the source chain
- **Mints** tokens on the destination chain
- Token supply can vary per chain
- Best for: Stablecoins, wrapped tokens, native LayerZero tokens

## Step-by-Step Testing

### 1. Check Your Current Balance
```bash
npm run balance:sepolia
```

Expected output:
```
Sepolia Balance Check
============================================================
Contract: 0x15524f879f4A2C9a49CE384F1f92838758733794
User: 0x2B6D3bdFFFf573956c611a1Fc98c80548EE10f20

Balance: 100.0 USDSM
ETH Balance: 0.5 ETH
```

### 2. Send Cross-Chain Transfer
```bash
npm run send:sepolia
```

The script will:
1. Check your token balance
2. Quote the cross-chain fee
3. Wait 3 seconds for confirmation
4. Execute the transfer
5. Show LayerZero message details

Expected output:
```
Testing Cross-Chain Send (Lock/Unlock Pattern)
============================================================
Sender: 0x2B6D3bdFFFf573956c611a1Fc98c80548EE10f20
Source Network: Sepolia
Destination Network: Base Sepolia
Destination EID: 40245
============================================================

📋 Pre-transfer State:
Sender balance: 100.0 tokens

📋 Transfer Details:
Amount: 1.0 tokens
Recipient: 0x2B6D3bdFFFf573956c611a1Fc98c80548EE10f20

💰 Getting quote for cross-chain transfer...
Native fee: 0.0001 ETH
LZ token fee: 0

Sender ETH balance: 0.5 ETH

============================================================
Ready to send cross-chain transaction
============================================================
Send 1.0 tokens from Sepolia to Base Sepolia
Fee: 0.0001 ETH

Proceed with transaction? (Ctrl+C to cancel)

⏳ Sending cross-chain transaction...
Transaction hash: 0x...
Waiting for confirmation...
✅ Transaction confirmed!
Block: 10059500
Gas used: 245623

📋 Post-transfer State:
Sender balance: 99.0 tokens
Difference: 1.0 tokens locked

📦 LayerZero Message:
✅ OFTSent event detected
   guid: 0x...
   dstEid: 40245
   amountSentLD: 1.0

============================================================
🎉 Cross-chain send initiated successfully!
============================================================

Next steps:
1. Wait 5-10 minutes for LayerZero to deliver the message
2. Check LayerZero scan: https://testnet.layerzeroscan.com
3. Verify tokens arrived on destination:
   npm run balance:base
```

### 3. Monitor Message Delivery

**LayerZero Testnet Scan:**
https://testnet.layerzeroscan.com

Search by:
- Transaction hash
- Source address
- Destination address

### 4. Verify Tokens Arrived
After 5-10 minutes:
```bash
npm run balance:base
```

You should see your tokens on the destination chain:
```
Base Sepolia Balance Check
============================================================
Contract: 0x5b404eAeEdc91178a4BE0C464e81BA19E98e4A3B
User: 0x2B6D3bdFFFf573956c611a1Fc98c80548EE10f20

Balance: 1.0 USDSM
ETH Balance: 0.3 ETH
```

## Troubleshooting

### "Sender has no tokens"
You need to mint tokens first. The contracts are upgradeable ERC20 tokens with mint functionality.

### "Insufficient ETH for cross-chain fee"
Cross-chain transfers require ETH to pay LayerZero fees (typically 0.0001-0.001 ETH).

Get testnet ETH:
- Sepolia: https://sepoliafaucet.com
- Base Sepolia: https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet

### "LZ_MsgLib_TransferFailed"
The pathway isn't properly configured. Check configuration:
```bash
npm run check:dvn:sepolia
npm run check:dvn:base
```

### Tokens didn't arrive after 10 minutes
1. Check LayerZero scan for message status
2. Verify the transaction succeeded on source chain
3. Check if DVN/Executor are properly configured
4. LayerZero testnets can occasionally be slow

## Advanced: Custom Send Parameters

Edit [scripts/test-cross-chain-send.js](scripts/test-cross-chain-send.js) to customize:

```javascript
const sendParam = {
  dstEid: remoteEID,
  to: ethers.zeroPadValue(recipientAddress, 32), // Change recipient
  amountLD: ethers.parseEther("10"), // Change amount
  minAmountLD: ethers.parseEther("9.9"), // Min amount with slippage
  extraOptions: "0x", // Or specify gas options
  composeMsg: "0x",
  oftCmd: "0x"
};
```

### Gas Options (extraOptions)
```javascript
// Type 3: Set gas limit for destination execution
const options = ethers.solidityPacked(
  ["uint16", "uint16", "uint128", "uint128"],
  [3, 1, 200000, 0] // type 3, index 1, gas 200k, value 0
);

sendParam.extraOptions = options;
```

## Mint/Burn Setup (Future)

To switch from lock/unlock to mint/burn:

1. **Deploy MintBurnOFTAdapter** instead of OFT
2. **Use ElevatedMinterBurner** to adapt USDSM's mint/burn interface
3. **Grant roles** to the adapter contract:
   - `MINTER_ROLE` for minting on destination
   - `BURNER_ROLE` for burning on source

Files ready for mint/burn:
- [contracts/layerzero/ElevatedMinterBurner.sol](contracts/layerzero/ElevatedMinterBurner.sol)
- [contracts/layerzero/ProtoCoinEEMintBurnAdapter.sol](contracts/layerzero/ProtoCoinEEMintBurnAdapter.sol)

## All Available Commands

```bash
# Balance checks
npm run balance:sepolia      # Check Sepolia balance
npm run balance:base         # Check Base Sepolia balance

# Cross-chain transfers
npm run send:sepolia         # Send from Sepolia → Base Sepolia
npm run send:base            # Send from Base Sepolia → Sepolia

# Configuration checks
npm run check:dvn:sepolia    # Check Sepolia DVN/Executor config
npm run check:dvn:base       # Check Base Sepolia DVN/Executor config

# Development
npm run compile              # Compile contracts
npm run v2:sepolia          # Upgrade Sepolia to v2
npm run v2:base             # Upgrade Base Sepolia to v2
```

## Network Information

### Sepolia
- **Contract**: `0x15524f879f4A2C9a49CE384F1f92838758733794`
- **LayerZero EID**: 40161
- **Explorer**: https://sepolia.etherscan.io

### Base Sepolia
- **Contract**: `0x5b404eAeEdc91178a4BE0C464e81BA19E98e4A3B`
- **LayerZero EID**: 40245
- **Explorer**: https://sepolia.basescan.org

### LayerZero
- **Testnet Scan**: https://testnet.layerzeroscan.com
- **Documentation**: https://docs.layerzero.network

## Security Notes

- Test with small amounts first
- Verify recipient addresses carefully
- Monitor LayerZero scan for delivery status
- Keep enough ETH for fees on both chains
- DVN and Executor are already configured (see [DVN_EXECUTOR_STATUS.md](DVN_EXECUTOR_STATUS.md))

## Support

For issues:
1. Check [DVN_EXECUTOR_STATUS.md](DVN_EXECUTOR_STATUS.md) for configuration status
2. Verify balances and ETH on both chains
3. Check LayerZero testnet scan for message status
4. Review [README.md](README.md) for deployment details
