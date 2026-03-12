import { cookieStorage, createStorage, http } from 'wagmi'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { defineChain } from 'viem'

// Get projectId from https://dashboard.reown.com
export const projectId = process.env.NEXT_PUBLIC_PROJECT_ID

if (!projectId) {
  throw new Error('Project ID is not defined')
}

// Define Contract Network
export const contractNetwork = defineChain({
  id: 99561,
  name: 'Contract Network',
  nativeCurrency: {
    decimals: 18,
    name: 'Ethereum',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: [process.env.NEXT_PUBLIC_RPC_URL || 'https://rpc.contract.dev/b5a1407e7d0eafbfcd04ad6f4d84d817'],
    },
    public: {
      http: [process.env.NEXT_PUBLIC_RPC_URL || 'https://rpc.contract.dev/b5a1407e7d0eafbfcd04ad6f4d84d817'],
    },
  },
  blockExplorers: {
    default: { name: 'Explorer', url: 'https://explorer.contract.dev' },
  },
  testnet: true,
})

export const networks = [contractNetwork]

//Set up the Wagmi Adapter (Config)
export const wagmiAdapter = new WagmiAdapter({
  storage: createStorage({
    storage: cookieStorage
  }),
  ssr: true,
  projectId,
  networks,
  transports: {
    [contractNetwork.id]: http()
  }
})

export const config = wagmiAdapter.wagmiConfig
