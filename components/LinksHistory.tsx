'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Copy, ExternalLink, RefreshCw, Calendar } from 'lucide-react'
import { formatAddress } from '@/lib/wallet'

interface Link {
  id: string
  slug: string
  url: string
  shortUrl: string
  txHash: string
  clickCount: number
  createdAt: string
}

interface UserData {
  wallet: string
  totalLinks: number
  createdAt: string
  links: Link[]
}

interface LinksHistoryProps {
  wallet: string | null
  refreshTrigger?: number
}

export default function LinksHistory({ wallet, refreshTrigger }: LinksHistoryProps) {
  const [links, setLinks] = useState<Link[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (wallet) {
      fetchLinks()
    } else {
      setLinks([])
    }
  }, [wallet, refreshTrigger])

  const fetchLinks = async () => {
    if (!wallet) return

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/user/${wallet}`)
      if (!response.ok) {
        throw new Error('Failed to fetch links')
      }

      const data: UserData = await response.json()
      setLinks(data.links || [])
    } catch (err: any) {
      setError(err.message || 'Failed to load links')
      console.error('Error fetching links:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async (text: string, linkId: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(linkId)
      setTimeout(() => setCopiedId(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (!wallet) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Previous Links</CardTitle>
            <CardDescription>
              {links.length > 0 ? `${links.length} total link${links.length !== 1 ? 's' : ''}` : 'No links yet'}
            </CardDescription>
          </div>
          <Button
            onClick={fetchLinks}
            disabled={loading}
            variant="outline"
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading && links.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading links...
          </div>
        ) : error ? (
          <div className="text-center py-8 text-destructive">
            {error}
          </div>
        ) : links.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No links created yet. Shorten your first URL above!
          </div>
        ) : (
          <div className="space-y-3">
            {links.map((link) => (
              <Card key={link.id} className="border-2">
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center gap-2">
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium hover:underline truncate flex-1"
                          >
                            {link.url.length > 50 ? `${link.url.slice(0, 50)}...` : link.url}
                          </a>
                          <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
                        </div>
                        <div className="flex items-center gap-3">
                          <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                            {link.shortUrl}
                          </code>
                          <Button
                            onClick={() => handleCopy(link.shortUrl, link.id)}
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                          >
                            <Copy className={`h-3 w-3 ${copiedId === link.id ? 'text-primary' : ''}`} />
                          </Button>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(link.createdAt)}
                          </div>
                          <div>
                            <span className="font-semibold text-foreground">{link.clickCount}</span>
                            {' '}click{link.clickCount !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

