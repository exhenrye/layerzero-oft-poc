import { EndpointId } from '@layerzerolabs/lz-definitions'

const sepoliaContract = {
    eid: EndpointId.SEPOLIA_V2_TESTNET,
    contractName: 'ProtoCoinEEMintBurnAdapter',
    address: '0x6d7D99a7e719aB11f8AF2b69cc8DE68C1b31439F' // MintBurn adapter - official LayerZero pattern
}

const baseSepoliaContract = {
    eid: EndpointId.BASESEP_V2_TESTNET,
    contractName: 'ProtoCoinEEMintBurnAdapter',
    address: '0xb2886243dDb0D0f3322FA1164d0cc1690C732275' // MintBurn adapter - official LayerZero pattern
}

const arbitrumSepoliaContract = {
    eid: EndpointId.ARBSEP_V2_TESTNET,
    contractName: 'ProtoCoinEEMintBurnAdapter',
    address: '0x46d82E977CAB15e142FaAC9377D5098D63a4987e' // MintBurn adapter - official LayerZero pattern
}

const polygonAmoyContract = {
    eid: 40267, // Polygon Amoy testnet EID
    contractName: 'ProtoCoinEEMintBurnAdapter',
    address: '0x46d82E977CAB15e142FaAC9377D5098D63a4987e' // MintBurn adapter - official LayerZero pattern
}

export default {
    contracts: [
        {
            contract: sepoliaContract,
        },
        {
            contract: baseSepoliaContract,
        },
        {
            contract: arbitrumSepoliaContract,
        },
        {
            contract: polygonAmoyContract,
        },
    ],
    connections: [
        {
            from: sepoliaContract,
            to: baseSepoliaContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897', // LayerZero testnet executor
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x8eebf8b423B73bFCa51a1Db4B7354AA0bFCA9193'], // Sepolia testnet DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0xe1a12515f9ab2764b887bf60b923ca494ebbb2d6'], // LayerZero Labs Base Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
        {
            from: baseSepoliaContract,
            to: sepoliaContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897', // LayerZero testnet executor
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0xe1a12515f9ab2764b887bf60b923ca494ebbb2d6'], // LayerZero Labs Base Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x8eebf8b423B73bFCa51a1Db4B7354AA0bFCA9193'], // Sepolia testnet DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
        // Sepolia → Arbitrum Sepolia
        {
            from: sepoliaContract,
            to: arbitrumSepoliaContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897',
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x8eebf8b423B73bFCa51a1Db4B7354AA0bFCA9193'], // Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x53f488e93b4f1b60e8e83aa374dbe1780a1ee8a8'], // Arbitrum Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
        // Sepolia → Polygon Amoy
        {
            from: sepoliaContract,
            to: polygonAmoyContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897',
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x8eebf8b423B73bFCa51a1Db4B7354AA0bFCA9193'], // Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x55c175dd5b039331db251424538169d8495c18d1'], // Polygon Amoy DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
        // Base Sepolia → Arbitrum Sepolia
        {
            from: baseSepoliaContract,
            to: arbitrumSepoliaContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897',
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0xe1a12515f9ab2764b887bf60b923ca494ebbb2d6'], // Base Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x53f488e93b4f1b60e8e83aa374dbe1780a1ee8a8'], // Arbitrum Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
        // Base Sepolia → Polygon Amoy
        {
            from: baseSepoliaContract,
            to: polygonAmoyContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897',
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0xe1a12515f9ab2764b887bf60b923ca494ebbb2d6'], // Base Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x55c175dd5b039331db251424538169d8495c18d1'], // Polygon Amoy DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
        // Arbitrum Sepolia → Sepolia
        {
            from: arbitrumSepoliaContract,
            to: sepoliaContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897',
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x53f488e93b4f1b60e8e83aa374dbe1780a1ee8a8'], // Arbitrum Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x8eebf8b423B73bFCa51a1Db4B7354AA0bFCA9193'], // Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
        // Arbitrum Sepolia → Base Sepolia
        {
            from: arbitrumSepoliaContract,
            to: baseSepoliaContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897',
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x53f488e93b4f1b60e8e83aa374dbe1780a1ee8a8'], // Arbitrum Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0xe1a12515f9ab2764b887bf60b923ca494ebbb2d6'], // Base Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
        // Arbitrum Sepolia → Polygon Amoy
        {
            from: arbitrumSepoliaContract,
            to: polygonAmoyContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897',
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x53f488e93b4f1b60e8e83aa374dbe1780a1ee8a8'], // Arbitrum Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x55c175dd5b039331db251424538169d8495c18d1'], // Polygon Amoy DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
        // Polygon Amoy → Sepolia
        {
            from: polygonAmoyContract,
            to: sepoliaContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897',
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x55c175dd5b039331db251424538169d8495c18d1'], // Polygon Amoy DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x8eebf8b423B73bFCa51a1Db4B7354AA0bFCA9193'], // Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
        // Polygon Amoy → Base Sepolia
        {
            from: polygonAmoyContract,
            to: baseSepoliaContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897',
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x55c175dd5b039331db251424538169d8495c18d1'], // Polygon Amoy DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0xe1a12515f9ab2764b887bf60b923ca494ebbb2d6'], // Base Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
        // Polygon Amoy → Arbitrum Sepolia
        {
            from: polygonAmoyContract,
            to: arbitrumSepoliaContract,
            config: {
                sendConfig: {
                    executorConfig: {
                        maxMessageSize: 10000,
                        executor: '0x5Df3a1cEbBD9c8BA7F8dF51Fd632A9aef8308897',
                    },
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x55c175dd5b039331db251424538169d8495c18d1'], // Polygon Amoy DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
                receiveConfig: {
                    ulnConfig: {
                        confirmations: 1,
                        requiredDVNs: ['0x53f488e93b4f1b60e8e83aa374dbe1780a1ee8a8'], // Arbitrum Sepolia DVN
                        optionalDVNs: [],
                        optionalDVNThreshold: 0,
                    },
                },
            },
        },
    ],
}