'use client'

import { WalletOption } from '@/lib/wallet'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface WalletModalProps {
  isOpen: boolean
  onClose: () => void
  onSelectWallet: (walletId: string) => void
  availableWallets: WalletOption[]
}

export default function WalletModal({
  isOpen,
  onClose,
  onSelectWallet,
  availableWallets,
}: WalletModalProps) {
  const handleWalletSelect = (walletId: string) => {
    const wallet = availableWallets.find(w => w.id === walletId)
    if (wallet?.isInstalled) {
      onSelectWallet(walletId)
      onClose()
    } else {
      window.open(getWalletInstallLink(walletId), '_blank')
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect Wallet</DialogTitle>
          <DialogDescription>
            Choose a wallet to connect to your account
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-4">
          {availableWallets.map((wallet) => (
            <Button
              key={wallet.id}
              onClick={() => handleWalletSelect(wallet.id)}
              disabled={!wallet.isInstalled}
              variant={wallet.isInstalled ? "outline" : "ghost"}
              className="w-full justify-between h-auto py-4"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">{wallet.icon}</span>
                <div className="text-left">
                  <p className="font-semibold">
                    {wallet.name}
                  </p>
                  {!wallet.isInstalled && (
                    <p className="text-xs text-muted-foreground">
                      Not installed
                    </p>
                  )}
                </div>
              </div>
              {wallet.isInstalled ? (
                <span className="text-sm">✓</span>
              ) : (
                <span className="text-sm">→</span>
              )}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground text-center">
          By connecting, you agree to our terms of service
        </p>
      </DialogContent>
    </Dialog>
  )
}

function getWalletInstallLink(walletId: string): string {
  const links: Record<string, string> = {
    metamask: 'https://metamask.io/download',
    coinbase: 'https://www.coinbase.com/wallet',
    phantom: 'https://phantom.app',
    trust: 'https://trustwallet.com',
    brave: 'https://brave.com/wallet',
  }
  return links[walletId] || 'https://ethereum.org/en/wallets'
}
