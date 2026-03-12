'use client';

import { useState } from 'react';
import { BrowserProvider, Contract, formatUnits } from 'ethers';
import { toast } from 'sonner';
import { useAccount } from 'wagmi';

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || '';
const CONTRACT_ABI = [
  'function addWallet(address wallet) external',
  'function removeWallet(address wallet) external',
  'function checkHealth(address wallet) external returns (uint256 healthFactor, uint8 status)',
  'function checkAllWallets() external',
  'function isMonitored(address wallet) external view returns (bool)',
  'event HealthChecked(address indexed wallet, uint256 healthFactor, uint8 status)',
  'event WarningAlert(address indexed wallet, uint256 healthFactor, uint256 blockNumber)',
  'event CriticalAlert(address indexed wallet, uint256 healthFactor, uint256 blockNumber)',
];

export function useContractWrite() {
  const [loading, setLoading] = useState(false);
  const { address } = useAccount();

  const getContract = async () => {
    if (!window.ethereum) {
      throw new Error('No wallet found. Please install MetaMask or another Web3 wallet.');
    }

    const provider = new BrowserProvider(window.ethereum as any);
    const signer = await provider.getSigner();
    return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
  };

  const addWallet = async (walletAddress: string) => {
    if (!address) {
      toast.error('Please connect your wallet first');
      return { success: false };
    }

    setLoading(true);
    try {
      const contract = await getContract();

      // Check if already monitored
      const isMonitored = await contract.isMonitored(walletAddress);
      if (isMonitored) {
        toast.error('Wallet already monitored', {
          description: `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)} is already being monitored`
        });
        setLoading(false);
        return { success: false };
      }

      toast.info('Transaction pending...', {
        description: 'Please confirm in your wallet'
      });

      const tx = await contract.addWallet(walletAddress);
      
      toast.info('Transaction submitted', {
        description: `Hash: ${tx.hash.slice(0, 10)}...`
      });

      const receipt = await tx.wait();

      toast.success('Wallet added successfully!', {
        description: `Block: ${receipt.blockNumber}`
      });

      setLoading(false);
      return {
        success: true,
        txHash: tx.hash,
        blockNumber: receipt.blockNumber
      };
    } catch (error: any) {
      console.error('Error adding wallet:', error);
      
      if (error.code === 'ACTION_REJECTED') {
        toast.error('Transaction cancelled');
      } else if (error.message?.includes('owner')) {
        toast.error('Access denied', {
          description: 'Only the contract owner can add wallets'
        });
      } else {
        toast.error('Failed to add wallet', {
          description: error.message || 'Unknown error'
        });
      }
      
      setLoading(false);
      return { success: false };
    }
  };

  const removeWallet = async (walletAddress: string) => {
    if (!address) {
      toast.error('Please connect your wallet first');
      return { success: false };
    }

    setLoading(true);
    try {
      const contract = await getContract();

      toast.info('Transaction pending...', {
        description: 'Please confirm in your wallet'
      });

      const tx = await contract.removeWallet(walletAddress);
      
      toast.info('Transaction submitted', {
        description: `Hash: ${tx.hash.slice(0, 10)}...`
      });

      const receipt = await tx.wait();

      toast.success('Wallet removed successfully!', {
        description: `Block: ${receipt.blockNumber}`
      });

      setLoading(false);
      return {
        success: true,
        txHash: tx.hash,
        blockNumber: receipt.blockNumber
      };
    } catch (error: any) {
      console.error('Error removing wallet:', error);
      
      if (error.code === 'ACTION_REJECTED') {
        toast.error('Transaction cancelled');
      } else if (error.message?.includes('owner')) {
        toast.error('Access denied', {
          description: 'Only the contract owner can remove wallets'
        });
      } else {
        toast.error('Failed to remove wallet', {
          description: error.message || 'Unknown error'
        });
      }
      
      setLoading(false);
      return { success: false };
    }
  };

  const checkHealth = async (walletAddress: string) => {
    if (!address) {
      toast.error('Please connect your wallet first');
      return { success: false };
    }

    setLoading(true);
    try {
      const contract = await getContract();

      toast.info('Checking health...', {
        description: 'Please confirm in your wallet'
      });

      const tx = await contract.checkHealth(walletAddress);
      
      toast.info('Transaction submitted', {
        description: `Hash: ${tx.hash.slice(0, 10)}...`
      });

      const receipt = await tx.wait();

      // Parse HealthChecked event
      const healthCheckedEvent = receipt.logs
        .map((log: any) => {
          try {
            return contract.interface.parseLog(log);
          } catch {
            return null;
          }
        })
        .find((event: any) => event && event.name === 'HealthChecked');

      let healthFactor = 0;
      let status = 0;

      if (healthCheckedEvent) {
        healthFactor = Number(formatUnits(healthCheckedEvent.args.healthFactor, 18));
        status = Number(healthCheckedEvent.args.status);
      }

      const statusText = ['Recovered', 'Safe', 'Warning', 'Critical'][status] || 'Unknown';

      toast.success('Health checked!', {
        description: `Health Factor: ${healthFactor.toFixed(2)} - Status: ${statusText}`
      });

      setLoading(false);
      return {
        success: true,
        txHash: tx.hash,
        healthFactor,
        status,
        statusText
      };
    } catch (error: any) {
      console.error('Error checking health:', error);
      
      if (error.code === 'ACTION_REJECTED') {
        toast.error('Transaction cancelled');
      } else {
        toast.error('Failed to check health', {
          description: error.message || 'Unknown error'
        });
      }
      
      setLoading(false);
      return { success: false };
    }
  };

  const checkAllWallets = async () => {
    if (!address) {
      toast.error('Please connect your wallet first');
      return { success: false };
    }

    setLoading(true);
    try {
      const contract = await getContract();

      toast.info('Checking all wallets...', {
        description: 'Please confirm in your wallet'
      });

      const tx = await contract.checkAllWallets();
      
      toast.info('Transaction submitted', {
        description: `Hash: ${tx.hash.slice(0, 10)}...`
      });

      const receipt = await tx.wait();

      // Count HealthChecked events
      const events = receipt.logs
        .map((log: any) => {
          try {
            return contract.interface.parseLog(log);
          } catch {
            return null;
          }
        })
        .filter((event: any) => event && event.name === 'HealthChecked');

      toast.success('All wallets checked!', {
        description: `Checked ${events.length} wallet(s) - Block: ${receipt.blockNumber}`
      });

      setLoading(false);
      return {
        success: true,
        txHash: tx.hash,
        walletsChecked: events.length,
        blockNumber: receipt.blockNumber
      };
    } catch (error: any) {
      console.error('Error checking all wallets:', error);
      
      if (error.code === 'ACTION_REJECTED') {
        toast.error('Transaction cancelled');
      } else {
        toast.error('Failed to check all wallets', {
          description: error.message || 'Unknown error'
        });
      }
      
      setLoading(false);
      return { success: false };
    }
  };

  return {
    addWallet,
    removeWallet,
    checkHealth,
    checkAllWallets,
    loading
  };
}
