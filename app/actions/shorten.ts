'use server'

export async function shortenUrlAction(url: string, paymentHeader?: string) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
  
  const response = await fetch(`${baseUrl}/api/shorten`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(paymentHeader && { 'x-402-payment': paymentHeader }),
    },
    body: JSON.stringify({ url }),
  })

  const data = await response.json()

  if (response.status === 402) {
    return { status: 402, ...data }
  }

  if (!response.ok) {
    return { 
      status: response.status,
      error: data.error || 'Failed to shorten URL' 
    }
  }

  return { status: 200, shortUrl: data.shortUrl }
}

