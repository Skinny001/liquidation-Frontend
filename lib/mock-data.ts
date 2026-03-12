import type { WalletData, AlertEvent, HealthHistoryPoint } from '@/types';

export const mockWallets: WalletData[] = [
  {
    address: '0x1234567890abcdef1234567890abcdef12345678',
    healthFactor: 1.85,
    status: 'safe',
    lastCheckTime: Date.now(),
    trend: 'up',
    previousHealthFactor: 1.75,
  },
  {
    address: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
    healthFactor: 1.42,
    status: 'warning',
    lastCheckTime: Date.now() - 5000,
    trend: 'down',
    previousHealthFactor: 1.55,
  },
  {
    address: '0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
    healthFactor: 1.07,
    status: 'critical',
    lastCheckTime: Date.now() - 10000,
    trend: 'down',
    previousHealthFactor: 1.15,
  },
  {
    address: '0xcafecafecafecafecafecafecafecafecafecafe',
    healthFactor: 2.1,
    status: 'safe',
    lastCheckTime: Date.now() - 15000,
    trend: 'stable',
    previousHealthFactor: 2.1,
  },
  {
    address: '0x9876543210fedcba9876543210fedcba98765432',
    healthFactor: 1.32,
    status: 'warning',
    lastCheckTime: Date.now() - 20000,
    trend: 'down',
    previousHealthFactor: 1.45,
  },
  {
    address: '0xfedcbafedcbafedcbafedcbafedcbafedcbafed',
    healthFactor: 1.62,
    status: 'safe',
    lastCheckTime: Date.now() - 25000,
    trend: 'up',
    previousHealthFactor: 1.5,
  },
];

export const mockAlerts: AlertEvent[] = [
  {
    walletAddress: '0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
    healthFactor: 1.07,
    status: 'critical',
    alertType: 'critical',
    blockNumber: 5428901,
    timestamp: Date.now() - 2000,
  },
  {
    walletAddress: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
    healthFactor: 1.42,
    status: 'warning',
    alertType: 'warning',
    blockNumber: 5428895,
    timestamp: Date.now() - 30000,
  },
  {
    walletAddress: '0x1234567890abcdef1234567890abcdef12345678',
    healthFactor: 1.85,
    status: 'safe',
    alertType: 'recovered',
    blockNumber: 5428890,
    timestamp: Date.now() - 60000,
  },
  {
    walletAddress: '0x9876543210fedcba9876543210fedcba98765432',
    healthFactor: 1.32,
    status: 'warning',
    alertType: 'warning',
    blockNumber: 5428880,
    timestamp: Date.now() - 120000,
  },
  {
    walletAddress: '0xcafecafecafecafecafecafecafecafecafecafe',
    healthFactor: 1.95,
    status: 'safe',
    alertType: 'recovered',
    blockNumber: 5428870,
    timestamp: Date.now() - 180000,
  },
  {
    walletAddress: '0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
    healthFactor: 1.35,
    status: 'warning',
    alertType: 'warning',
    blockNumber: 5428860,
    timestamp: Date.now() - 240000,
  },
];

export const mockHealthHistory: Record<string, HealthHistoryPoint[]> = {
  '0x1234567890abcdef1234567890abcdef12345678': [
    { blockNumber: 5428750, healthFactor: 1.5, timestamp: Date.now() - 600000, status: 'safe' },
    { blockNumber: 5428760, healthFactor: 1.55, timestamp: Date.now() - 540000, status: 'safe' },
    { blockNumber: 5428770, healthFactor: 1.62, timestamp: Date.now() - 480000, status: 'safe' },
    { blockNumber: 5428780, healthFactor: 1.7, timestamp: Date.now() - 420000, status: 'safe' },
    { blockNumber: 5428790, healthFactor: 1.75, timestamp: Date.now() - 360000, status: 'safe' },
    { blockNumber: 5428800, healthFactor: 1.8, timestamp: Date.now() - 300000, status: 'safe' },
    { blockNumber: 5428810, healthFactor: 1.85, timestamp: Date.now() - 240000, status: 'safe' },
  ],
  '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd': [
    { blockNumber: 5428750, healthFactor: 1.8, timestamp: Date.now() - 600000, status: 'safe' },
    { blockNumber: 5428760, healthFactor: 1.75, timestamp: Date.now() - 540000, status: 'safe' },
    { blockNumber: 5428770, healthFactor: 1.65, timestamp: Date.now() - 480000, status: 'safe' },
    { blockNumber: 5428780, healthFactor: 1.55, timestamp: Date.now() - 420000, status: 'warning' },
    { blockNumber: 5428790, healthFactor: 1.48, timestamp: Date.now() - 360000, status: 'warning' },
    { blockNumber: 5428800, healthFactor: 1.45, timestamp: Date.now() - 300000, status: 'warning' },
    { blockNumber: 5428810, healthFactor: 1.42, timestamp: Date.now() - 240000, status: 'warning' },
  ],
  '0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef': [
    { blockNumber: 5428750, healthFactor: 1.95, timestamp: Date.now() - 600000, status: 'safe' },
    { blockNumber: 5428760, healthFactor: 1.85, timestamp: Date.now() - 540000, status: 'safe' },
    { blockNumber: 5428770, healthFactor: 1.65, timestamp: Date.now() - 480000, status: 'warning' },
    { blockNumber: 5428780, healthFactor: 1.45, timestamp: Date.now() - 420000, status: 'warning' },
    { blockNumber: 5428790, healthFactor: 1.25, timestamp: Date.now() - 360000, status: 'critical' },
    { blockNumber: 5428800, healthFactor: 1.15, timestamp: Date.now() - 300000, status: 'critical' },
    { blockNumber: 5428810, healthFactor: 1.07, timestamp: Date.now() - 240000, status: 'critical' },
  ],
};

export function getWalletStats(address: string) {
  const history = mockHealthHistory[address] || [];
  const alerts = mockAlerts.filter((a) => a.walletAddress === address);

  return {
    address,
    currentHealthFactor: history.length > 0 ? history[history.length - 1].healthFactor : 1.5,
    lowestHealthFactor: Math.min(...history.map((h) => h.healthFactor)),
    highestHealthFactor: Math.max(...history.map((h) => h.healthFactor)),
    timesInDanger: history.filter((h) => h.healthFactor < 1.1).length,
    recoveryCount: alerts.filter((a) => a.alertType === 'recovered').length,
    lastCheckedAt: history.length > 0 ? history[history.length - 1].timestamp : Date.now(),
    alertCount: alerts.length,
  };
}
