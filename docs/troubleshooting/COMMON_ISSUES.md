# Troubleshooting Guide

## Quick Diagnosis

| Symptom | Most Likely Cause | Quick Fix |
|---------|-------------------|-----------|
| Transaction reverts during `send()` | Wrong approval (Adapter vs MinterBurner) | Approve MinterBurner |
| "Adapter already set" error | Tried to link adapter twice | Deploy new MinterBurner |
| Message not arriving | Normal testnet delay | Wait 10 minutes |
| Compilation errors | Dependency conflicts | `npm install --force` |
| "Insufficient allowance" | Approval used up | Approve again |
| "No peer set" | Peers not wired | Run wire script |

## Issue #1: Transaction Reverts During send()

**Symptom**:
```
Error: transaction execution reverted
```

**Root Cause**: You approved the Adapter instead of the MinterBurner

**Solution**:
```javascript
// ❌ Wrong
await token.approve(ADAPTER_ADDRESS, amount);

// ✅ Correct
await token.approve(MINTERBURNER_ADDRESS, amount);
```

**Why**: `ElevatedMinterBurner.burn()` does `token.transferFrom(user, this, amount)` and needs approval.

**Verify**:
```javascript
const allowance = await token.allowance(userAddress, MINTERBURNER_ADDRESS);
console.log("MinterBurner allowance:", ethers.formatEther(allowance));
```

## Issue #2: "Adapter already set"

**Symptom**:
```
Error: Adapter already set
```

**Root Cause**: `ElevatedMinterBurner.setAdapter()` can only be called once for security

**Solution**:
```bash
# Deploy a new ElevatedMinterBurner
# Update scripts to use new address
# Grant roles to new MinterBurner
```

**Prevention**: Only call `setAdapter()` once during initial deployment

## Issue #3: Message Not Arriving on Destination

**Symptom**: Tokens burned but not minted after 10+ minutes

**Diagnosis Steps**:

1. **Check LayerZero Scan**
   ```
   https://testnet.layerzeroscan.com/tx/YOUR_TX_HASH
   ```
   - Look for message status
   - Check for delivery confirmation

2. **Verify Peers**
   ```bash
   # On source chain
   npx hardhat console --network source_chain
   > const adapter = await ethers.getContractAt("MintBurnAdapter", "ADAPTER_ADDRESS")
   > await adapter.peers(DEST_EID)
   # Should return destination adapter address in bytes32
   ```

3. **Check Roles on Destination**
   ```bash
   # Verify MinterBurner has MINTER_ROLE on destination
   npx hardhat console --network dest_chain
   > const token = await ethers.getContractAt("ERC20", "TOKEN_ADDRESS")
   > const MINTER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("MINTER_ROLE"))
   > await token.hasRole(MINTER_ROLE, "MINTERBURNER_ADDRESS")
   # Should return true
   ```

**Common Causes**:
- Testnet DVN delay (5-10 min normal)
- Peers not set correctly
- Missing MINTER_ROLE on destination
- DVN configuration issue

## Issue #4: Compilation Errors

**Symptom**:
```
Error: Cannot find module '@layerzerolabs/oft-evm'
```

**Solution**:
```bash
# Clean and reinstall
rm -rf node_modules package-lock.json
npm install

# If still failing
npm install --force

# Verify versions
npm list | grep layerzero
```

**Required Versions**:
- `@layerzerolabs/oft-evm`: ^0.2.0
- `@layerzerolabs/oapp-evm`: ^0.1.0
- `ethers`: ^6.16.0

## Issue #5: Insufficient Balance

**Symptom**:
```
Error: ERC20InsufficientBalance
```

**Diagnosis**:
```javascript
const balance = await token.balanceOf(userAddress);
console.log("Balance:", ethers.formatEther(balance));
console.log("Trying to send:", ethers.formatEther(amount));
```

**Solution**: Ensure user has enough tokens before calling `send()`

## Issue #6: Insufficient Native Gas

**Symptom**:
```
Error: insufficient funds for gas
```

**Solution**: Ensure deployer/user has native gas (ETH, etc.) for:
- Transaction gas
- LayerZero cross-chain fee

**Check Fee**:
```javascript
const fee = await adapter.quoteSend(sendParam, false);
console.log("LayerZero fee:", ethers.formatEther(fee.nativeFee), "ETH");
```

## Issue #7: "No send library" or Peer Configuration

**Symptom**: Transactions fail silently or revert

