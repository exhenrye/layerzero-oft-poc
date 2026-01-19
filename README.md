# LayerZero OFT Cross-Chain Bridge POC

A working proof-of-concept demonstrating cross-chain token transfers using LayerZero V2 with a 4-chain mesh network.

## Overview

This prototype implements LayerZero OFT (Omnichain Fungible Token) functionality for the ProtoCoinEE token across 4 testnets with a web UI for bridging.

**Status**: ✅ Fully Operational

**Networks**: Sepolia, Base Sepolia, Arbitrum Sepolia, Polygon Amoy

**Pattern**: MintBurn adapter (official LayerZero pattern)

## Quick Start

```bash
# Install dependencies
npm install

# Start the bridge UI
npm run ui

# Open http://localhost:3001 in your browser
```

## Project Structure

```
layerzero-oft-poc/
├── contracts/layerzero/        # Smart contracts
│   ├── ProtoCoinEEOFT.sol              # Main OFT token implementation
│   ├── ProtoCoinEEMintBurnAdapter.sol  # Bridge adapter
│   └── ElevatedMinterBurner.sol        # Mint/burn controller
├── scripts/                    # Deployment & testing
├── frontend/                   # Bridge UI (HTML/JS)
├── backend/                    # Express API server
├── .env                        # Contract addresses & RPC URLs
└── layerzero.config.ts        # LayerZero mesh configuration
```

## Architecture

### Full Mesh Topology

- 4 chains connected bidirectionally
- 12 pathways (each chain connects to 3 others)
- 24 peer connections total

### Cross-Chain Flow
```
Source Chain              Destination Chain
1. User approves MinterBurner
2. Burn tokens            → LayerZero → 3. Mint tokens
3. Send LZ message                     4. User receives
```

### Key Components

- **MintBurnAdapter**: Handles cross-chain message routing
- **ElevatedMinterBurner**: Manages token supply (burn on source, mint on destination)
- **LayerZero Endpoint**: Decentralized message verification and delivery

## Deployed Contracts

All contract addresses are in the `.env` file:
- Token proxies on each chain
- MintBurn adapters on each chain
- MinterBurner controllers on each chain

## Bridge UI Features

- Network overview showing token distribution
- Interactive supply visualization
- Real-time fee estimation (gas + LayerZero fees)
- Transaction history with fee breakdown
- Source and destination transaction tracking

## Testing

Test the mesh with the provided script:
```bash
npx hardhat run scripts/test-cross-chain-mintburn.js --network sepolia
```

Track transactions on [LayerZero Scan](https://testnet.layerzeroscan.com/)

## Configuration

### Environment Setup

Create a `.env` file with:

- Private key (with testnet ETH/MATIC)
- RPC URLs for all 4 networks
- Contract addresses (see `.env.example`)

### LayerZero Configuration

The `layerzero.config.ts` defines the full mesh with:

- All 4 network endpoints
- 12 bidirectional connections
- DVN and executor configurations

## Technical Notes

**Token Supply Conservation**:

- Original supply minted on Sepolia
- Cross-chain transfers burn on source, mint on destination
- Total supply remains constant across all chains

**Fee Structure**:

- Gas cost (source chain native token)
- LayerZero fee (DVN verification + executor delivery)
- Typical total: ~0.001-0.003 ETH on testnets

**Delivery Time**: ~30 seconds to 10 minutes depending on testnet conditions

## Security

- Only configured peer contracts can send/receive messages
- MinterBurner has elevated permissions (MINTER_ROLE + BURNER_ROLE)
- All existing token features preserved (pausability, blacklisting, etc.)

## Documentation

For detailed guides, see:

- [docs/REPLICATION_GUIDE.md](docs/REPLICATION_GUIDE.md) - Setup from scratch
- [docs/ADDING_NETWORKS_TO_MESH.md](docs/ADDING_NETWORKS_TO_MESH.md) - Expand the mesh
- [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) - System design

---

**Deployer Address**: `0x2B6D3bdFFFf573956c611a1Fc98c80548EE10f20`

**Last Updated**: January 18, 2026
