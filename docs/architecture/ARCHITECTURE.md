# Architecture Overview

## System Design

The MintBurn OFT architecture consists of three layers working together to enable cross-chain token transfers.

## Component Diagram

```
┌─────────────────────────────────────────────────────────────┐
│ User Layer                                                   │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  User Wallet                                                 │
│    ↓ approve(MinterBurner, amount)  ⚠️ Key step           │
│    ↓ adapter.send(params, fee, refund)                     │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│ Application Layer                                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ProtoCoinEEMintBurnAdapter (LayerZero OFT)                │
│    - Extends MintBurnOFTAdapter from @layerzerolabs/oft-evm│
│    - Handles LayerZero messaging                            │
│    - Orchestrates cross-chain operations                    │
│    - Manages peer relationships                             │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│ Token Adaptation Layer                                       │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ElevatedMinterBurner (Interface Adapter)                   │
│    - Implements IMintableBurnable                           │
│    - Adapts USDSM's unique interface                        │
│    - Handles transferFrom + burn on source                  │
│    - Handles mint on destination                            │
│    - Has MINTER_ROLE and BURNER_ROLE                       │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│ Token Layer                                                  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  USDSM Token (ERC20)                                        │
│    - mint(address to, uint256 amount, string id)           │
│    - burn(uint256 amount, string id)                       │
│    - Role-based access control                              │
│    - Unique ID requirement                                  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## Cross-Chain Message Flow

### Source Chain (Burn)

```
1. User initiates transfer
   ↓
2. User approves MinterBurner
   token.approve(minterBurner, amount)
   ↓
3. User calls Adapter
   adapter.send(sendParam, fee, refund)
   ↓
4. Adapter calls MinterBurner
   minterBurner.burn(from, amount)
   ↓
5. MinterBurner pulls tokens
   token.transferFrom(from, this, amount)
   ↓
6. MinterBurner burns tokens
   token.burn(amount, uniqueID)
   ↓
7. Adapter emits LayerZero message
   EndpointV2.send(message)
   ↓
8. DVNs verify message
   ↓
9. Executor prepares delivery
```

### Destination Chain (Mint)

```
10. Executor delivers message
    endpoint.lzReceive(...)
    ↓
11. Endpoint calls Adapter
    adapter.lzReceive(...)
    ↓
12. Adapter calls MinterBurner
    minterBurner.mint(to, amount)
    ↓
13. MinterBurner mints tokens
    token.mint(to, amount, uniqueID)
    ↓
14. User receives tokens
```

## Why This Architecture?

### Problem: Interface Mismatch

**USDSM Token Interface**:
```solidity
function mint(address to, uint256 amount, string calldata id) external;
function burn(uint256 amount, string calldata id) external;
```

**LayerZero's IMintableBurnable Interface**:
```solidity
function mint(address to, uint256 amount) external returns (bool);
function burn(address from, uint256 amount) external returns (bool);
```

### Solution: ElevatedMinterBurner

The ElevatedMinterBurner acts as an adapter:

1. **Accepts** LayerZero's standard interface
2. **Generates** unique IDs internally
3. **Calls** USDSM's extended interface
4. **Handles** token transfers before burning

## Contract Relationships

```
USDSM Token
    ↑
    │ has MINTER_ROLE
    │ has BURNER_ROLE
    ↓
ElevatedMinterBurner
    ↑
    │ linked via setAdapter() (one-time)
    │ implements IMintableBurnable
    ↓
MintBurnAdapter
    ↑
    │ extends official MintBurnOFTAdapter
    │ connected to LayerZero Endpoint
    ↓
LayerZero Network
```

## Security Model

### Role-Based Access Control

**USDSM Token Roles**:
- `DEFAULT_ADMIN_ROLE`: Can grant/revoke other roles
- `MINTER_ROLE`: Can call `mint()` - granted to ElevatedMinterBurner
- `BURNER_ROLE`: Can call `burn()` - granted to ElevatedMinterBurner

**ElevatedMinterBurner Protection**:
- `OnlyAdapter` modifier: Only linked adapter can call `mint()` or `burn()`
- `setAdapter()` can only be called once

**MintBurnAdapter Ownership**:
- `owner()`: Can set peers, configure options
- `delegate`: Can configure endpoint settings

### Trust Assumptions

1. **User trusts**:
   - MinterBurner contract (handles their tokens)
   - Adapter contract (orchestrates transfer)
   - LayerZero protocol (delivers messages)

2. **Adapter trusts**:
   - MinterBurner (will burn/mint correctly)
   - Peer adapter on destination (is legitimate)

3. **MinterBurner trusts**:
   - Adapter (won't call maliciously)
   - Token contract (will mint/burn correctly)

## Mint/Burn vs Lock/Unlock

### Lock/Unlock Pattern (Traditional OFT)

```
Source: Lock 100 tokens (held in contract)
   ↓ LayerZero message
