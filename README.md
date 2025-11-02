# x402-Powered Pay-Per-URL Shortener

A URL shortener built with Next.js 15, Prisma, and Neon Postgres, where each shortened link costs $0.01 USDC paid via the x402 Payment Required protocol.

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router + Server Actions)
- **Database**: Neon Postgres (serverless)
- **ORM**: Prisma
- **Payments**: x402 + USDC on Base Sepolia
- **Wallet**: Coinbase Wallet SDK
- **UI**: TailwindCSS
- **Hosting**: Vercel

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Neon Database

1. Go to [Neon Console](https://console.neon.tech/)
2. Create a new project
3. Copy your connection string (starts with `postgresql://`)
4. Add it to your `.env` file as `DATABASE_URL`

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` - Your Neon Postgres connection string
- `BASE_RPC_URL` - Base Sepolia RPC URL (default: https://sepolia.base.org)
- `RECIPIENT_ADDRESS` - Your Ethereum address to receive USDC payments
- `USDC_TOKEN_ADDRESS` - USDC token contract address on Base Sepolia
- `PRICE_USDC_WEI` - Price in wei (10000 = 0.01 USDC with 6 decimals)

### 4. Set Up Database

```bash
npx prisma db push
npx prisma generate
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔧 Configuration

### Base Sepolia Setup

1. **Get Testnet ETH**: Use [Base Sepolia Faucet](https://www.coinbase.com/faucets/base-ethereum-goerli-faucet)

2. **Get Testnet USDC**: 
   - Bridge from Ethereum Sepolia
   - Or request from testnet faucets
   - Standard USDC address on Base Sepolia: `0x036CbD53842c5426634e7929541eC2318f3dCF7e`

3. **Recipient Address**: 
   - Use your Ethereum wallet address (the one that will receive USDC payments)
   - This is the address clients will send USDC to
   - No private key needed - verification is done via RPC

### USDC Token Address

For Base Sepolia, use the testnet USDC contract address. You can find the latest address in Base documentation or deploy your own test token.

## 📡 API Endpoints

### POST /api/shorten

Creates a shortened URL. Returns 402 if payment is required.

**Request**:
```bash
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'
```

**Response (402 - Payment Required)**:
```json
{
  "error": "Payment required",
  "challenge": "x-402-challenge: ...",
  "amount": "10000",
  "resource": "/api/shorten",
  "recipientAddress": "0x..."
}
```

**Response (200 - Success)**:
```json
{
  "shortUrl": "http://localhost:3000/abc123"
}
```

### GET /:slug

Redirects to the original URL and tracks the click.

**Example**:
```bash
curl http://localhost:3000/abc123
```

**Response**: 302 redirect to original URL

### GET /api/user/:wallet

Returns user information and all their shortened links with click counts.

**Example**:
```bash
curl http://localhost:3000/api/user/0x1234...
```

**Response (200)**:
```json
{
  "wallet": "0x1234...",
  "totalLinks": 5,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "links": [
    {
      "id": "...",
      "slug": "abc123",
      "url": "https://example.com",
      "shortUrl": "http://localhost:3000/abc123",
      "txHash": "0x...",
      "clickCount": 42,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

## 🔄 Payment Flow

1. **Client sends request** → Server returns `402 Payment Required`
2. **Client triggers wallet** → User approves USDC transfer
3. **Client retries with proof** → Server verifies payment and creates link
4. **Success** → Short URL is returned

## 📁 Project Structure

```
/app
  /api
    /shorten
      route.ts          # API endpoint for URL shortening
    /user
      /[wallet]
        route.ts        # User dashboard endpoint
  /[slug]
    route.ts            # Redirect endpoint with click tracking
  /actions
    shorten.ts          # Server action for URL shortening
  page.tsx              # Main UI with payment flow
  layout.tsx            # Root layout
  globals.css           # Global styles
/lib
  prisma.ts             # Prisma client singleton
  x402-server.ts        # Server-side payment verification
  x402-client.ts        # Client-side payment helper
  config.ts             # Server config
  config-client.ts      # Client config
/utils
  slug.ts               # Random slug generator
/prisma
  schema.prisma         # Database schema
```

## 🗄️ Database Schema

```prisma
model User {
  id        String   @id @default(cuid())
  wallet    String   @unique
  links     Link[]
  createdAt DateTime @default(now())
}

model Link {
  id        String   @id @default(cuid())
  slug      String   @unique
  url       String   @db.Text
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  txHash    String   @unique
  clicks    Click[]
  createdAt DateTime @default(now())
}

model Click {
  id        String   @id @default(cuid())
  linkId    String
  link      Link     @relation(fields: [linkId], references: [id])
  ipAddress String?
  userAgent String?  @db.Text
  referer   String?  @db.Text
  country   String?
  createdAt DateTime @default(now())
}
```

## 🚀 Deployment to Vercel

1. Push your code to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add all environment variables in Vercel dashboard
4. Deploy!

**Important**: Make sure to set all environment variables in Vercel:
- `DATABASE_URL`
- `BASE_RPC_URL`
- `RECIPIENT_ADDRESS` (your wallet address to receive payments)
- `USDC_TOKEN_ADDRESS`
- `PRICE_USDC_WEI`
- `NEXT_PUBLIC_BASE_RPC_URL`
- `NEXT_PUBLIC_USDC_TOKEN_ADDRESS`
- `NEXT_PUBLIC_PRICE_USDC_WEI`
- `NEXT_PUBLIC_BASE_URL` (your Vercel domain)

## 🔐 Security Notes

- Never commit `.env` file
- Use environment variables for all sensitive config
- No private keys required - verification is done via public RPC calls
- The recipient address is just your wallet address (public information)

## 📚 Resources

- [x402 Documentation](https://www.x402.org/)
- [x402 GitHub](https://github.com/coinbase/x402)
- [Prisma Docs](https://www.prisma.io/docs)
- [Neon Docs](https://neon.tech/docs)
- [Next.js 15 Docs](https://nextjs.org/docs/app)
- [Base Sepolia Docs](https://docs.base.org/)

## 🎯 Future Extensions

The codebase is structured to easily add:
- Dashboard of past paid URLs per wallet
- Premium vanity slugs (priced at 10x)
- Bulk shorten endpoint `/api/bulk`
- QR code modal for mobile wallets
- Click analytics using middleware logging

## 📝 License

MIT

