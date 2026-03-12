'use client';

import { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AlertTriangle, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { useAlerts } from '@/hooks/useContractQueries';
import { useContractEvents } from '@/hooks/useContractEvents';
import type { AlertEvent } from '@/types';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function AlertsPage() {
  const { data: allAlerts = [], isLoading, error, refetch } = useAlerts(10000); // Last 10k blocks
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'warning' | 'critical' | 'recovered'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [displayLimit, setDisplayLimit] = useState(50);

  // Set up event listeners for real-time alert updates
  useContractEvents({
    onWarningAlert: (wallet, healthFactor, blockNumber) => {
      console.log('Alerts page: Warning alert received', { wallet, healthFactor, blockNumber });
      refetch(); // Refresh alerts list
    },
    onCriticalAlert: (wallet, healthFactor, blockNumber) => {
      console.log('Alerts page: Critical alert received', { wallet, healthFactor, blockNumber });
      refetch(); // Refresh alerts list
    },
  });

  // Filter alerts
  const filteredAlerts = useMemo(() => {
    let filtered = [...allAlerts];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter((alert) =>
        alert.walletAddress.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Type filter
    if (filterType !== 'all') {
      filtered = filtered.filter((alert) => alert.alertType === filterType);
    }

    // Sort
    filtered.sort((a, b) => {
      if (sortOrder === 'newest') {
        return b.blockNumber - a.blockNumber;
      }
      return a.blockNumber - b.blockNumber;
    });

    return filtered.slice(0, displayLimit);
  }, [allAlerts, searchQuery, filterType, sortOrder, displayLimit]);

  // Stats
  const totalAlerts = allAlerts.length;
  const warningAlerts = allAlerts.filter((a) => a.alertType === 'warning').length;
  const criticalAlerts = allAlerts.filter((a) => a.alertType === 'critical').length;

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatTime = (timestamp: number) => {
    // If timestamp is in milliseconds (> year 2100 in seconds), use it directly
    // Otherwise, treat as seconds
    const msTimestamp = timestamp > 10000000000 ? timestamp : timestamp * 1000;
    return new Date(msTimestamp).toLocaleString();
  };

  const getAlertIcon = (alertType: string) => {
    switch (alertType) {
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'critical':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'recovered':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-blue-500" />;
    }
  };

  const getAlertColor = (alertType: string) => {
    switch (alertType) {
      case 'warning':
        return 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400';
      case 'critical':
        return 'bg-red-500/10 text-red-700 dark:text-red-400';
      case 'recovered':
        return 'bg-green-500/10 text-green-700 dark:text-green-400';
      default:
        return 'bg-blue-500/10 text-blue-700 dark:text-blue-400';
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-200px)] items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-lg font-medium text-foreground">Loading alerts from blockchain...</p>
          <p className="mt-2 text-sm text-muted-foreground">Fetching alert history</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex h-[calc(100vh-200px)] items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
          <p className="mt-4 text-lg font-medium text-foreground">Failed to load alerts</p>
          <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
          <Button onClick={() => refetch()} className="mt-4">
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Alerts</p>
              <p className="mt-2 text-3xl font-bold text-foreground">{totalAlerts}</p>
            </div>
            <AlertCircle className="h-8 w-8 text-blue-500" />
          </div>
        </Card>

        <Card className="bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Warnings</p>
              <p className="mt-2 text-3xl font-bold text-yellow-500">{warningAlerts}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-yellow-500" />
          </div>
        </Card>

        <Card className="bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Critical Alerts</p>
              <p className="mt-2 text-3xl font-bold text-red-500">{criticalAlerts}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex-1 space-y-2">
          <label className="text-sm font-medium text-foreground">Search Wallet</label>
          <Input
            placeholder="Enter wallet address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="max-w-md"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">Alert Type</label>
          <Select value={filterType} onValueChange={(value: any) => setFilterType(value)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="warning">Warnings</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="recovered">Recovered</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">Sort</label>
          <Select value={sortOrder} onValueChange={(value: any) => setSortOrder(value)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="oldest">Oldest First</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        {filteredAlerts.length > 0 ? (
          filteredAlerts.map((alert, index) => (
            <Card
              key={`${alert.walletAddress}-${alert.timestamp}-${index}`}
              className="bg-card p-6 hover:bg-muted/50 transition-colors border border-border"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 flex-1">
                  <div className="pt-1">{getAlertIcon(alert.alertType)}</div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge className={cn('capitalize', getAlertColor(alert.alertType))}>
                        {alert.alertType}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Block #{alert.blockNumber?.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Wallet:{' '}
                        <Link
                          href={`/wallet/${alert.walletAddress}`}
                          className="font-mono text-primary hover:underline"
                        >
                          {formatAddress(alert.walletAddress)}
                        </Link>
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>
                        Health Factor: <span className="font-semibold text-foreground">
                          {alert.healthFactor.toFixed(2)}
                        </span>
                      </span>
                      <span>Block #{alert.blockNumber}</span>
                      <span>{formatTime(alert.timestamp)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))
        ) : (
          <Card className="bg-card p-12 text-center">
            <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-lg font-medium text-muted-foreground">No alerts found</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Try adjusting your search or filter criteria
            </p>
          </Card>
        )}
      </div>

      {/* Load More */}
      {filteredAlerts.length === displayLimit && displayLimit < allAlerts.length && (
        <div className="flex justify-center pt-4">
          <Button
            variant="outline"
            onClick={() => setDisplayLimit((prev) => prev + 50)}
          >
            Load More Alerts
          </Button>
        </div>
      )}
    </div>
  );
}
