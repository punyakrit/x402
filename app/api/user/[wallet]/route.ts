import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ wallet: string }> }
) {
  try {
    const { wallet } = await params

    const user = await prisma.user.findUnique({
      where: { wallet },
      include: {
        links: {
          orderBy: { createdAt: 'desc' },
          include: {
            _count: {
              select: { clicks: true },
            },
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const links = user.links.map((link) => ({
      id: link.id,
      slug: link.slug,
      url: link.url,
      shortUrl: `${request.nextUrl.origin}/${link.slug}`,
      txHash: link.txHash,
      clickCount: link._count.clicks,
      createdAt: link.createdAt,
    }))

    return NextResponse.json({
      wallet: user.wallet,
      totalLinks: user.links.length,
      createdAt: user.createdAt,
      links,
    })
  } catch (error) {
    console.error('User fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

