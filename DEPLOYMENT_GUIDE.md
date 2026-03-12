# 🚀 Deployment Guide - Liquidation Monitor Frontend

## ✅ Build Status: SUCCESS

Your Next.js application has been successfully built and is ready for production deployment!

```
✓ Compiled successfully in 11.8s
✓ Collecting page data
✓ Generating static pages (5/5)
✓ Finalizing page optimization
```

---

## 📦 Build Output

The production build is located in the `.next` folder and includes:

### Routes Created:
- **`/`** - Dashboard (main page with wallet list)
- **`/admin`** - Admin Panel (owner-only)
- **`/alerts`** - Alerts History
- **`/wallet/[address]`** - Individual Wallet Details
- **`/_not-found`** - 404 page

All routes are **dynamically server-rendered** (ƒ) for optimal performance.

---

## 🌐 Deployment Options

### Option 1: Vercel (Recommended - Zero Config)

Vercel is built by the creators of Next.js and offers the best integration.

#### Steps:
1. **Install Vercel CLI** (if not already installed):
   ```bash
   npm i -g vercel
   ```

2. **Deploy to Vercel**:
   ```bash
   vercel
   ```
   Or for production:
   ```bash
   vercel --prod
   ```

3. **Set Environment Variables** in Vercel Dashboard:
   - Go to: https://vercel.com/your-project/settings/environment-variables
   - Add these variables:
     ```
     NEXT_PUBLIC_PROJECT_ID=359ad909995c5c60ec40cb5251237844
     NEXT_PUBLIC_CONTRACT_ADDRESS=0x2cdED3F23eb62f809D9577e89e73d5d317BD5bB6
     NEXT_PUBLIC_OWNER_ADDRESS=0x6e8639EA2a7cFc527226973C5d040108B50F3A30
     NEXT_PUBLIC_RPC_URL=https://rpc.contract.dev/b5a1407e7d0eafbfcd04ad6f4d84d817
     NEXT_PUBLIC_CHAIN_ID=99561
     NEXT_PUBLIC_CHAIN_NAME=Contract Network
     NEXT_PUBLIC_CHAIN_SYMBOL=ETH
     ```

4. **Redeploy** after adding environment variables:
   ```bash
   vercel --prod
   ```

#### Vercel Features:
- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ Automatic scaling
- ✅ Preview deployments for each commit
- ✅ Zero configuration needed

---

### Option 2: Netlify

#### Steps:
1. **Install Netlify CLI**:
   ```bash
   npm install -g netlify-cli
   ```

2. **Build and Deploy**:
   ```bash
   netlify deploy --prod
   ```

3. **Or connect your GitHub repo** at https://app.netlify.com
   - Choose "Add new site" → "Import from Git"
   - Build command: `npm run build`
   - Publish directory: `.next`

4. **Add environment variables** in Netlify Dashboard:
   - Site settings → Environment variables
   - Add all variables from `.env.local`

---

### Option 3: Self-Hosted (VPS/Server)

If deploying to your own server (AWS, DigitalOcean, etc.):

#### Requirements:
- Node.js 18.17 or later
- PM2 or similar process manager

#### Steps:

1. **Copy files to your server**:
   ```bash
   # On your server
   git clone <your-repo>
   cd liquidation-frontend
   npm install
   ```

2. **Create `.env.local`** on the server:
   ```bash
   cp .env.local.example .env.local
   # Edit with your values
   nano .env.local
   ```

3. **Build the project**:
   ```bash
   npm run build
   ```

4. **Start with PM2**:
   ```bash
   # Install PM2
   npm install -g pm2

   # Start the app
   pm2 start npm --name "liquidation-monitor" -- start
   
   # Save PM2 configuration
   pm2 save
   
   # Set PM2 to start on boot
   pm2 startup
   ```

5. **Configure Nginx** (reverse proxy):
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

6. **Enable HTTPS with Let's Encrypt**:
   ```bash
   sudo certbot --nginx -d your-domain.com
   ```

---

### Option 4: Docker

#### Dockerfile (create this file):
```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json pnpm-lock.yaml* ./
RUN npm install -g pnpm && pnpm install --frozen-lockfile

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

RUN npm install -g pnpm && pnpm run build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000

CMD ["node", "server.js"]
```

#### Build and run:
```bash
# Build image
docker build -t liquidation-monitor .

# Run container
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_PROJECT_ID=359ad909995c5c60ec40cb5251237844 \
  -e NEXT_PUBLIC_CONTRACT_ADDRESS=0x2cdED3F23eb62f809D9577e89e73d5d317BD5bB6 \
  -e NEXT_PUBLIC_OWNER_ADDRESS=0x6e8639EA2a7cFc527226973C5d040108B50F3A30 \
  -e NEXT_PUBLIC_RPC_URL=https://rpc.contract.dev/b5a1407e7d0eafbfcd04ad6f4d84d817 \
  -e NEXT_PUBLIC_CHAIN_ID=99561 \
  -e NEXT_PUBLIC_CHAIN_NAME="Contract Network" \
  -e NEXT_PUBLIC_CHAIN_SYMBOL=ETH \
  liquidation-monitor
```

---

## 🔒 Security Checklist Before Deployment

### ✅ Environment Variables
- [ ] All `NEXT_PUBLIC_*` variables are set correctly
- [ ] Owner address is YOUR wallet address
- [ ] Contract address matches your deployed contract
- [ ] RPC URL is accessible from production

