import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params

    const link = await prisma.link.findUnique({
      where: { slug },
    })

    if (!link) {
      return NextResponse.json(
        { error: 'Link not found' },
        { status: 404 }
      )
    }

    const ipAddress = request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     null
    const userAgent = request.headers.get('user-agent') || null
    const referer = request.headers.get('referer') || null

    await prisma.click.create({
      data: {
        linkId: link.id,
        ipAddress,
        userAgent,
        referer,
      },
    }).catch((error) => {
      console.error('Click tracking error:', error)
    })

    return NextResponse.redirect(link.url, 302)
  } catch (error) {
    console.error('Redirect error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

