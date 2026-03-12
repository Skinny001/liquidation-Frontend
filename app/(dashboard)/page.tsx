'use client';

import { useState, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Clock,
  Wallet,
  RefreshCw,
  ArrowRight,
  Activity,
} from 'lucide-react';
import { useMonitoredWallets } from '@/hooks/useContractQueries';
import { useContractEvents } from '@/hooks/useContractEvents';
import { useContractWrite } from '@/hooks/useContractWrite';
import { useIsOwner } from '@/hooks/useIsOwner';
import type { WalletData } from '@/types';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function DashboardPage() {
  const { data: wallets = [], isLoading, error, refetch } = useMonitoredWallets();
  const { checkHealth, checkAllWallets, loading: checkAllLoading } = useContractWrite();
  const { isOwner } = useIsOwner();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'healthFactor' | 'status' | 'time'>('healthFactor');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Set up event listeners for real-time updates
  useContractEvents({
    onHealthChecked: (wallet, healthFactor, status) => {
      console.log('Dashboard: Health checked event', { wallet, healthFactor, status });
      refetch(); // Refresh wallet list when health is checked
    },
    onWalletAdded: (wallet) => {
      console.log('Dashboard: Wallet added event', wallet);
      refetch(); // Refresh wallet list when wallet is added
    },
    onWalletRemoved: (wallet) => {
      console.log('Dashboard: Wallet removed event', wallet);
      refetch(); // Refresh wallet list when wallet is removed
    },
  });

  // Handler for "Check All Wallets" button
  const handleCheckAllWallets = async () => {
    const result = await checkAllWallets();
    if (result.success) {
      // Refresh wallet data after successful check
      setTimeout(() => refetch(), 1000);
    }
  };

  // Filter wallets based on search query
  const filteredWallets = wallets.filter((wallet) =>
    wallet.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Sort wallets
  const sortedWallets = [...filteredWallets].sort((a, b) => {
    let compareValue = 0;

    switch (sortBy) {
      case 'healthFactor':
        compareValue = a.healthFactor - b.healthFactor;
        break;
      case 'status':
        const statusOrder = { safe: 3, warning: 2, critical: 1, recovered: 0 };
        compareValue =
          (statusOrder[a.status] || 0) - (statusOrder[b.status] || 0);
        break;
      case 'time':
        compareValue = a.lastCheckTime - b.lastCheckTime;
        break;
    }

    return sortOrder === 'asc' ? compareValue : -compareValue;
  });

  // Paginate
  const paginatedWallets = sortedWallets.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(sortedWallets.length / itemsPerPage);

  // Summary stats
  const totalWallets = wallets.length;
  const warningCount = wallets.filter((w) => w.status === 'warning').length;
  const criticalCount = wallets.filter((w) => w.status === 'critical').length;

  const handleCheckNow = useCallback(async (walletAddress: string) => {
    try {
      await checkHealth(walletAddress);
    } catch (error) {
      console.error('Failed to check health:', error);
    }
  }, [checkHealth]);

  const getStatusColor = (status: WalletData['status']) => {
    switch (status) {
      case 'safe':
        return 'bg-green-500/10 text-green-700 dark:text-green-400';
      case 'warning':
        return 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400';
      case 'critical':
        return 'bg-red-500/10 text-red-700 dark:text-red-400';
      case 'recovered':
        return 'bg-blue-500/10 text-blue-700 dark:text-blue-400';
    }
  };

  const getHealthColor = (healthFactor: number) => {
    if (healthFactor >= 1.5) return 'text-green-500';
    if (healthFactor >= 1.1) return 'text-yellow-500';
    if (healthFactor >= 1.05) return 'text-orange-500';
    return 'text-red-500';
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (seconds < 60) return `${seconds}s ago`;
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="text-center">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-4 text-lg font-medium text-foreground">Loading wallets from blockchain...</p>
          <p className="mt-2 text-sm text-muted-foreground">Connecting to Stagenet testnet</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md text-center">
          <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
          <p className="mt-4 text-lg font-medium text-foreground">Failed to load wallet data</p>
          <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
          <div className="mt-4 rounded-lg bg-muted p-4 text-left text-sm">
            <p className="font-medium">Troubleshooting:</p>
            <ul className="mt-2 list-inside list-disc space-y-1 text-muted-foreground">
              <li>Check your internet connection</li>
              <li>Verify RPC URL is accessible</li>
              <li>Contract: {process.env.NEXT_PUBLIC_CONTRACT_ADDRESS}</li>
              <li>Network: Stagenet (Chain ID: {process.env.NEXT_PUBLIC_CHAIN_ID})</li>
            </ul>
          </div>
          <Button onClick={() => refetch()} className="mt-4">
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  // Empty state - no wallets being monitored
  if (wallets.length === 0) {
    return (
      <div className="space-y-6 p-6">
        {/* Summary Cards showing zeros */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Wallets</p>
                <p className="mt-2 text-3xl font-bold text-foreground">0</p>
              </div>
              <Wallet className="h-8 w-8 text-muted-foreground" />
            </div>
          </Card>

          <Card className="bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Warnings</p>
                <p className="mt-2 text-3xl font-bold text-yellow-500">0</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-yellow-500" />
            </div>
          </Card>

          <Card className="bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Critical Alerts</p>
                <p className="mt-2 text-3xl font-bold text-red-500">0</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </Card>

          <Card className="bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Auto-refresh</p>
                <p className="mt-2 text-sm font-semibold text-green-500">ON</p>
              </div>
              <Clock className="h-8 w-8 text-green-500" />
            </div>
          </Card>
        </div>

        {/* Empty state message */}
        <Card className="bg-card p-12">
          <div className="text-center">
            <Wallet className="mx-auto h-16 w-16 text-muted-foreground opacity-50" />
            <h3 className="mt-4 text-xl font-semibold text-foreground">No Wallets Being Monitored</h3>
            <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
              Connected to the blockchain successfully, but no wallet addresses are currently being monitored.
            </p>
            <Button onClick={() => refetch()} variant="outline" className="mt-6">
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </Card>

        {/* Add Wallet Card - Only for Owner */}
        {isOwner && (
          <div className="max-w-2xl mx-auto">
            <Card className="bg-card p-6 border-2 border-primary/20">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  Manage Monitored Wallets
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Add or remove wallets from the admin panel
                </p>
                <Link href="/admin">
                  <Button className="gap-2">
                    <Wallet className="h-4 w-4" />
                    Go to Admin Panel
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Wallets</p>
              <p className="mt-2 text-3xl font-bold text-foreground">{totalWallets}</p>
            </div>
            <Wallet className="h-8 w-8 text-muted-foreground" />
          </div>
        </Card>

        <Card className="bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Active Warnings</p>
              <p className="mt-2 text-3xl font-bold text-yellow-500">{warningCount}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-yellow-500" />
          </div>
        </Card>

        <Card className="bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Critical Alerts</p>
              <p className="mt-2 text-3xl font-bold text-red-500">{criticalCount}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
        </Card>

        <Card className="bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Last Check</p>
              <p className="mt-2 text-xl font-bold text-foreground">
                Auto-refresh ON
              </p>
              <p className="text-xs text-muted-foreground">Every 30s</p>
            </div>
            <Clock className="h-8 w-8 text-muted-foreground" />
          </div>
        </Card>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex-1">
          <Input
            placeholder="Search wallet address..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="max-w-md"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={handleCheckAllWallets}
            className="gap-2"
            disabled={checkAllLoading || wallets.length === 0}
          >
            {checkAllLoading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                <Activity className="h-4 w-4" />
                Check All Wallets
              </>
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="gap-2"
            disabled={isLoading}
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            Refresh All
          </Button>
        </div>
      </div>

      {/* Wallets Table */}
      <Card className="bg-card">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border">
                <TableHead className="cursor-pointer">
                  <button
                    onClick={() => {
                      setSortBy('time');
                      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                    }}
                    className="flex items-center gap-1 hover:text-foreground"
                  >
                    Wallet Address
                  </button>
                </TableHead>
                <TableHead className="cursor-pointer text-right">
                  <button
                    onClick={() => {
                      setSortBy('healthFactor');
                      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                    }}
                    className="ml-auto flex items-center gap-1 hover:text-foreground"
                  >
                    Health Factor
                  </button>
                </TableHead>
                <TableHead className="cursor-pointer">
                  <button
                    onClick={() => {
                      setSortBy('status');
                      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                    }}
                    className="flex items-center gap-1 hover:text-foreground"
                  >
                    Status
                  </button>
                </TableHead>
                <TableHead className="text-right">Trend</TableHead>
                <TableHead className="text-right">Last Check</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedWallets.map((wallet) => (
                <TableRow
                  key={wallet.address}
                  className="border-border hover:bg-muted/50 transition-colors"
                >
                  <TableCell className="font-mono text-sm">
                    <Link
                      href={`/wallet/${wallet.address}`}
                      className="text-primary hover:underline"
                    >
                      {formatAddress(wallet.address)}
                    </Link>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={cn('font-bold', getHealthColor(wallet.healthFactor))}>
                      {wallet.healthFactor.toFixed(2)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge className={cn('capitalize', getStatusColor(wallet.status))}>
                      {wallet.status === 'critical' && (
                        <span className="inline-block h-2 w-2 rounded-full bg-current mr-1 animate-pulse" />
                      )}
                      {wallet.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {wallet.trend === 'up' && (
                      <TrendingUp className="ml-auto inline h-5 w-5 text-green-500" />
                    )}
                    {wallet.trend === 'down' && (
                      <TrendingDown className="ml-auto inline h-5 w-5 text-red-500" />
                    )}
                    {wallet.trend === 'stable' && (
                      <ArrowRight className="ml-auto inline h-5 w-5 text-gray-500" />
                    )}
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {formatTime(wallet.lastCheckTime)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCheckNow(wallet.address)}
                      className="gap-1"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Check
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <div className="text-sm text-muted-foreground">
            Showing {paginatedWallets.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{' '}
            {Math.min(currentPage * itemsPerPage, sortedWallets.length)} of {sortedWallets.length}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
