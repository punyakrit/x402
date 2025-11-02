import { createPublicClient, http, decodeFunctionData, parseAbi } from 'viem'
import { baseSepolia } from 'viem/chains'
import { config, CHAIN_ID } from './config'

const publicClient = createPublicClient({
  chain: baseSepolia,
  transport: http(config.baseRpcUrl),
})

const USDC_ABI = parseAbi([
  'function transfer(address to, uint256 amount) returns (bool)',
])

function extractPaymentInfo(paymentHeader: string): {
  txHash: string
  wallet?: string
} | null {
  try {
    const header = Buffer.from(paymentHeader, 'base64').toString('utf-8')
    const parsed = JSON.parse(header)
    
    if (parsed.payload?.transactionHash) {
      return {
        txHash: parsed.payload.transactionHash,
        wallet: parsed.payload.from,
      }
    }
    
    return null
  } catch {
    return null
  }
}

export async function verifyPayment(
  paymentHeader: string,
  amountWei: string,
  resourcePath: string,
  recipientAddress: string
): Promise<{ valid: boolean; wallet?: string; txHash?: string }> {
  try {
    const paymentInfo = extractPaymentInfo(paymentHeader)
    if (!paymentInfo?.txHash) {
      return { valid: false }
    }

    const txHash = paymentInfo.txHash as `0x${string}`
    const receipt = await publicClient.getTransactionReceipt({ hash: txHash })

    if (!receipt || receipt.status !== 'success') {
      return { valid: false }
    }

    const transaction = await publicClient.getTransaction({ hash: txHash })

    if (transaction.to?.toLowerCase() !== config.usdcTokenAddress.toLowerCase()) {
      return { valid: false }
    }

    const decoded = decodeFunctionData({
      abi: USDC_ABI,
      data: transaction.input,
    })

    if (decoded.functionName !== 'transfer') {
      return { valid: false }
    }

    const [to, amount] = decoded.args as [string, bigint]

    if (to.toLowerCase() !== recipientAddress.toLowerCase()) {
      return { valid: false }
    }

    if (amount.toString() !== amountWei) {
      return { valid: false }
    }

    return {
      valid: true,
      wallet: transaction.from,
      txHash: txHash,
    }
  } catch (error) {
    console.error('Payment verification error:', error)
    return { valid: false }
  }
}

export function createPaymentChallenge(
  amountWei: string,
  resourcePath: string,
  recipientAddress: string
): { status: number; headers: Record<string, string>; recipientAddress: string } {
  const challenge = {
    x402Version: 1,
    accepts: [
      {
        scheme: 'exact',
        network: 'base-sepolia',
        maxAmountRequired: amountWei,
        resource: resourcePath,
        description: 'URL Shortening Service',
        mimeType: 'application/json',
        payTo: recipientAddress,
        maxTimeoutSeconds: 300,
        asset: config.usdcTokenAddress,
        extra: {
          name: 'USD Coin',
          version: '2',
        },
      },
    ],
  }

  const challengeHeader = Buffer.from(JSON.stringify(challenge)).toString('base64')

  return {
    status: 402,
    headers: {
      'x-402-challenge': challengeHeader,
    },
    recipientAddress,
  }
}

