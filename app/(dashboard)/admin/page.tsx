'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Shield, Wallet, Trash2, Plus, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useIsOwner } from '@/hooks/useIsOwner';
import { useContractWrite } from '@/hooks/useContractWrite';
import { useMonitoredWallets } from '@/hooks/useContractQueries';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

export default function AdminPage() {
  const { address, isConnected } = useAccount();
  const { isOwner, isLoading: ownerLoading, ownerAddress } = useIsOwner();
  const { data: wallets = [], isLoading: walletsLoading, refetch } = useMonitoredWallets();
  const { addWallet, removeWallet, loading } = useContractWrite();

  const [newWalletAddress, setNewWalletAddress] = useState('');
  const [validationError, setValidationError] = useState('');

  // Validate Ethereum address
  const validateAddress = (addr: string): boolean => {
    if (!addr) {
      setValidationError('Address is required');
      return false;
    }
    
    if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) {
      setValidationError('Invalid Ethereum address format');
      return false;
    }

    setValidationError('');
    return true;
  };

  const handleAddWallet = async () => {
    if (!validateAddress(newWalletAddress)) {
      return;
    }

    const result = await addWallet(newWalletAddress);
    
    if (result.success) {
      setNewWalletAddress('');
      refetch(); // Refresh wallet list
    }
  };

  const handleRemoveWallet = async (walletAddress: string) => {
    if (!confirm(`Are you sure you want to stop monitoring ${walletAddress}?`)) {
      return;
    }

    const result = await removeWallet(walletAddress);
    
    if (result.success) {
      refetch(); // Refresh wallet list
    }
  };

  // Show loading state while checking owner
  if (ownerLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  // Not connected
  if (!isConnected) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-6 w-6" />
              Admin Panel
            </CardTitle>
            <CardDescription>Manage monitored wallets</CardDescription>
          </CardHeader>
          <CardContent>
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Please connect your wallet to access the admin panel.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Not owner
  if (!isOwner) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-6 w-6" />
              Admin Panel
            </CardTitle>
            <CardDescription>Manage monitored wallets</CardDescription>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Access denied. Only the contract owner can access this page.
                <div className="mt-2 text-sm">
                  <div>Connected: <code className="bg-muted px-1 py-0.5 rounded">{address}</code></div>
                  <div>Owner: <code className="bg-muted px-1 py-0.5 rounded">{ownerAddress}</code></div>
                </div>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Owner view
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Admin Panel
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage monitored wallets and system settings
          </p>
        </div>
        <Badge variant="outline" className="flex items-center gap-2">
          <Shield className="h-3 w-3" />
          Connected as Owner
        </Badge>
      </div>

      {/* Add Wallet Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Add Wallet to Monitor
          </CardTitle>
          <CardDescription>
            Add a new wallet address to monitor for liquidation risks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="wallet-address">Wallet Address</Label>
              <div className="flex gap-2">
                <Input
                  id="wallet-address"
                  placeholder="0x..."
                  value={newWalletAddress}
                  onChange={(e) => {
                    setNewWalletAddress(e.target.value);
                    setValidationError('');
                  }}
                  className={validationError ? 'border-destructive' : ''}
                  disabled={loading}
                />
                <Button 
                  onClick={handleAddWallet} 
                  disabled={loading || !newWalletAddress}
                  className="flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Add Wallet
                    </>
                  )}
                </Button>
              </div>
              {validationError && (
                <p className="text-sm text-destructive">{validationError}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Monitored Wallets Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5" />
                Monitored Wallets
              </CardTitle>
              <CardDescription>
                Currently monitoring {wallets.length} wallet{wallets.length !== 1 ? 's' : ''}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={walletsLoading}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${walletsLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {walletsLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : wallets.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Wallet className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No wallets being monitored yet.</p>
              <p className="text-sm">Add your first wallet above to get started.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {wallets.map((wallet) => (
                <div
                  key={wallet.address}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Wallet className="h-5 w-5 text-muted-foreground" />
                    <code className="text-sm font-mono">{wallet.address}</code>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleRemoveWallet(wallet.address)}
                    disabled={loading}
                    className="flex items-center gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contract Info Card */}
      <Card>
        <CardHeader>
          <CardTitle>Contract Information</CardTitle>
          <CardDescription>View contract configuration</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Contract Address:</span>
              <code className="font-mono">{process.env.NEXT_PUBLIC_CONTRACT_ADDRESS}</code>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Chain ID:</span>
              <code className="font-mono">{process.env.NEXT_PUBLIC_CHAIN_ID}</code>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Owner Address:</span>
              <code className="font-mono">{ownerAddress}</code>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