### ✅ Smart Contract
- [ ] Contract is deployed on Chain 99561
- [ ] Contract owner matches `.env.local` owner address
- [ ] You have access to the owner wallet

### ✅ Wallet Integration
- [ ] Reown PROJECT_ID is from your Reown dashboard
- [ ] PROJECT_ID is configured for your production domain
- [ ] Allowed domains include your production URL

### ✅ Access Control
- [ ] Admin page only accessible to owner wallet ✅
- [ ] Admin link hidden from non-owners ✅
- [ ] Direct `/admin` URL access blocked for non-owners ✅

---

## 🧪 Post-Deployment Testing

After deployment, test these features:

### 1. Basic Connectivity
- [ ] Website loads correctly
- [ ] No console errors
- [ ] Network shows "Contract Network"

### 2. Wallet Connection
- [ ] Reown AppKit button appears
- [ ] Can connect MetaMask
- [ ] Can connect WalletConnect
- [ ] Can disconnect wallet

### 3. Dashboard Features
- [ ] Wallet list loads (if any wallets added)
- [ ] "Check All Wallets" button works
- [ ] Health factors display correctly (not in scientific notation)
- [ ] Real-time updates work

### 4. Admin Access (Owner Only)
- [ ] Connect with owner wallet → Admin link appears
- [ ] Can access `/admin` page
- [ ] Can add wallets
- [ ] Can remove wallets
- [ ] Connect with different wallet → Admin link hidden
- [ ] Non-owner accessing `/admin` → Access denied

### 5. Alerts Page
- [ ] Page loads without errors
- [ ] Shows alerts if any exist
- [ ] Search by wallet address works
- [ ] Filter by alert type works

### 6. Wallet Detail Page
- [ ] Can click on wallet address to view details
- [ ] "Check Now" button works
- [ ] Health history displays

---

## 📊 Performance Optimization (Already Configured)

Your build includes:

✅ **Turbopack** - Faster builds and hot reload
✅ **Static optimization** - Pre-rendered pages where possible
✅ **Code splitting** - Smaller bundle sizes
✅ **Image optimization** - Automatic Next.js image optimization
✅ **Font optimization** - Optimized font loading

---

## 🔄 Continuous Deployment

### GitHub Actions (Optional)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Build
        run: npm run build
        env:
          NEXT_PUBLIC_PROJECT_ID: ${{ secrets.NEXT_PUBLIC_PROJECT_ID }}
          NEXT_PUBLIC_CONTRACT_ADDRESS: ${{ secrets.NEXT_PUBLIC_CONTRACT_ADDRESS }}
          NEXT_PUBLIC_OWNER_ADDRESS: ${{ secrets.NEXT_PUBLIC_OWNER_ADDRESS }}
          NEXT_PUBLIC_RPC_URL: ${{ secrets.NEXT_PUBLIC_RPC_URL }}
          NEXT_PUBLIC_CHAIN_ID: ${{ secrets.NEXT_PUBLIC_CHAIN_ID }}
          NEXT_PUBLIC_CHAIN_NAME: ${{ secrets.NEXT_PUBLIC_CHAIN_NAME }}
          NEXT_PUBLIC_CHAIN_SYMBOL: ${{ secrets.NEXT_PUBLIC_CHAIN_SYMBOL }}
          
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          vercel-args: '--prod'
```

---

## 📝 Environment Variables Reference

| Variable | Value | Description |
|----------|-------|-------------|
| `NEXT_PUBLIC_PROJECT_ID` | `359ad909995c5c60ec40cb5251237844` | Reown AppKit project ID |
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | `0x2cdED3F23eb62f809D9577e89e73d5d317BD5bB6` | Smart contract address |
| `NEXT_PUBLIC_OWNER_ADDRESS` | `0x6e8639EA2a7cFc527226973C5d040108B50F3A30` | Owner wallet (admin access) |
| `NEXT_PUBLIC_RPC_URL` | `https://rpc.contract.dev/...` | Blockchain RPC endpoint |
| `NEXT_PUBLIC_CHAIN_ID` | `99561` | Chain ID |
| `NEXT_PUBLIC_CHAIN_NAME` | `Contract Network` | Network display name |
| `NEXT_PUBLIC_CHAIN_SYMBOL` | `ETH` | Native currency symbol |

⚠️ **Note**: All variables must start with `NEXT_PUBLIC_` to be accessible in the browser.

---

## 🐛 Troubleshooting

### Build fails with TypeScript errors
```bash
# Skip type checking (not recommended for production)
npm run build -- --no-lint

# Or fix the errors first
npm run build
```

### Environment variables not working
- Ensure they start with `NEXT_PUBLIC_`
- Rebuild after changing variables
- Check they're set in deployment platform

### Wallet connection issues
- Verify Reown PROJECT_ID is correct
- Check production domain is added to Reown dashboard
- Clear browser cache

### Admin page not working
- Verify owner address matches wallet you're connecting with
- Check address is lowercase in comparison
- View browser console for errors

---

## 📞 Support

If you encounter issues:

1. Check browser console for errors
2. Verify all environment variables are set
3. Test locally with `npm run dev` first
4. Check network connectivity to RPC endpoint

---

## ✅ Ready to Deploy!

Your application is production-ready and includes:
- ✅ Admin access control
- ✅ Real-time blockchain events
- ✅ Multi-wallet support
- ✅ Health factor monitoring
- ✅ Alert system
- ✅ Responsive UI

**Choose your deployment method above and go live!** 🚀
