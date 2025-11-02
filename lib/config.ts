export const config = {
  priceUsdcWei: process.env.PRICE_USDC_WEI || '10000',
  baseRpcUrl: process.env.BASE_RPC_URL || 'https://sepolia.base.org',
  usdcTokenAddress: process.env.USDC_TOKEN_ADDRESS || '',
  recipientAddress: process.env.RECIPIENT_ADDRESS || '',
  baseUrl: process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000',
}

export const CHAIN_ID = 84532

