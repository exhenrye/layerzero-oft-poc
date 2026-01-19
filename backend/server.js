const express = require('express');
const { ethers } = require('ethers');
const { Options } = require('@layerzerolabs/lz-v2-utilities');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

const CHAINS = {
  sepolia: {
    id: 11155111,
    name: 'Sepolia',
    provider: new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL),
    eid: 40161,
    adapter: '0x6d7D99a7e719aB11f8AF2b69cc8DE68C1b31439F',
    minterBurner: '0x4d4C9b15A0d2840D40B77081628a7471f4f46224',
    token: '0x15524f879f4A2C9a49CE384F1f92838758733794',
    configured: true,
    connectedTo: ['baseSepolia', 'arbitrumSepolia', 'polygonAmoy'],
  },
  baseSepolia: {
    id: 84532,
    name: 'Base Sepolia',
    provider: new ethers.JsonRpcProvider(process.env.BASE_SEPOLIA_RPC_URL),
    eid: 40245,
    adapter: '0xb2886243dDb0D0f3322FA1164d0cc1690C732275',
    minterBurner: '0xB3CAc8A748Be9D6e8D1D722062AC07cF7E4A0FA9',
    token: '0x5b404eAeEdc91178a4BE0C464e81BA19E98e4A3B',
    configured: true,
    connectedTo: ['sepolia', 'arbitrumSepolia', 'polygonAmoy'],
  },
  arbitrumSepolia: {
    id: 421614,
    name: 'Arbitrum Sepolia',
    provider: new ethers.JsonRpcProvider(process.env.ARBITRUM_SEPOLIA_RPC_URL),
    eid: 40231,
    adapter: '0x46d82E977CAB15e142FaAC9377D5098D63a4987e',
    minterBurner: '0x2C74bD3469559C7AF718962192707828741D839f',
    token: '0x5b404eAeEdc91178a4BE0C464e81BA19E98e4A3B',
    configured: true,
    connectedTo: ['sepolia', 'baseSepolia', 'polygonAmoy'],
  },
  polygonAmoy: {
    id: 80002,
    name: 'Polygon Amoy',
    provider: new ethers.JsonRpcProvider(process.env.POLYGON_AMOY_RPC_URL),
    eid: 40267,
    adapter: '0x46d82E977CAB15e142FaAC9377D5098D63a4987e',
    minterBurner: '0x2C74bD3469559C7AF718962192707828741D839f',
    token: '0x5b404eAeEdc91178a4BE0C464e81BA19E98e4A3B',
    configured: true,
    connectedTo: ['sepolia', 'baseSepolia', 'arbitrumSepolia'],
  },
};

const wallet = new ethers.Wallet(process.env.SEPOLIA_PRIVATE_KEY || process.env.PRIVATE_KEY);

