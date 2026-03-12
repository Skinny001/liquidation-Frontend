'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contractInstance } from '@/lib/contract';
import type { WalletData, HealthStatus } from '@/types';

// Hook to fetch all monitored wallets with their health factors
export function useMonitoredWallets() {
  return useQuery({
    queryKey: ['monitoredWallets'],
    queryFn: async () => {
      const addresses = await contractInstance.getMonitoredWallets();
      
      // Fetch health factor for each wallet
      const walletsData: WalletData[] = await Promise.all(
        addresses.map(async (address) => {
          try {
            const { healthFactor, status, lastHealthFactor } = await contractInstance.getHealthFactor(address);
            
            // Determine trend
            let trend: 'up' | 'down' | 'stable' = 'stable';
            if (lastHealthFactor) {
              if (healthFactor > lastHealthFactor) trend = 'up';
              else if (healthFactor < lastHealthFactor) trend = 'down';
            }
            
            return {
              address,
              healthFactor,
              previousHealthFactor: lastHealthFactor,
              status,
              lastCheckTime: Date.now(),
              trend,
            };
          } catch (error) {
            console.error(`Failed to get health factor for ${address}:`, error);
            return {
              address,
              healthFactor: 0,
              status: 'safe' as HealthStatus,
              lastCheckTime: Date.now(),
              trend: 'stable' as const,
            };
          }
        })
      );
      
      return walletsData;
    },
    refetchInterval: 30000, // Refetch every 30 seconds
    staleTime: 20000, // Consider data stale after 20 seconds
  });
}

// Hook to fetch health factor for a single wallet
export function useWalletHealth(address: string) {
  return useQuery({
    queryKey: ['walletHealth', address],
    queryFn: async () => {
      return await contractInstance.getHealthFactor(address);
    },
    refetchInterval: 30000,
    enabled: !!address,
  });
}

// Hook to manually check health (write operation)
export function useCheckHealth() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (walletAddress: string) => {
      return await contractInstance.checkHealth(walletAddress);
    },
    onSuccess: (data, walletAddress) => {
      // Invalidate queries to refetch data
      queryClient.invalidateQueries({ queryKey: ['monitoredWallets'] });
      queryClient.invalidateQueries({ queryKey: ['walletHealth', walletAddress] });
    },
  });
}

// Hook to fetch block number
export function useBlockNumber() {
  return useQuery({
    queryKey: ['blockNumber'],
    queryFn: async () => {
      return await contractInstance.getBlockNumber();
    },
    refetchInterval: 10000, // Refetch every 10 seconds
  });
}

// Hook to fetch health checked events for a wallet
export function useHealthHistory(address: string, blocksBack: number = 10000) {
  return useQuery({
    queryKey: ['healthHistory', address, blocksBack],
    queryFn: async () => {
      const currentBlock = await contractInstance.getBlockNumber();
      const fromBlock = Math.max(0, currentBlock - blocksBack);
      
      const events = await contractInstance.getHealthCheckedEvents(fromBlock, 'latest', address);
      
      // Sort by block number
      return events.sort((a, b) => a.blockNumber - b.blockNumber);
    },
    enabled: !!address,
    staleTime: 60000, // Data is good for 1 minute
  });
}

// Hook to fetch all alerts (warnings + critical + recovered)
export function useAlerts(blocksBack: number = 10000) {
  return useQuery({
    queryKey: ['alerts', blocksBack],
    queryFn: async () => {
      const currentBlock = await contractInstance.getBlockNumber();
      const fromBlock = Math.max(0, currentBlock - blocksBack);
      
      const [warnings, criticals, recovered] = await Promise.all([
        contractInstance.getWarningAlerts(fromBlock, 'latest'),
        contractInstance.getCriticalAlerts(fromBlock, 'latest'),
        contractInstance.getPositionSafeEvents(fromBlock, 'latest'),
      ]);
      
      // Combine and sort by block number (newest first)
      const allAlerts = [...warnings, ...criticals, ...recovered]
        .sort((a, b) => b.blockNumber - a.blockNumber)
        .map((alert) => ({
          ...alert,
          walletAddress: alert.wallet,
          timestamp: Date.now(), // You can fetch actual timestamp if needed
        }));
      
      return allAlerts;
    },
    refetchInterval: 30000,
    staleTime: 20000,
  });
}

// Hook to fetch alerts for a specific wallet
export function useWalletAlerts(address: string, blocksBack: number = 10000) {
  return useQuery({
    queryKey: ['walletAlerts', address, blocksBack],
    queryFn: async () => {
      const currentBlock = await contractInstance.getBlockNumber();
      const fromBlock = Math.max(0, currentBlock - blocksBack);
      
      const [warnings, criticals, recovered] = await Promise.all([
        contractInstance.getWarningAlerts(fromBlock, 'latest', address),
        contractInstance.getCriticalAlerts(fromBlock, 'latest', address),
        contractInstance.getPositionSafeEvents(fromBlock, 'latest', address),
      ]);
      
      const allAlerts = [...warnings, ...criticals, ...recovered]
        .sort((a, b) => b.blockNumber - a.blockNumber)
        .map((alert) => ({
          ...alert,
          walletAddress: alert.wallet,
          timestamp: Date.now(),
        }));
      
      return allAlerts;
    },
    enabled: !!address,
    staleTime: 60000,
  });
}
