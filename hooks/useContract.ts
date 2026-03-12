'use client';

import { useEffect, useState } from 'react';
import { contractInstance } from '@/lib/contract';

export function useContract() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initContract = async () => {
      try {
        await contractInstance.initialize();
        setIsInitialized(true);
      } catch (err) {
        console.error('Failed to initialize contract:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize contract');
        // Fall back to mock data for demo purposes
        setIsInitialized(true);
      }
    };

    initContract();
  }, []);

  return {
    isInitialized,
    error,
    contract: contractInstance,
  };
}