// Get network overview with all balances
app.get('/api/overview', async (req, res) => {
  try {
    const overview = {
      chains: {},
      totalSupply: 0,
      address: wallet.address
    };

    for (const [key, chain] of Object.entries(CHAINS)) {
      if (!chain.configured) {
        overview.chains[key] = {
          name: chain.name,
          balance: '0',
          percentage: 0,
          configured: false
        };
        continue;
      }

      const signer = wallet.connect(chain.provider);
      const token = new ethers.Contract(
        chain.token,
        ['function balanceOf(address) view returns (uint256)'],
        signer
      );

      const balance = await token.balanceOf(wallet.address);
      const balanceEth = parseFloat(ethers.formatEther(balance));

      overview.chains[key] = {
        name: chain.name,
        balance: balanceEth.toFixed(4),
        balanceRaw: balanceEth,
        configured: true
      };

      overview.totalSupply += balanceEth;
    }

    // Calculate percentages
    for (const key of Object.keys(overview.chains)) {
      if (overview.chains[key].configured && overview.totalSupply > 0) {
        overview.chains[key].percentage = (
          (overview.chains[key].balanceRaw / overview.totalSupply) * 100
        ).toFixed(2);
      }
    }

    overview.totalSupply = overview.totalSupply.toFixed(4);

    res.json(overview);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Quote fees for a bridge transaction
app.post('/api/quote', async (req, res) => {
  try {
    const { fromChain, toChain, amount } = req.body;

    const from = CHAINS[fromChain];
    const to = CHAINS[toChain];

    if (!from.configured || !to.configured) {
      return res.status(400).json({ error: 'Chain not configured' });
    }

    const signer = wallet.connect(from.provider);
    const amountWei = ethers.parseEther(amount);

    // Get adapter
    const adapter = new ethers.Contract(
      from.adapter,
      [
        'function quoteSend(tuple(uint32 dstEid, bytes32 to, uint256 amountLD, uint256 minAmountLD, bytes extraOptions, bytes composeMsg, bytes oftCmd), bool) view returns (tuple(uint256 nativeFee, uint256 lzTokenFee))',
        'function send(tuple(uint32 dstEid, bytes32 to, uint256 amountLD, uint256 minAmountLD, bytes extraOptions, bytes composeMsg, bytes oftCmd), tuple(uint256 nativeFee, uint256 lzTokenFee), address) payable returns (tuple(bytes32 guid, uint64 nonce, tuple(uint256 nativeFee, uint256 lzTokenFee) fee))'
      ],
      signer
    );

    // Build LayerZero options
    const options = Options.newOptions()
      .addExecutorLzReceiveOption(200000, 0)
      .toHex();

    const sendParam = {
      dstEid: to.eid,
      to: ethers.zeroPadValue(wallet.address, 32),
      amountLD: amountWei,
      minAmountLD: amountWei,
      extraOptions: options,
      composeMsg: '0x',
      oftCmd: '0x'
    };

    // Quote LayerZero fee
    const fee = await adapter.quoteSend(sendParam, false);

    // Estimate gas (use fallback if estimation fails due to approval)
    let gasEstimate;
    try {
      gasEstimate = await adapter.send.estimateGas(
        sendParam,
        { nativeFee: fee.nativeFee, lzTokenFee: fee.lzTokenFee },
        wallet.address,
        { value: fee.nativeFee }
      );
    } catch (error) {
      // If gas estimation fails (likely due to missing approval), use a safe estimate
      console.log('Gas estimation failed, using fallback estimate:', error.message);
      gasEstimate = BigInt(400000); // 400k gas as fallback
    }

    // Get current gas price
    const feeData = await from.provider.getFeeData();
    const gasPrice = feeData.gasPrice;

    // Calculate estimated gas cost
    const estimatedGasCost = gasEstimate * gasPrice;
    const layerZeroFee = fee.nativeFee;
    const totalEstimate = estimatedGasCost + layerZeroFee;

    res.json({
      fees: {
        gas: ethers.formatEther(estimatedGasCost),
        layerZero: ethers.formatEther(layerZeroFee),
        total: ethers.formatEther(totalEstimate),
        currency: fromChain === 'polygonAmoy' ? 'MATIC' : 'ETH'
      }
    });

  } catch (error) {
    console.error('Quote error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get balance
app.get('/api/balance/:chain', async (req, res) => {
  try {
    const chain = CHAINS[req.params.chain];

    // Check if chain is configured
    if (!chain.configured) {
      return res.json({
        balance: '0',
        address: wallet.address,
        notConfigured: true
      });
    }

    const signer = wallet.connect(chain.provider);

    const token = new ethers.Contract(
      chain.token,
      ['function balanceOf(address) view returns (uint256)'],
      signer
    );

    const balance = await token.balanceOf(wallet.address);

    res.json({
      balance: ethers.formatEther(balance),
      address: wallet.address,
      notConfigured: false
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Bridge tokens
app.post('/api/bridge', async (req, res) => {
  try {
    const { fromChain, toChain, amount } = req.body;

    const from = CHAINS[fromChain];
    const to = CHAINS[toChain];

    // Check if chains are configured
    if (!from.configured) {
      return res.status(400).json({ error: 'Source chain not configured yet' });
    }

    if (!to.configured) {
      return res.status(400).json({ error: 'Destination chain not configured yet' });
    }

    // Check if chains are connected
    if (!from.connectedTo.includes(toChain)) {
      return res.status(400).json({
        error: `${from.name} is not connected to ${to.name}. Currently only Sepolia ↔ Base Sepolia are connected.`
      });
    }
    const signer = wallet.connect(from.provider);

    console.log(`\nBridging ${amount} PCEE from ${from.name} to ${to.name}`);

    // Check balance
    const token = new ethers.Contract(
      from.token,
      [
        'function balanceOf(address) view returns (uint256)',
        'function approve(address, uint256) returns (bool)',
        'function allowance(address, address) view returns (uint256)'
      ],
      signer
    );

    const amountWei = ethers.parseEther(amount);
    const balance = await token.balanceOf(wallet.address);

    console.log(`Balance: ${ethers.formatEther(balance)} PCEE`);

    if (balance < amountWei) {
      return res.status(400).json({
        error: `Insufficient balance. Have: ${ethers.formatEther(balance)}, Need: ${amount}`
      });
    }

    // Check approval for MinterBurner (CRITICAL!)
    const allowance = await token.allowance(wallet.address, from.minterBurner);

    if (allowance < amountWei) {
      console.log('Approving MinterBurner...');
      const approveTx = await token.approve(from.minterBurner, amountWei);
      await approveTx.wait();
      console.log('✅ Approved');
    }

    // Get adapter contract
    const adapter = new ethers.Contract(
      from.adapter,
      [
        'function quoteSend(tuple(uint32 dstEid, bytes32 to, uint256 amountLD, uint256 minAmountLD, bytes extraOptions, bytes composeMsg, bytes oftCmd), bool) view returns (tuple(uint256 nativeFee, uint256 lzTokenFee))',
        'function send(tuple(uint32 dstEid, bytes32 to, uint256 amountLD, uint256 minAmountLD, bytes extraOptions, bytes composeMsg, bytes oftCmd), tuple(uint256 nativeFee, uint256 lzTokenFee), address) payable returns (tuple(bytes32 guid, uint64 nonce, tuple(uint256 nativeFee, uint256 lzTokenFee) fee))'
      ],
      signer
    );

    // Build LayerZero options with gas for destination execution
    const options = Options.newOptions()
      .addExecutorLzReceiveOption(200000, 0) // 200k gas for lzReceive
      .toHex();

    // Prepare send params
    const sendParam = {
      dstEid: to.eid,
      to: ethers.zeroPadValue(wallet.address, 32),
      amountLD: amountWei,
      minAmountLD: amountWei,
      extraOptions: options,
      composeMsg: '0x',
      oftCmd: '0x'
    };

    // Quote fee
    console.log('Getting fee quote...');
    const fee = await adapter.quoteSend(sendParam, false);
    console.log(`LayerZero fee: ${ethers.formatEther(fee.nativeFee)} ETH`);

    // Send
    console.log('Sending transaction...');
    const tx = await adapter.send(
      sendParam,
      { nativeFee: fee.nativeFee, lzTokenFee: fee.lzTokenFee },
      wallet.address,
      { value: fee.nativeFee, gasLimit: 500000 }
    );

    console.log(`Transaction sent: ${tx.hash}`);
    console.log('Waiting for confirmation...');
    const receipt = await tx.wait();
    console.log('✅ Confirmed!');

    // Calculate fees
    const gasUsed = receipt.gasUsed;
    const gasPrice = receipt.gasPrice || receipt.effectiveGasPrice;
    const gasCost = gasUsed * gasPrice;
    const layerZeroFee = fee.nativeFee;
    const totalFee = gasCost + layerZeroFee;

    console.log(`Gas cost: ${ethers.formatEther(gasCost)} ETH`);
    console.log(`LayerZero fee: ${ethers.formatEther(layerZeroFee)} ETH`);
    console.log(`Total fee: ${ethers.formatEther(totalFee)} ETH`);

    // Determine explorer URL
    let explorerUrl;
    if (fromChain === 'sepolia') {
      explorerUrl = `https://sepolia.etherscan.io/tx/${tx.hash}`;
    } else if (fromChain === 'baseSepolia') {
      explorerUrl = `https://sepolia.basescan.org/tx/${tx.hash}`;
    } else if (fromChain === 'arbitrumSepolia') {
      explorerUrl = `https://sepolia.arbiscan.io/tx/${tx.hash}`;
    } else if (fromChain === 'polygonAmoy') {
      explorerUrl = `https://amoy.polygonscan.com/tx/${tx.hash}`;
    }

    res.json({
      success: true,
      txHash: tx.hash,
      explorerUrl,
      layerZeroScanUrl: `https://testnet.layerzeroscan.com/tx/${tx.hash}`,
      message: 'Tokens burned! Will arrive in 5-10 minutes.',
      fees: {
        gas: ethers.formatEther(gasCost),
        layerZero: ethers.formatEther(layerZeroFee),
        total: ethers.formatEther(totalFee),
        currency: fromChain === 'polygonAmoy' ? 'MATIC' : 'ETH'
      }
    });

  } catch (error) {
    console.error('Bridge error:', error);
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`\n🌉 OFT Bridge UI running on http://localhost:${PORT}`);
  console.log(`📱 Open http://localhost:${PORT} in your browser\n`);
  console.log(`Deployer address: ${wallet.address}\n`);
});
