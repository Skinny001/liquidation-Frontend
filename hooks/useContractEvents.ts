'use client';

import { useEffect } from 'react';
import { contractInstance } from '@/lib/contract';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

interface EventCallbacks {
  onWalletAdded?: (wallet: string) => void;
  onWalletRemoved?: (wallet: string) => void;
  onHealthChecked?: (wallet: string, healthFactor: number, status: number) => void;
  onWarningAlert?: (wallet: string, healthFactor: number, blockNumber: number) => void;
  onCriticalAlert?: (wallet: string, healthFactor: number, blockNumber: number) => void;
}

export function useContractEvents(callbacks?: EventCallbacks) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const contract = contractInstance.getContract();
    if (!contract) return;

    // Listen for WalletAdded events
    const handleWalletAdded = (wallet: string, event: any) => {
      console.log('🆕 Wallet Added:', wallet);
      toast.success('Wallet Added', {
        description: `${wallet.slice(0, 6)}...${wallet.slice(-4)} is now being monitored`
      });
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['walletCount'] });
      
      callbacks?.onWalletAdded?.(wallet);
    };

    // Listen for WalletRemoved events
    const handleWalletRemoved = (wallet: string, event: any) => {
      console.log('🗑️ Wallet Removed:', wallet);
      toast.info('Wallet Removed', {
        description: `${wallet.slice(0, 6)}...${wallet.slice(-4)} is no longer monitored`
      });
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['walletCount'] });
      
      callbacks?.onWalletRemoved?.(wallet);
    };

    // Listen for HealthChecked events
    const handleHealthChecked = (wallet: string, healthFactor: bigint, status: bigint, event: any) => {
      const hf = Number(healthFactor) / 1e18;
      const statusNum = Number(status);
      
      console.log('💓 Health Checked:', { wallet, healthFactor: hf, status: statusNum });
      
      // Invalidate queries to refresh health data
      queryClient.invalidateQueries({ queryKey: ['walletHealth', wallet] });
      queryClient.invalidateQueries({ queryKey: ['healthHistory', wallet] });
      
      callbacks?.onHealthChecked?.(wallet, hf, statusNum);
    };

    // Listen for WarningAlert events
    const handleWarningAlert = (wallet: string, healthFactor: bigint, blockNumber: bigint, event: any) => {
      const hf = Number(healthFactor) / 1e18;
      const block = Number(blockNumber);
      
      console.log('⚠️ Warning Alert:', { wallet, healthFactor: hf, blockNumber: block });
      
      toast.warning('Warning Alert', {
        description: `${wallet.slice(0, 6)}...${wallet.slice(-4)} health factor: ${hf.toFixed(2)}`,
        duration: 8000,
      });
      
      // Invalidate alerts queries
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      queryClient.invalidateQueries({ queryKey: ['walletAlerts', wallet] });
      
      callbacks?.onWarningAlert?.(wallet, hf, block);
    };

    // Listen for CriticalAlert events
    const handleCriticalAlert = (wallet: string, healthFactor: bigint, blockNumber: bigint, event: any) => {
      const hf = Number(healthFactor) / 1e18;
      const block = Number(blockNumber);
      
      console.log('🚨 Critical Alert:', { wallet, healthFactor: hf, blockNumber: block });
      
      toast.error('Critical Alert', {
        description: `${wallet.slice(0, 6)}...${wallet.slice(-4)} health factor: ${hf.toFixed(2)} - URGENT!`,
        duration: 10000,
      });
      
      // Invalidate alerts queries
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      queryClient.invalidateQueries({ queryKey: ['walletAlerts', wallet] });
      
      callbacks?.onCriticalAlert?.(wallet, hf, block);
    };

    // Attach event listeners
    contract.on('WalletAdded', handleWalletAdded);
    contract.on('WalletRemoved', handleWalletRemoved);
    contract.on('HealthChecked', handleHealthChecked);
    contract.on('WarningAlert', handleWarningAlert);
    contract.on('CriticalAlert', handleCriticalAlert);

    // Cleanup function
    return () => {
      contract.removeListener('WalletAdded', handleWalletAdded);
      contract.removeListener('WalletRemoved', handleWalletRemoved);
      contract.removeListener('HealthChecked', handleHealthChecked);
      contract.removeListener('WarningAlert', handleWarningAlert);
      contract.removeListener('CriticalAlert', handleCriticalAlert);
    };
  }, [queryClient, callbacks]);
}
