'use client'

export const clientConfig = {
  baseRpcUrl: process.env.NEXT_PUBLIC_BASE_RPC_URL || 'https://sepolia.base.org',
  usdcTokenAddress: process.env.NEXT_PUBLIC_USDC_TOKEN_ADDRESS || '',
  priceUsdcWei: process.env.NEXT_PUBLIC_PRICE_USDC_WEI || '10000',
  baseUrl: typeof window !== 'undefined' ? window.location.origin : '',
}

