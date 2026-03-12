# Liquidation Monitor Dashboard

A comprehensive DeFi dashboard for monitoring Aave borrower liquidation risk on Stagenet testnet.

## Features

- **Dashboard**: Overview of all monitored wallets with health factor status
- **Real-time Monitoring**: Health factor tracking with color-coded status indicators
- **Alert History**: Complete event log of liquidation warnings and recoveries
- **Wallet Details**: Deep dive analysis with historical health factor charts
- **Auto-refresh**: 30-second interval health checks with manual override
- **Responsive Design**: Mobile-friendly interface with dark theme

## Status Indicators

- **Safe** (Green): Health Factor ≥ 1.5
- **Warning** (Yellow): Health Factor 1.1 - 1.5
- **Critical** (Red): Health Factor < 1.05
- **Recovered** (Blue): Position recovered from danger

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Styling**: TailwindCSS
- **Components**: shadcn/ui
- **Blockchain**: ethers.js v6
- **Charts**: Recharts
- **Theme**: Dark theme with Slate palette

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm (or npm/yarn)

### Installation

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env.local
   ```
   
   Update the following in `.env.local`:
   - `NEXT_PUBLIC_CONTRACT_ADDRESS`: Your Liquidation Monitor contract address
   - `NEXT_PUBLIC_STAGENET_RPC`: Stagenet RPC endpoint URL

3. **Start development server**:
   ```bash
   pnpm dev
   ```

4. **Open in browser**:
   Navigate to `http://localhost:3000`

## Project Structure

```
├── app/
│   ├── (dashboard)/
│   │   ├── layout.tsx           # Sidebar navigation layout
│   │   ├── page.tsx             # Dashboard overview
│   │   ├── alerts/
│   │   │   └── page.tsx         # Alert history
│   │   └── wallet/
│   │       └── [address]/
│   │           └── page.tsx     # Wallet detail page
│   ├── layout.tsx               # Root layout with providers
│   └── page.tsx                 # Root redirect
├── components/
│   └── ui/                      # shadcn/ui components
├── hooks/
│   └── useContract.ts           # Contract initialization hook
├── lib/
│   ├── contract.ts              # Smart contract utilities
│   ├── mock-data.ts             # Mock data for development
│   └── utils.ts                 # Utility functions
├── types/
│   └── index.ts                 # TypeScript types
└── public/                      # Static assets
```

## Pages

### Dashboard (/)
Main overview page showing:
- Summary cards (Total Wallets, Warnings, Critical Alerts, Last Check Time)
- Sortable wallet table with health factors and status
- Search and pagination
- Auto-refresh toggle (30 seconds)
- Manual "Check Now" button for each wallet

### Alerts (/alerts)
Event log page with:
- Alert statistics (Total, Warnings, Critical)
- Filter by wallet address, alert type, and date range
- Real-time alert cards with health factor data
- Infinite scroll pagination
- Links to wallet detail pages

### Wallet Details (/wallet/[address])
Deep analysis page with:
- Current health factor and status indicator
- Health factor history chart with reference lines:
  - Red dashed: Critical threshold (1.05)
  - Orange dashed: Danger threshold (1.1)
  - Green dashed: Safe threshold (1.5)
- Time range selector (100/1000 blocks or all-time)
- Wallet statistics (lowest, highest, times in danger, recoveries)
- Alert history table for the wallet
- Back button to dashboard

## Smart Contract Integration

The application expects a contract with the following interface:

```solidity
function getMonitoredWallets() external view returns (address[])
function getHealthFactor(address wallet) external view returns (uint256 healthFactor, uint8 status)
function checkHealth(address wallet) external returns (uint256 healthFactor, uint8 status)

event HealthChecked(address indexed wallet, uint256 healthFactor, uint8 status, uint256 blockNumber)
event WarningAlert(address indexed wallet, uint256 healthFactor, uint256 blockNumber)
event CriticalAlert(address indexed wallet, uint256 healthFactor, uint256 blockNumber)
event PositionSafe(address indexed wallet, uint256 healthFactor, uint256 blockNumber)
```

### Health Factor Encoding

Health factors are encoded as uint256 scaled by 1e18. The contract status codes are:
- 0: Recovered
- 1: Safe
- 2: Warning
- 3: Critical

## Development

### Mock Data

The application includes comprehensive mock data in `lib/mock-data.ts` for development and testing. This allows you to:
- Test UI/UX without a deployed contract
- Simulate different health factor scenarios
- Preview all alert types and wallet states

### Building

```bash
pnpm build
```

### Deployment

The application can be deployed to Vercel with a single click:

```bash
vercel deploy
```

Or manually:
1. Build the project: `pnpm build`
2. Start production server: `pnpm start`

## API Routes

Currently, the application uses client-side contract calls via ethers.js. To add backend support, create API routes in `app/api/`.

## Future Enhancements

- WebSocket support for real-time health factor updates
- User preferences and notification settings
- Historical data export (CSV/JSON)
- Custom threshold configuration
- Multi-chain support
- Portfolio-level liquidation risk analytics
- Email/Telegram alert integrations

## Troubleshooting

### "Contract not initialized"
- Ensure `NEXT_PUBLIC_CONTRACT_ADDRESS` is set in `.env.local`
- Verify the contract address is valid on Stagenet
- Check that the RPC endpoint is accessible

### Mock data showing instead of real data
- Verify your contract address and RPC endpoint configuration
- Check browser console for initialization errors
- The app falls back to mock data automatically if contract initialization fails

## Contributing

To contribute, create a new branch and submit a pull request with your changes.

## License

MIT
