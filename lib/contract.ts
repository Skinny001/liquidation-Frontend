import { Contract, JsonRpcProvider, BrowserProvider, Log, TransactionReceipt, formatUnits } from 'ethers';
import type { HealthStatus, HealthCheckEvent } from '@/types';

const LIQUIDATION_MONITOR_ABI = [
  'function getMonitoredWallets() external view returns (address[])',
  'function getHealthFactor(address wallet) external view returns (uint256 healthFactor, uint8 status)',
  'function checkHealth(address wallet) external returns (uint256 healthFactor, uint8 status)',
  'function lastHealthFactor(address wallet) external view returns (uint256)',
  'function getWalletCount() external view returns (uint256)',
  'function isMonitored(address wallet) external view returns (bool)',
  'function dangerThreshold() external view returns (uint256)',
  'function criticalThreshold() external view returns (uint256)',
  'function owner() external view returns (address)',
  'function checkAllWallets() external',
  'function addWallet(address wallet) external',
  'function removeWallet(address wallet) external',
  'event HealthChecked(address indexed wallet, uint256 healthFactor, uint8 status)',
  'event WarningAlert(address indexed wallet, uint256 healthFactor, uint256 blockNumber)',
  'event CriticalAlert(address indexed wallet, uint256 healthFactor, uint256 blockNumber)',
  'event PositionSafe(address indexed wallet, uint256 healthFactor)',
  'event WalletAdded(address indexed wallet)',
  'event WalletRemoved(address indexed wallet)',
];

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || '0x2cdED3F23eb62f809D9577e89e73d5d317BD5bB6';
const RPC_URL = process.env.NEXT_PUBLIC_STAGENET_RPC || 'https://rpc.contract.dev/b5a1407e7d0eafbfcd04ad6f4d84d817';
const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID) || 99561;

export class LiquidationMonitorContract {
  private contract: Contract | null = null;
  private provider: JsonRpcProvider | BrowserProvider | null = null;
  private initializationPromise: Promise<void> | null = null;

  constructor() {
    // Auto-initialize on construction
    if (typeof window !== 'undefined') {
      this.initializationPromise = this.initialize();
    }
  }

  async initialize(providerUrl?: string) {
    try {
      const rpcUrl = providerUrl || RPC_URL;
      this.provider = new JsonRpcProvider(rpcUrl, {
        chainId: CHAIN_ID,
        name: process.env.NEXT_PUBLIC_CHAIN_NAME || 'Stagenet',
      });

      this.contract = new Contract(CONTRACT_ADDRESS, LIQUIDATION_MONITOR_ABI, this.provider);
      await this.provider.getBlockNumber();
      console.log('Contract initialized successfully');
    } catch (error) {
      console.error('Failed to initialize contract:', error);
      throw error;
    }
  }

  private async ensureInitialized() {
    if (this.initializationPromise) {
      await this.initializationPromise;
    }
    if (!this.contract || !this.provider) {
      await this.initialize();
    }
  }

  async connectWallet(): Promise<BrowserProvider | null> {
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      return null;
    }