**Check Configuration**:
```javascript
const endpoint = await adapter.endpoint();
const endpointContract = await ethers.getContractAt(
  ["function getSendLibrary(address, uint32) view returns (address)"],
  endpoint
);
const sendLib = await endpointContract.getSendLibrary(ADAPTER_ADDRESS, DEST_EID);
console.log("Send library:", sendLib);
// Should NOT be 0x0000000000000000000000000000000000000000
```

**Solution**: Wire peers correctly:
```bash
npx hardhat run scripts/deployment/wire-mintburn-peers.js --network source
npx hardhat run scripts/deployment/wire-mintburn-peers.js --network dest
```

## Issue #8: Role Verification Failures

**Symptom**: Deployment succeeds but roles not granted

**Verify All Roles**:
```bash
npx hardhat console --network your_network
```

```javascript
const token = await ethers.getContractAt("ERC20", "TOKEN_ADDRESS");
const MINTER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("MINTER_ROLE"));
const BURNER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("BURNER_ROLE"));
const ADMIN_ROLE = ethers.id("0x00"); // bytes32(0)

// Check if MinterBurner has roles
await token.hasRole(MINTER_ROLE, "MINTERBURNER_ADDRESS");
await token.hasRole(BURNER_ROLE, "MINTERBURNER_ADDRESS");

// Check if deployer can grant roles
await token.hasRole(ADMIN_ROLE, "DEPLOYER_ADDRESS");
```

## Issue #9: Wrong Network

**Symptom**: Deployment succeeds but on wrong network

**Verify Network**:
```bash
npx hardhat console --network your_network
```

```javascript
const chainId = await ethers.provider.getNetwork().then(n => n.chainId);
console.log("Chain ID:", chainId);
// Sepolia: 11155111
// Base Sepolia: 84532
```

## Issue #10: Gas Estimation Failures

**Symptom**:
```
Error: cannot estimate gas
```

**Common Causes**:
- Wrong function parameters
- Missing approval
- Insufficient balance
- Contract not deployed

**Debug**:
```javascript
// Try with explicit gas limit
await adapter.send(sendParam, fee, refund, {
  gasLimit: 500000
});
```

## Debugging Tips

### 1. Use Hardhat Console

```bash
npx hardhat console --network sepolia
```

```javascript
// Get contract
const adapter = await ethers.getContractAt("MintBurnAdapter", "ADDR");

// Check state
await adapter.owner();
await adapter.peers(DEST_EID);

// Test functions
const quote = await adapter.quoteSend(sendParam, false);
```

### 2. Check Block Explorers

- Verify contract deployment
- Read contract state
- Check transaction history
- Verify contract verification

### 3. LayerZero Scan

https://testnet.layerzeroscan.com

- Track message delivery
- See DVN confirmations
- Check executor status

### 4. Enable Debug Logs

```javascript
// In scripts, add:
console.log("Step 1:", value1);
console.log("Step 2:", value2);
// etc.
```

## Prevention Checklist

Before deploying:
- [ ] Correct RPC URLs in .env
- [ ] Correct private key
- [ ] Enough native gas on both chains
- [ ] Token addresses verified
- [ ] LayerZero endpoints verified
- [ ] EIDs correct

Before testing transfers:
- [ ] Adapters deployed on both chains
- [ ] Peers wired bidirectionally
- [ ] Roles granted on both chains
- [ ] MinterBurner approved (not adapter!)
- [ ] Sufficient token balance
- [ ] Sufficient native gas for fees

## Getting Help

1. **Check Documentation**
   - [README](../README.md)
   - [Deployment Guide](../deployment-guide/DEPLOYMENT.md)
   - [Breakthrough](../BREAKTHROUGH.md)

2. **LayerZero Resources**
   - Docs: https://docs.layerzero.network
   - Discord: LayerZero Community
   - GitHub: https://github.com/LayerZero-Labs

3. **Common Error Patterns**
   - "Transaction reverted" → Check approvals
   - "Adapter already set" → Deploy new MinterBurner
   - Silent failures → Check roles and peers

## Still Stuck?

If none of these solutions work:

1. **Document the Issue**
   - Error message (full text)
   - Transaction hash (if available)
   - Network being used
   - Steps to reproduce

2. **Check Recent Changes**
   - Did you recently redeploy?
   - Did addresses change?
   - Did you update .env?

3. **Start Fresh**
   - Sometimes easiest to redeploy from scratch
   - Testnet deployment is cheap
   - Document what you learn

---

**Remember**: Most issues are approval-related. Always check that you approved the MinterBurner!
