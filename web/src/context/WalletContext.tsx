import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

interface WalletState {
  address: string | null;
  mode: 'metamask' | 'demo' | null;
  connecting: boolean;
  hasInjectedWallet: boolean;
  connectMetaMask: () => Promise<void>;
  connectDemoWallet: () => void;
  disconnect: () => void;
  shortAddress: string;
}

const WalletContext = createContext<WalletState | null>(null);
const STORAGE_KEY = 'efi_wallet_state';

function generateDemoAddress(): string {
  const chars = '0123456789abcdef';
  let out = '0x';
  for (let i = 0; i < 40; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [mode, setMode] = useState<'metamask' | 'demo' | null>(null);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { address: string; mode: 'metamask' | 'demo' };
        if (parsed.address) {
          setAddress(parsed.address);
          setMode(parsed.mode);
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  const persist = (addr: string, m: 'metamask' | 'demo') => {
    setAddress(addr);
    setMode(m);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ address: addr, mode: m }));
  };

  const connectMetaMask = async () => {
    if (!window.ethereum) {
      connectDemoWallet();
      return;
    }
    setConnecting(true);
    try {
      const accounts = (await window.ethereum.request({ method: 'eth_requestAccounts' })) as string[];
      if (accounts?.[0]) {
        persist(accounts[0], 'metamask');
      }
    } catch {
      // user rejected or unavailable; keep disconnected
    } finally {
      setConnecting(false);
    }
  };

  const connectDemoWallet = () => {
    const addr = generateDemoAddress();
    persist(addr, 'demo');
  };

  const disconnect = () => {
    setAddress(null);
    setMode(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const shortAddress = address ? `${address.slice(0, 6)}…${address.slice(-4)}` : '';

  return (
    <WalletContext.Provider
      value={{
        address,
        mode,
        connecting,
        hasInjectedWallet: typeof window !== 'undefined' && Boolean(window.ethereum),
        connectMetaMask,
        connectDemoWallet,
        disconnect,
        shortAddress,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used inside WalletProvider');
  return ctx;
}