    try {
      const browserProvider = new BrowserProvider((window as any).ethereum);
      await browserProvider.send('eth_requestAccounts', []);
      const signer = await browserProvider.getSigner();
      this.contract = new Contract(CONTRACT_ADDRESS, LIQUIDATION_MONITOR_ABI, signer);
      this.provider = browserProvider;
      return browserProvider;
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      return null;
    }
  }

  getProvider(): JsonRpcProvider | BrowserProvider | null {
    return this.provider;
  }

  getContract(): Contract | null {
    return this.contract;
  }

  async getBlockNumber(): Promise<number> {
    await this.ensureInitialized();
    if (!this.provider) throw new Error('Provider not initialized');
    return await this.provider.getBlockNumber();
  }

  async getMonitoredWallets(): Promise<string[]> {
    await this.ensureInitialized();
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.getMonitoredWallets();
  }

  async getOwner(): Promise<string> {
    await this.ensureInitialized();
    if (!this.contract) throw new Error('Contract not initialized');
    return await this.contract.owner();
  }

  async getHealthFactor(walletAddress: string): Promise<{ healthFactor: number; status: HealthStatus; lastHealthFactor?: number }> {
    await this.ensureInitialized();
    if (!this.contract) throw new Error('Contract not initialized');
    const [healthFactorRaw, statusCode] = await this.contract.getHealthFactor(walletAddress);
    const healthFactor = Number(formatUnits(healthFactorRaw, 18));
    const status = this.getStatusFromCode(Number(statusCode));
    
    let lastHealthFactor: number | undefined;
    try {
      const lastRaw = await this.contract.lastHealthFactor(walletAddress);
      lastHealthFactor = Number(formatUnits(lastRaw, 18));
    } catch (e) {}
    
    return { healthFactor, status, lastHealthFactor };
  }

  async checkHealth(walletAddress: string): Promise<{ healthFactor: number; status: HealthStatus }> {
    await this.ensureInitialized();
    if (!this.contract) throw new Error('Contract not initialized');
    const tx = await this.contract.checkHealth(walletAddress);
    const receipt: TransactionReceipt = await tx.wait();
    const healthCheckedTopic = this.contract.interface.getEvent('HealthChecked')?.topicHash;
    const event = receipt?.logs.find((log: Log) => log.topics[0] === healthCheckedTopic);
    
    if (event) {
      const parsed = this.contract.interface.parseLog({ topics: [...event.topics], data: event.data });
      if (parsed) {
        const healthFactor = Number(formatUnits(parsed.args[1], 18));
        const status = this.getStatusFromCode(Number(parsed.args[2]));
        return { healthFactor, status };
      }
    }
    return await this.getHealthFactor(walletAddress);
  }

  private getStatusFromCode(code: number): HealthStatus {
    switch (code) {
      case 0: return 'recovered';
      case 1: return 'safe';
      case 2: return 'warning';
      case 3: return 'critical';
      default: return 'safe';
    }
  }

  async getHealthCheckedEvents(fromBlock: number, toBlock: number | string = 'latest', walletAddress?: string): Promise<HealthCheckEvent[]> {
    await this.ensureInitialized();
    if (!this.contract) throw new Error('Contract not initialized');
    try {
      const filter = walletAddress ? this.contract.filters.HealthChecked(walletAddress) : this.contract.filters.HealthChecked();
      const events = await this.contract.queryFilter(filter, fromBlock, toBlock);
      return events.map((event: any) => ({
        walletAddress: event.args[0],
        wallet: event.args[0],
        healthFactor: Number(formatUnits(event.args[1], 18)),
        status: this.getStatusFromCode(Number(event.args[2])),
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash,
        timestamp: 0,
      }));
    } catch (error) {
      console.error('Failed to get HealthChecked events:', error);
      return [];
    }
  }

  async getWarningAlerts(fromBlock: number, toBlock: number | string = 'latest', walletAddress?: string) {
    await this.ensureInitialized();
    if (!this.contract) throw new Error('Contract not initialized');
    try {
      const filter = walletAddress ? this.contract.filters.WarningAlert(walletAddress) : this.contract.filters.WarningAlert();
      const events = await this.contract.queryFilter(filter, fromBlock, toBlock);
      return events.map((event: any) => ({
        wallet: event.args[0],
        walletAddress: event.args[0],
        healthFactor: Number(formatUnits(event.args[1], 18)),
        blockNumber: Number(event.args[2]),
        transactionHash: event.transactionHash,
        alertType: 'warning' as const,
      }));
    } catch (error) {
      console.error('Failed to get Warning alerts:', error);
      return [];
    }
  }

  async getCriticalAlerts(fromBlock: number, toBlock: number | string = 'latest', walletAddress?: string) {
    await this.ensureInitialized();
    if (!this.contract) throw new Error('Contract not initialized');
    try {
      const filter = walletAddress ? this.contract.filters.CriticalAlert(walletAddress) : this.contract.filters.CriticalAlert();
      const events = await this.contract.queryFilter(filter, fromBlock, toBlock);
      return events.map((event: any) => ({
        wallet: event.args[0],
        walletAddress: event.args[0],
        healthFactor: Number(formatUnits(event.args[1], 18)),
        blockNumber: Number(event.args[2]),
        transactionHash: event.transactionHash,
        alertType: 'critical' as const,
      }));
    } catch (error) {
      console.error('Failed to get Critical alerts:', error);
      return [];
    }
  }

  async getPositionSafeEvents(fromBlock: number, toBlock: number | string = 'latest', walletAddress?: string) {
    await this.ensureInitialized();
    if (!this.contract) throw new Error('Contract not initialized');
    try {
      const filter = walletAddress ? this.contract.filters.PositionSafe(walletAddress) : this.contract.filters.PositionSafe();
      const events = await this.contract.queryFilter(filter, fromBlock, toBlock);
      return events.map((event: any) => ({
        wallet: event.args[0],
        walletAddress: event.args[0],
        healthFactor: Number(event.args[1]) / 1e18,
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash,
        alertType: 'recovered' as const,
      }));
    } catch (error) {
      console.error('Failed to get PositionSafe events:', error);
      return [];
    }
  }

  onHealthChecked(callback: (wallet: string, healthFactor: number, status: HealthStatus) => void) {
    if (!this.contract) throw new Error('Contract not initialized');
    this.contract.on('HealthChecked', (wallet, healthFactorRaw, statusCode) => {
      callback(wallet, Number(healthFactorRaw) / 1e18, this.getStatusFromCode(Number(statusCode)));
    });
  }

  onWarningAlert(callback: (wallet: string, healthFactor: number, blockNumber: number) => void) {
    if (!this.contract) throw new Error('Contract not initialized');
    this.contract.on('WarningAlert', (wallet, healthFactorRaw, blockNumber) => {
      callback(wallet, Number(healthFactorRaw) / 1e18, Number(blockNumber));
    });
  }

  onCriticalAlert(callback: (wallet: string, healthFactor: number, blockNumber: number) => void) {
    if (!this.contract) throw new Error('Contract not initialized');
    this.contract.on('CriticalAlert', (wallet, healthFactorRaw, blockNumber) => {
      callback(wallet, Number(healthFactorRaw) / 1e18, Number(blockNumber));
    });
  }

  removeAllListeners() {
    if (!this.contract) return;
    this.contract.removeAllListeners();
  }
}

export const contractInstance = new LiquidationMonitorContract();
export { CONTRACT_ADDRESS, RPC_URL, CHAIN_ID };
