'use client'

import { encodeFunctionData } from 'viem'
import { getProvider } from './wallet'

const BASE_SEPOLIA_CHAIN_ID = '0x14a34'
const BASE_SEPOLIA_CHAIN_ID_DECIMAL = 84532

const BASE_SEPOLIA_NETWORK = {
  chainId: BASE_SEPOLIA_CHAIN_ID,
  chainName: 'Base Sepolia',
  nativeCurrency: {
    name: 'Ether',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: ['https://sepolia.base.org'],
  blockExplorerUrls: ['https://sepolia-explorer.base.org'],
}

const USDC_ABI = [
  {
    constant: false,
    type: 'function',
    name: 'transfer',
    inputs: [
      { name: '_to', type: 'address' },
      { name: '_value', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
] as const

async function switchToBaseSepolia(provider: any): Promise<void> {
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: BASE_SEPOLIA_CHAIN_ID }],
    })
  } catch (switchError: any) {
    if (switchError.code === 4902) {
      try {
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [BASE_SEPOLIA_NETWORK],
        })
      } catch (addError) {
        throw new Error('Failed to add Base Sepolia network. Please add it manually to your wallet.')
      }
    } else {
      throw new Error('Failed to switch to Base Sepolia network. Please switch manually.')
    }
  }
}

export async function payWithX402(
  amountWei: string,
  recipientAddress: string,
  usdcTokenAddress: string,
  wallet: string
): Promise<{ txHash: string; wallet: string }> {
  const provider = getProvider()
  
  if (!provider) {
    throw new Error('No wallet provider available')
  }

  const accounts = await provider.request({ method: 'eth_accounts' })
  if (!accounts || accounts.length === 0 || accounts[0] !== wallet) {
    throw new Error('Wallet not connected or account changed')
  }

  await switchToBaseSepolia(provider)

  const currentChainId = await provider.request({ method: 'eth_chainId' })
  if (currentChainId !== BASE_SEPOLIA_CHAIN_ID) {
    throw new Error('Please switch to Base Sepolia network in your wallet')
  }

  const amount = BigInt(amountWei)
  const usdcAddress = usdcTokenAddress as `0x${string}`
  const recipient = recipientAddress as `0x${string}`

  if (!usdcAddress) {
    throw new Error('USDC_TOKEN_ADDRESS not configured')
  }

  const data = encodeFunctionData({
    abi: USDC_ABI,
    functionName: 'transfer',
    args: [recipient, amount],
  })

  const hash = await provider.request({
    method: 'eth_sendTransaction',
    params: [
      {
        from: wallet,
        to: usdcAddress,
        data: data,
        value: '0x0',
        chainId: BASE_SEPOLIA_CHAIN_ID,
      },
    ],
  }) as string

  return {
    txHash: hash,
    wallet,
  }
}

export function createPaymentHeader(
  txHash: string,
  wallet: string
): string {
  const paymentPayload = {
    x402Version: 1,
    scheme: 'exact',
    network: 'base-sepolia',
    payload: {
      transactionHash: txHash,
      from: wallet,
    },
  }
  return Buffer.from(JSON.stringify(paymentPayload)).toString('base64')
}

