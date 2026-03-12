'use client';

import { useEffect } from 'react';
import { contractInstance } from '@/lib/contract';
import { useBlockNumber } from '@/hooks/useContractQueries';
import { Badge } from '@/components/ui/badge';
import { Activity } from 'lucide-react';

export function NetworkStatus() {
  const { data: blockNumber, isLoading, isError } = useBlockNumber();

  useEffect(() => {
    // Initialize contract on mount
    contractInstance.initialize().catch((error) => {
      console.error('Failed to initialize contract:', error);
    });
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <div className="h-2 w-2 animate-pulse rounded-full bg-yellow-500" />
        <span>Connecting...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <div className="h-2 w-2 rounded-full bg-red-500" />
        <span className="text-red-500">Disconnected</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2 text-sm">
        <div className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
        <span className="text-foreground">Stagenet Connected</span>
      </div>
      <Badge variant="outline" className="gap-1">
        <Activity className="h-3 w-3" />
        Block #{blockNumber?.toLocaleString()}
      </Badge>
    </div>
  );
}
