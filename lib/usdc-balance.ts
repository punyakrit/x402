'use client'

import { createPublicClient, http, parseAbi } from 'viem'
import { baseSepolia } from 'viem/chains'
import { clientConfig } from './config-client'

const publicClient = createPublicClient({
  chain: baseSepolia,
  transport: http(clientConfig.baseRpcUrl),
})

const ERC20_ABI = parseAbi([
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
])

export async function getUSDCBalance(address: string): Promise<string> {
  try {
    if (!clientConfig.usdcTokenAddress) {
      return '0'
    }

    const usdcAddress = clientConfig.usdcTokenAddress as `0x${string}`
    const userAddress = address as `0x${string}`

    const [balance, decimals] = await Promise.all([
      publicClient.readContract({
        address: usdcAddress,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: [userAddress],
      }),
      publicClient.readContract({
        address: usdcAddress,
        abi: ERC20_ABI,
        functionName: 'decimals',
      }),
    ])

    const balanceBigInt = BigInt(balance.toString())
    const decimalsNumber = Number(decimals)
    const divisor = BigInt(10 ** decimalsNumber)
    
    const wholePart = balanceBigInt / divisor
    const fractionalPart = balanceBigInt % divisor
    
    if (fractionalPart === 0n) {
      return wholePart.toString()
    }
    
    const fractionalString = fractionalPart.toString().padStart(decimalsNumber, '0')
    const trimmedFractional = fractionalString.replace(/0+$/, '')
    
    if (trimmedFractional === '') {
      return wholePart.toString()
    }
    
    return `${wholePart}.${trimmedFractional}`
  } catch (error) {
    console.error('Error fetching USDC balance:', error)
    return '0'
  }
}

