'use client'

import { CoinbaseWalletSDK } from '@coinbase/wallet-sdk'

let coinbaseWallet: CoinbaseWalletSDK | null = null
let provider: any = null

declare global {
  interface Window {
    ethereum?: any
    phantom?: {
      ethereum?: any
    }
  }
}

export interface WalletOption {
  id: string
  name: string
  icon: string
  isInstalled: boolean
  provider?: any
}

export function getAvailableWallets(): WalletOption[] {
  if (typeof window === 'undefined') return []

  const wallets: WalletOption[] = []

  if (window.ethereum) {
    const providers = window.ethereum.providers || [window.ethereum]
    
    providers.forEach((provider: any) => {
      if (provider.isPhantom && !wallets.find(w => w.id === 'phantom')) {
        wallets.push({
          id: 'phantom',
          name: 'Phantom',
          icon: '👻',
          isInstalled: true,
          provider,
        })
      } else if (provider.isMetaMask && !wallets.find(w => w.id === 'metamask')) {
        wallets.push({
          id: 'metamask',
          name: 'MetaMask',
          icon: '🦊',
          isInstalled: true,
          provider,
        })
      } else if (provider.isCoinbaseWallet && !wallets.find(w => w.id === 'coinbase')) {
        wallets.push({
          id: 'coinbase',
          name: 'Coinbase Wallet',
          icon: '🔵',
          isInstalled: true,
          provider,
        })
      } else if (provider.isTrust && !wallets.find(w => w.id === 'trust')) {
        wallets.push({
          id: 'trust',
          name: 'Trust Wallet',
          icon: '🔷',
          isInstalled: true,
          provider,
        })
      } else if (provider.isBraveWallet && !wallets.find(w => w.id === 'brave')) {
        wallets.push({
          id: 'brave',
          name: 'Brave Wallet',
          icon: '🦁',
          isInstalled: true,
          provider,
        })
      }
    })

    if (!wallets.find(w => w.id === 'generic') && window.ethereum && !window.ethereum.isMetaMask && !window.ethereum.isCoinbaseWallet && !window.ethereum.isPhantom) {
      wallets.push({
        id: 'generic',
        name: window.ethereum.providerName || 'Ethereum Wallet',
        icon: '💼',
        isInstalled: true,
        provider: window.ethereum,
      })
    }
  }

  if (!wallets.find(w => w.id === 'coinbase')) {
    wallets.push({
      id: 'coinbase',
      name: 'Coinbase Wallet',
      icon: '🔵',
      isInstalled: false,
    })
  }

  return wallets
}

export function getWalletProvider(walletId: string): any {
  if (typeof window === 'undefined') return null

  const wallets = getAvailableWallets()
  const wallet = wallets.find(w => w.id === walletId)
  
  if (wallet && wallet.provider) {
    return wallet.provider
  }

  if (walletId === 'coinbase') {
    const wallet = getCoinbaseWallet()
    return wallet.makeWeb3Provider()
  }

  return null
}

let currentProvider: any = null
let currentWalletId: string | null = null

export function getProvider() {
  if (typeof window === 'undefined') return null

  if (currentProvider) {
    return currentProvider
  }

  if (window.ethereum) {
    const providers = window.ethereum.providers || [window.ethereum]
    return providers[0]
  }

  if (!provider) {
    const wallet = getCoinbaseWallet()
    provider = wallet.makeWeb3Provider()
  }
  
  return provider
}

export function setProvider(walletProvider: any, walletId: string | null = null) {
  currentProvider = walletProvider
  currentWalletId = walletId
}

export function resetProvider() {
  currentProvider = null
  currentWalletId = null
  provider = null
}

function getCoinbaseWallet(): CoinbaseWalletSDK {
  if (!coinbaseWallet) {
    coinbaseWallet = new CoinbaseWalletSDK({
      appName: 'x402 URL Shortener',
      appLogoUrl: 'https://www.x402.org/logo.png',
      darkMode: false,
    })
  }
  return coinbaseWallet
}

export async function connectWallet(walletId?: string): Promise<string> {
  if (typeof window === 'undefined') {
    throw new Error('Wallet connection only available in browser')
  }

  let walletProvider: any = null

  if (walletId) {
    walletProvider = getWalletProvider(walletId)
    if (walletProvider) {
      setProvider(walletProvider, walletId)
    }
  } else {
    walletProvider = getProvider()
  }
  
  if (!walletProvider) {
    throw new Error('Wallet not available. Please install a wallet extension.')
  }

  try {
    await walletProvider.request({
      method: 'eth_requestAccounts',
    })

    const accounts = await walletProvider.request({ method: 'eth_accounts' })
    if (!accounts || accounts.length === 0) {
      throw new Error('No wallet connected')
    }

    return accounts[0] as string
  } catch (error: any) {
    if (error.code === 4001) {
      throw new Error('User rejected the connection request')
    }
    throw new Error(error.message || 'Failed to connect wallet')
  }
}

export async function disconnectWallet(): Promise<void> {
  if (typeof window === 'undefined') return

  resetProvider()

  try {
    const walletProvider = currentProvider || getProvider()
    if (walletProvider) {
      if (walletProvider.disconnect) {
        await walletProvider.disconnect()
      }
      if (walletProvider.close) {
        await walletProvider.close()
      }
    }
  } catch (error) {
    console.error('Error disconnecting wallet:', error)
  }
}

export async function getConnectedWallet(): Promise<string | null> {
  if (typeof window === 'undefined') return null

  try {
    const provider = getProvider()
    if (!provider) return null

    const accounts = await provider.request({ method: 'eth_accounts' })
    if (accounts && accounts.length > 0) {
      return accounts[0] as string
    }
    return null
  } catch {
    return null
  }
}

export function formatAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

export function isWalletAvailable(): boolean {
  if (typeof window === 'undefined') return false
  return !!window.ethereum || !!getProvider()
}

export function getWalletName(): string {
  if (typeof window === 'undefined') return 'Unknown'
  
  if (window.ethereum) {
    const providers = window.ethereum.providers || [window.ethereum]
    for (const provider of providers) {
      if (provider.isMetaMask) return 'MetaMask'
      if (provider.isCoinbaseWallet) return 'Coinbase Wallet'
      if (provider.isTrust) return 'Trust Wallet'
      if (provider.isBraveWallet) return 'Brave Wallet'
    }
    if (window.ethereum.providerName) return window.ethereum.providerName
  }

  if (window.phantom?.ethereum || window.ethereum?.isPhantom) {
    return 'Phantom'
  }
  
  return 'Wallet'
}

export function getWalletProviderForAddress(address: string): any {
  const wallets = getAvailableWallets()
  for (const wallet of wallets) {
    if (wallet.provider) {
      try {
        const accounts = wallet.provider.request?.({ method: 'eth_accounts' })
        if (accounts && accounts[0]?.toLowerCase() === address.toLowerCase()) {
          return wallet.provider
        }
      } catch {
        continue
      }
    }
  }
  return getProvider()
}

