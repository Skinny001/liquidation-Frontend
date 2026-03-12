'use client';

import { useEffect, useState } from 'react';
import { useAccount } from 'wagmi';
import { contractInstance } from '@/lib/contract';

const OWNER_ADDRESS = process.env.NEXT_PUBLIC_OWNER_ADDRESS?.toLowerCase() || '';

export function useIsOwner() {
  const { address, isConnected } = useAccount();
  const [isOwner, setIsOwner] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function checkOwner() {
      if (!isConnected || !address) {
        setIsOwner(false);
        setIsLoading(false);
        return;
      }

      try {
        // Check from contract
        const contractOwner = await contractInstance.getOwner();
        const connectedAddress = address.toLowerCase();
        const ownerFromContract = contractOwner.toLowerCase();
        
        // Also check against env variable as fallback
        const isOwnerMatch = 
          connectedAddress === ownerFromContract || 
          connectedAddress === OWNER_ADDRESS;

        setIsOwner(isOwnerMatch);
        
        if (isOwnerMatch) {
          console.log('✅ Connected as contract owner');
        }
      } catch (error) {
        console.error('Error checking owner:', error);
        setIsOwner(false);
      } finally {
        setIsLoading(false);
      }
    }

    checkOwner();
  }, [address, isConnected]);

  return { isOwner, isLoading, ownerAddress: OWNER_ADDRESS };
}