Dest: Unlock 100 tokens (released from contract)

Total Supply: Constant (1M)
Per-Chain Supply: Variable
```

**Use Case**: Bridging existing tokens

### Mint/Burn Pattern (This Implementation)

```
Source: Burn 100 tokens (destroyed)
   ↓ LayerZero message
Dest: Mint 100 tokens (created)

Total Supply: Constant (1M)
Per-Chain Supply: Independent
```

**Use Case**: Multi-chain native stablecoins (USDC model)

### Why Mint/Burn for Stablecoins?

1. **Native on Each Chain**: Tokens aren't "wrapped" or "bridged"
2. **DeFi Integration**: Better compatibility with DeFi protocols
3. **User Perception**: Matches USDC behavior (familiar to users)
4. **Supply Transparency**: Each chain has independent supply
5. **Regulatory**: Each chain can have separate accounting

## Gas Optimization

### Deployment Costs (One-Time)

- ElevatedMinterBurner: ~1M gas
- MintBurnAdapter: ~2M gas
- Role grants: ~100k gas each
- **Total**: ~3.2M gas (~$15-30 on mainnet)

### Per-Transfer Costs

**Source Chain**:
- `send()` call: ~200k gas
- Burn operation: ~50k gas
- LayerZero message: ~100k gas
- **Total**: ~350k gas

**Destination Chain**:
- Paid by LayerZero executor
- Not paid by user

**LayerZero Fee**:
- Testnet: ~$0.01
- Mainnet: ~$0.10-1.00 (depends on gas prices)

## Scalability

### Horizontal Scaling

Each chain pair requires:
- 1 MintBurnAdapter per chain
- 1 peer connection

Example: 3 chains (A, B, C)
- 3 adapters total
- 6 peer connections (A↔B, A↔C, B↔C)

### Vertical Scaling

- No transaction limit per block
- Limited by block gas limit
- Parallel transfers supported

## Upgradeability

**MintBurnAdapter**: Not upgradeable (direct deployment)
- Pros: Simpler, more secure
- Cons: Must redeploy to upgrade

**Alternative**: Use upgradeable proxy pattern
- Would require modifying deployment script
- Adds complexity but enables upgrades

**ElevatedMinterBurner**: Not upgradeable
- One-time adapter link prevents reuse
- Must deploy new instance if needed

## Monitoring

### Key Events to Monitor

**On Source**:
- `OFTSent(guid, from, to, amount)`

**On Destination**:
- `OFTReceived(guid, to, amount)`

**On Token**:
- `Transfer(from, to, amount)` - watch for burns (to=0x0) and mints (from=0x0)

### Health Checks

1. **Role Verification**: MinterBurner still has roles
2. **Peer Verification**: Peers still set correctly
3. **Balance Checks**: Total supply consistent across chains
4. **Message Delivery**: LayerZero messages arriving

## Future Enhancements

### Potential Improvements

1. **Multiple DVNs**: Configure 2-3 DVNs for better security
2. **Rate Limiting**: Add daily transfer limits
3. **Pause Mechanism**: Emergency pause capability
4. **Whitelist**: Restrict destinations if needed
5. **Fee Collection**: Optional transfer fee

### Compatibility

Works with:
- Any ERC20 token with `mint()` and `burn()` functions
- Any LayerZero V2 supported chain
- Any token interface (just modify ElevatedMinterBurner)

## Summary

The MintBurn OFT architecture provides:
- ✅ True cross-chain stablecoin functionality
- ✅ Industry-standard mint/burn pattern
- ✅ Secure role-based access control
- ✅ Clean separation of concerns
- ✅ Flexible and adaptable design

**Key Insight**: The two-contract design (Adapter + MinterBurner) enables clean separation between LayerZero messaging and token operations, but requires users to approve the MinterBurner contract.

---

**For Technical Details**: See source code in `contracts/layerzero/`
**For Deployment**: See [Deployment Guide](../deployment-guide/DEPLOYMENT.md)
