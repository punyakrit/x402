import { NextRequest, NextResponse } from 'next/server'
import { verifyPayment, createPaymentChallenge } from '@/lib/x402-server'
import { generateSlug } from '@/utils/slug'
import { prisma } from '@/lib/prisma'
import { config } from '@/lib/config'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { url } = body

    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      )
    }

    try {
      new URL(url)
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      )
    }

    const paymentHeader = request.headers.get('x-402-payment') || ''

    const resourcePath = '/api/shorten'
    const amountWei = config.priceUsdcWei
    const recipientAddress = config.recipientAddress

    if (!recipientAddress) {
      return NextResponse.json(
        { error: 'RECIPIENT_ADDRESS not configured' },
        { status: 500 }
      )
    }

    if (!paymentHeader) {
      const challenge = createPaymentChallenge(amountWei, resourcePath, recipientAddress)
      return NextResponse.json(
        {
          error: 'Payment required',
          challenge: challenge.headers['x-402-challenge'],
          amount: amountWei,
          resource: resourcePath,
          recipientAddress: challenge.recipientAddress,
        },
        {
          status: 402,
          headers: challenge.headers,
        }
      )
    }

    const verification = await verifyPayment(
      paymentHeader,
      amountWei,
      resourcePath,
      recipientAddress
    )

    if (!verification.valid || !verification.wallet || !verification.txHash) {
      return NextResponse.json(
        { error: 'Invalid payment proof' },
        { status: 402 }
      )
    }

    let slug = generateSlug(8)
    let exists = true
    let attempts = 0

    while (exists && attempts < 10) {
      const existing = await prisma.link.findUnique({
        where: { slug },
      })
      if (!existing) {
        exists = false
      } else {
        slug = generateSlug(8)
        attempts++
      }
    }

    if (exists) {
      return NextResponse.json(
        { error: 'Failed to generate unique slug' },
        { status: 500 }
      )
    }

    let user = await prisma.user.findUnique({
      where: { wallet: verification.wallet },
    })

    if (!user) {
      user = await prisma.user.create({
        data: {
          wallet: verification.wallet,
        },
      })
    }

    await prisma.link.create({
      data: {
        slug,
        url,
        userId: user.id,
        txHash: verification.txHash,
      },
    })

    const baseUrl = config.baseUrl
    const shortUrl = `${baseUrl}/${slug}`

    return NextResponse.json({ shortUrl })
  } catch (error) {
    console.error('Shorten error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

