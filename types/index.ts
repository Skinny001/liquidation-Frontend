export type HealthStatus = 'safe' | 'warning' | 'critical' | 'recovered';

export interface WalletData {
  address: string;
  healthFactor: number;
  status: HealthStatus;
  lastCheckTime: number;
  trend?: 'up' | 'down' | 'stable';
  previousHealthFactor?: number;
}

export interface HealthCheckEvent {
  walletAddress: string;
  healthFactor: number;
  status: HealthStatus;
  blockNumber: number;
  timestamp: number;
  blockTimestamp?: number;
}

export interface AlertEvent extends HealthCheckEvent {
  alertType: 'warning' | 'critical' | 'recovered';
}

export interface WalletStats {
  address: string;
  currentHealthFactor: number;
  lowestHealthFactor: number;
  highestHealthFactor: number;
  timesInDanger: number;
  recoveryCount: number;
  lastCheckedAt: number;
  alertCount: number;
}

export interface HealthHistoryPoint {
  blockNumber: number;
  healthFactor: number;
  timestamp: number;
  status: HealthStatus;
}
