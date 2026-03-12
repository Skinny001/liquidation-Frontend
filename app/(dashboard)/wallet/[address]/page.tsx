'use client';

import { useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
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
  CheckCircle2,
  Activity,
  RefreshCw,
} from 'lucide-react';
import { useWalletHealth, useHealthHistory, useWalletAlerts } from '@/hooks/useContractQueries';
import { useContractEvents } from '@/hooks/useContractEvents';
import { useContractWrite } from '@/hooks/useContractWrite';
import type { HealthStatus } from '@/types';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function WalletDetailPage() {
  const params = useParams();
  const address = params.address as string;

  const { checkHealth, loading: checkHealthLoading } = useContractWrite();  const [timeRange, setTimeRange] = useState<'100' | '1000' | 'all'>('all');

  // Fetch real data from blockchain
  const { 
    data: walletData, 
    isLoading: isLoadingWallet, 
    error: walletError,
    refetch: refetchWallet 
  } = useWalletHealth(address);
  
  const { 
    data: allHistory = [], 
    isLoading: isLoadingHistory, 
    error: historyError,
    refetch: refetchHistory 
  } = useHealthHistory(address);
  
  const { 
    data: alerts = [], 
    isLoading: isLoadingAlerts, 
    error: alertsError,
    refetch: refetchAlerts 
  } = useWalletAlerts(address);

  // Set up event listeners for real-time updates
  useContractEvents({
    onHealthChecked: (wallet, healthFactor, status) => {
      if (wallet.toLowerCase() === address.toLowerCase()) {
        console.log('Wallet detail: Health checked event', { wallet, healthFactor, status });
        refetchWallet();
        refetchHistory();
      }
    },
    onWarningAlert: (wallet, healthFactor, blockNumber) => {
      if (wallet.toLowerCase() === address.toLowerCase()) {
        refetchAlerts();
      }
    },
    onCriticalAlert: (wallet, healthFactor, blockNumber) => {
      if (wallet.toLowerCase() === address.toLowerCase()) {
        refetchAlerts();
      }
    },
  });

  // Handler for "Check Now" button
  const handleCheckNow = async () => {
    const result = await checkHealth(address);
    if (result.success) {
      // Refresh data after successful check
      setTimeout(() => {
        refetchWallet();
        refetchHistory();
      }, 1000);
    }
  };

  // Filter history based on time range
  const history = useMemo(() => {
    if (timeRange === '100') {
      return allHistory.slice(-100);
    } else if (timeRange === '1000') {
      return allHistory.slice(-1000);
    }
    return allHistory;
  }, [allHistory, timeRange]);

  const currentHealthFactor = walletData?.healthFactor ?? 0;
  const currentStatus: HealthStatus = walletData?.status ?? 'safe';

  // Calculate stats from real data
  const stats = useMemo(() => {
    if (allHistory.length === 0) {
      return {
        address,
        currentHealthFactor,
        lowestHealthFactor: currentHealthFactor,
        highestHealthFactor: currentHealthFactor,
        timesInDanger: 0,
        recoveryCount: 0,
        lastCheckedAt: Date.now(),
        alertCount: alerts.length,
      };
    }

    const healthFactors = allHistory.map(h => h.healthFactor);
    const lowestHealthFactor = Math.min(...healthFactors);
    const highestHealthFactor = Math.max(...healthFactors);
    
    // Count times health factor dropped below 1.5
    let timesInDanger = 0;
    let inDanger = false;
    for (const point of allHistory) {
      if (!inDanger && point.healthFactor < 1.5) {
        timesInDanger++;
        inDanger = true;
      } else if (inDanger && point.healthFactor >= 1.5) {
        inDanger = false;
      }
    }

    // Count recoveries (transitions from danger to safe)
    let recoveryCount = 0;
    for (let i = 1; i < allHistory.length; i++) {
      if (allHistory[i - 1].healthFactor < 1.5 && allHistory[i].healthFactor >= 1.5) {
        recoveryCount++;
      }
    }

    const lastCheckedAt = allHistory.length > 0 
      ? allHistory[allHistory.length - 1].timestamp 
      : Date.now();

    return {
      address,
      currentHealthFactor,
      lowestHealthFactor,
      highestHealthFactor,
      timesInDanger,
      recoveryCount,
      lastCheckedAt,
      alertCount: alerts.length,
    };
  }, [address, currentHealthFactor, allHistory, alerts]);

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 10)}...${addr.slice(-8)}`;
  };

  const formatTime = (timestamp: number) => {
    // If timestamp is in milliseconds (> year 2100 in seconds), use it directly
    // Otherwise, treat as seconds
    const msTimestamp = timestamp > 10000000000 ? timestamp : timestamp * 1000;
    return new Date(msTimestamp).toLocaleString();
  };

  // Loading state
  if (isLoadingWallet || isLoadingHistory || isLoadingAlerts) {
    return (
      <div className="flex h-[calc(100vh-200px)] items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-lg font-medium text-foreground">Loading wallet data from blockchain...</p>
          <p className="mt-2 text-sm text-muted-foreground">Fetching health history and alerts</p>
        </div>
      </div>
    );
  }

  // Error state
  const error = walletError || historyError || alertsError;
  if (error) {
    return (
      <div className="flex h-[calc(100vh-200px)] items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
          <p className="mt-4 text-lg font-medium text-foreground">Failed to load wallet data</p>
          <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
          <div className="mt-4 flex gap-2 justify-center">
            <Button onClick={() => {
              refetchWallet();
              refetchHistory();
              refetchAlerts();
            }}>
              Try Again
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">Back to Dashboard</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: HealthStatus) => {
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

  const getStatusIcon = (status: HealthStatus) => {
    switch (status) {
      case 'safe':
        return <CheckCircle2 className="h-6 w-6 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="h-6 w-6 text-yellow-500" />;
      case 'critical':
        return <AlertTriangle className="h-6 w-6 text-red-500" />;
      case 'recovered':
        return <CheckCircle2 className="h-6 w-6 text-blue-500" />;
    }
  };

  const getHealthColor = (healthFactor: number) => {
    if (healthFactor >= 1.5) return 'text-green-500';
    if (healthFactor >= 1.1) return 'text-yellow-500';
    if (healthFactor >= 1.05) return 'text-orange-500';
    return 'text-red-500';
  };

  return (
    <div className="space-y-6 p-6">
      {/* Status Card */}
      <Card className="bg-card p-6 border-l-4 border-l-primary">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            {getStatusIcon(currentStatus)}
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-foreground">
                Health Factor: <span className={cn('', getHealthColor(currentHealthFactor))}>
                  {currentHealthFactor.toFixed(2)}
                </span>
              </h2>
              <p className="text-sm font-mono text-muted-foreground">{formatAddress(address)}</p>
              <Badge className={cn('capitalize', getStatusColor(currentStatus))}>
                {currentStatus}
              </Badge>
            </div>
          </div>
          <div className="text-right space-y-2">
            <p className="text-sm text-muted-foreground">Last Updated</p>
            <p className="mt-1 text-sm font-medium text-foreground">
              {history.length > 0 ? formatTime(history[history.length - 1].timestamp) : 'N/A'}
            </p>
            <Button 
              onClick={handleCheckNow} 
              disabled={checkHealthLoading}
              size="sm"
              className="mt-2"
            >
              {checkHealthLoading ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Checking...
                </>
              ) : (
                <>
                  <Activity className="h-4 w-4 mr-2" />
                  Check Now
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>

      {/* Health Factor Chart */}
      <Card className="bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground">Health Factor History</h3>
          <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="100">Last 100 Blocks</SelectItem>
              <SelectItem value="1000">Last 1000 Blocks</SelectItem>
              <SelectItem value="all">All History</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={history}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis
              dataKey="blockNumber"
              stroke="var(--color-muted-foreground)"
              tick={{ fontSize: 12 }}
            />
            <YAxis
              stroke="var(--color-muted-foreground)"
              tick={{ fontSize: 12 }}
              domain={[0.5, 2.5]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-card)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
              }}
              labelStyle={{ color: 'var(--color-foreground)' }}
              formatter={(value: any) => [value.toFixed(2), 'Health Factor']}
            />
            <Legend
              wrapperStyle={{ color: 'var(--color-foreground)' }}
              verticalAlign="bottom"
              height={36}
            />
            
            {/* Reference Lines */}
            <ReferenceLine
              y={1.05}
              stroke="var(--color-destructive)"
              strokeDasharray="5 5"
              label={{
                value: 'Critical (1.05)',
                position: 'right',
                fill: 'var(--color-destructive)',
                fontSize: 12,
              }}
            />
            <ReferenceLine
              y={1.1}
              stroke="var(--color-chart-4)"
              strokeDasharray="5 5"
              label={{
                value: 'Danger (1.1)',
                position: 'right',
                fill: 'var(--color-chart-4)',
                fontSize: 12,
              }}
            />
            <ReferenceLine
              y={1.5}
              stroke="var(--color-chart-1)"
              strokeDasharray="5 5"
              label={{
                value: 'Safe (1.5)',
                position: 'right',
                fill: 'var(--color-chart-1)',
                fontSize: 12,
              }}
            />
            
            <Line
              type="monotone"
              dataKey="healthFactor"
              stroke="var(--color-primary)"
              dot={false}
              strokeWidth={2}
              name="Health Factor"
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card p-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Lowest Health Factor</p>
            <p className={cn('text-3xl font-bold', getHealthColor(stats.lowestHealthFactor))}>
              {stats.lowestHealthFactor.toFixed(2)}
            </p>
          </div>
        </Card>

        <Card className="bg-card p-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Highest Health Factor</p>
            <p className={cn('text-3xl font-bold', getHealthColor(stats.highestHealthFactor))}>
              {stats.highestHealthFactor.toFixed(2)}
            </p>
          </div>
        </Card>

        <Card className="bg-card p-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Times in Danger</p>
            <p className="text-3xl font-bold text-yellow-500">{stats.timesInDanger}</p>
          </div>
        </Card>

        <Card className="bg-card p-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Recoveries</p>
            <p className="text-3xl font-bold text-green-500">{stats.recoveryCount}</p>
          </div>
        </Card>
      </div>

      {/* Alert History */}
      <Card className="bg-card">
        <div className="border-b border-border px-6 py-4">
          <h3 className="font-semibold text-foreground">Alert History for This Wallet</h3>
        </div>

        {alerts.length > 0 ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <TableHead>Alert Type</TableHead>
                  <TableHead className="text-right">Health Factor</TableHead>
                  <TableHead className="text-right">Block</TableHead>
                  <TableHead className="text-right">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alerts.map((alert, index) => (
                  <TableRow key={index} className="border-border hover:bg-muted/50">
                    <TableCell>
                      <Badge className={cn('capitalize', getStatusColor(alert.alertType as HealthStatus))}>
                        {alert.alertType}
                      </Badge>
                    </TableCell>
                    <TableCell className={cn('text-right font-bold', getHealthColor(alert.healthFactor))}>
                      {alert.healthFactor.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right text-sm font-mono text-muted-foreground">
                      {alert.blockNumber?.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {formatTime(alert.timestamp)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="px-6 py-12 text-center">
            <Activity className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-lg font-medium text-muted-foreground">No alerts for this wallet</p>
          </div>
        )}
      </Card>

      {/* Back Button */}
      <div className="flex justify-center pt-4">
        <Link href="/">
          <Button variant="outline">Back to Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
