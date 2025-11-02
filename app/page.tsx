'use client'

import { useState, useEffect } from 'react'
import { payWithX402, createPaymentHeader } from '@/lib/x402-client'
import { clientConfig } from '@/lib/config-client'
import { shortenUrlAction } from '@/app/actions/shorten'
import { connectWallet, getConnectedWallet, formatAddress, isWalletAvailable, getWalletName, getAvailableWallets, disconnectWallet, WalletOption } from '@/lib/wallet'
import { getUSDCBalance } from '@/lib/usdc-balance'
import WalletModal from '@/components/WalletModal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Copy, ExternalLink } from 'lucide-react'
import LinksHistory from '@/components/LinksHistory'

export default function HomePage() {
  const [url, setUrl] = useState('')
  const [shortUrl, setShortUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [wallet, setWallet] = useState<string | null>(null)
  const [connecting, setConnecting] = useState(false)
  const [walletAvailable, setWalletAvailable] = useState(false)
  const [usdcBalance, setUsdcBalance] = useState<string | null>(null)
  const [showWalletModal, setShowWalletModal] = useState(false)
  const [availableWallets, setAvailableWallets] = useState<WalletOption[]>([])
  const [manuallyDisconnected, setManuallyDisconnected] = useState(false)
  const [copied, setCopied] = useState(false)
  const [linksRefreshTrigger, setLinksRefreshTrigger] = useState(0)

  useEffect(() => {
    setWalletAvailable(isWalletAvailable())
    setAvailableWallets(getAvailableWallets())
    if (!manuallyDisconnected) {
      checkWalletConnection()
    }
    
    const interval = setInterval(() => {
      if (!manuallyDisconnected) {
        checkWalletConnection()
      }
    }, 2000)

    return () => clearInterval(interval)
  }, [manuallyDisconnected])

  useEffect(() => {
    if (wallet) {
      fetchUSDCBalance(wallet)
    } else {
      setUsdcBalance(null)
    }
  }, [wallet])

  const checkWalletConnection = async () => {
    try {
      const connected = await getConnectedWallet()
      if (connected !== wallet) {
        setWallet(connected)
      }
      if (!connected) {
        setUsdcBalance(null)
      }
    } catch (err) {
      if (wallet) {
        setWallet(null)
        setUsdcBalance(null)
      }
    }
  }

  const fetchUSDCBalance = async (address: string) => {
    if (!address) return
    
    try {
      const balance = await getUSDCBalance(address)
      setUsdcBalance(balance)
    } catch (err) {
      console.error('Failed to fetch USDC balance:', err)
    }
  }

  const handleConnectWallet = () => {
    setShowWalletModal(true)
    setError('')
  }

  const handleSelectWallet = async (walletId: string) => {
    setConnecting(true)
    setError('')
    setManuallyDisconnected(false)
    try {
      const address = await connectWallet(walletId)
      setWallet(address)
      setAvailableWallets(getAvailableWallets())
    } catch (err: any) {
      setError(err.message || 'Failed to connect wallet')
    } finally {
      setConnecting(false)
    }
  }

  const handleDisconnectWallet = async () => {
    try {
      await disconnectWallet()
      setWallet(null)
      setUsdcBalance(null)
      setManuallyDisconnected(true)
      setAvailableWallets(getAvailableWallets())
    } catch (err: any) {
      console.error('Failed to disconnect wallet:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!wallet) {
      setError('Please connect your wallet first')
      return
    }

    setError('')
    setShortUrl('')
    setPaymentStatus('')
    setLoading(true)

    try {
      const result = await shortenUrlAction(url)

      if (result.status === 402) {
        setPaymentStatus('Payment required. Please approve the transaction...')
        
        try {
          const paymentResult = await payWithX402(
            result.amount,
            result.recipientAddress,
            clientConfig.usdcTokenAddress,
            wallet
          )

          setPaymentStatus('Payment sent! Verifying and creating short link...')

          const paymentHeader = createPaymentHeader(
            paymentResult.txHash,
            paymentResult.wallet
          )

          const retryResult = await shortenUrlAction(url, paymentHeader)

          if (retryResult.status === 200) {
            setShortUrl(retryResult.shortUrl!)
            setPaymentStatus('')
            setLinksRefreshTrigger(prev => prev + 1)
            if (wallet) {
              setTimeout(() => fetchUSDCBalance(wallet), 3000)
            }
          } else {
            throw new Error(retryResult.error || 'Payment verification failed')
          }
        } catch (payError: any) {
          setError(payError.message || 'Payment failed')
          setPaymentStatus('')
        }
      } else if (result.status === 200) {
        setShortUrl(result.shortUrl!)
        setLinksRefreshTrigger(prev => prev + 1)
      } else {
        throw new Error(result.error || 'An error occurred')
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred')
      setPaymentStatus('')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async () => {
    if (shortUrl) {
      await navigator.clipboard.writeText(shortUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="min-h-screen bg-background p-4 py-8">
      <div className="max-w-2xl w-full mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-center text-3xl">x402 URL Shortener</CardTitle>
            <CardDescription className="text-center">
              Pay $0.01 USDC per shortened link
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {!wallet ? (
              <Alert>
                <AlertDescription className="space-y-4">
                  {walletAvailable || availableWallets.length > 0 ? (
                    <>
                      <p className="text-center">
                        Connect your wallet to get started
                      </p>
                      <Button
                        onClick={handleConnectWallet}
                        disabled={connecting}
                        className="w-full"
                      >
                        {connecting ? 'Connecting...' : 'Connect Wallet'}
                      </Button>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-center">
                        No Ethereum wallet detected
                      </p>
                      <p className="text-center text-sm text-muted-foreground">
                        Please install a wallet extension like MetaMask or Coinbase Wallet
                      </p>
                      <div className="flex gap-3 justify-center text-sm">
                        <a
                          href="https://metamask.io/download"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-foreground hover:underline"
                        >
                          Install MetaMask
                        </a>
                        <span className="text-muted-foreground">|</span>
                        <a
                          href="https://www.coinbase.com/wallet"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-foreground hover:underline"
                        >
                          Install Coinbase Wallet
                        </a>
                      </div>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            ) : (
              <Card className="border-2">
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2 flex-1">
                        <p className="text-sm text-muted-foreground">
                          {getWalletName()} Connected
                        </p>
                        <p className="font-mono text-sm">
                          {formatAddress(wallet)}
                        </p>
                        {wallet && (
                          <div className="mt-3">
                            <p className="text-xs text-muted-foreground">USDC Balance</p>
                            <p className="text-sm font-semibold">
                              {usdcBalance !== null ? (
                                `${usdcBalance} USDC`
                              ) : (
                                <span className="text-muted-foreground">Loading...</span>
                              )}
                            </p>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 ml-4">
                       
                        <Button
                          onClick={handleDisconnectWallet}
                          variant="ghost"
                          size="sm"
                          className="text-sm h-auto p-0 text-right justify-end"
                        >
                          Disconnect
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <WalletModal
              isOpen={showWalletModal}
              onClose={() => setShowWalletModal(false)}
              onSelectWallet={handleSelectWallet}
              availableWallets={availableWallets}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                required
                disabled={loading}
                className="w-full"
              />
              <Button
                type="submit"
                disabled={loading || !url || !wallet}
                className="w-full"
              >
                {loading ? 'Processing...' : 'Shorten URL'}
              </Button>
            </form>

            {paymentStatus && (
              <Alert>
                <AlertDescription>{paymentStatus}</AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {shortUrl && (
              <Card className="border-2">
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Shortened URL:
                    </p>
                    <div className="flex items-center gap-2">
                      <a
                        href={shortUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-sm break-all hover:underline flex-1"
                      >
                        {shortUrl}
                      </a>
                      <Button
                        onClick={handleCopy}
                        variant="outline"
                        size="icon"
                        className="shrink-0"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    {copied && (
                      <p className="text-xs text-muted-foreground">Copied!</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <LinksHistory wallet={wallet} refreshTrigger={linksRefreshTrigger} />

            <div className="pt-4 border-t">
              <p className="text-xs text-center text-muted-foreground">
                Powered by x402 Payment Protocol • Base Sepolia Testnet
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
