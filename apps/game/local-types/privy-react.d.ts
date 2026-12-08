// A loose stand-in for @privy-io/react-auth, for the local typecheck only (no sibling has it; see
// CLAUDE.md). Vercel's build checks against the real package. Covers what src/wallet/privy uses.
declare module '@privy-io/react-auth' {
  import type { ReactNode } from 'react';
  import type { Chain, EIP1193Provider } from 'viem';

  export interface PrivyClientConfig {
    loginMethods?: Array<'wallet' | 'email' | 'google'>;
    appearance?: { theme?: 'light' | 'dark' | `#${string}`; accentColor?: `#${string}`; landingHeader?: string; showWalletLoginFirst?: boolean };
    defaultChain?: Chain;
    supportedChains?: Chain[];
    embeddedWallets?: {
      ethereum?: { createOnLogin?: 'users-without-wallets' | 'all-users' | 'off' };
      showWalletUIs?: boolean;
    };
  }
  export function PrivyProvider(props: { appId: string; clientId?: string; config?: PrivyClientConfig; children: ReactNode }): ReactNode;

  export interface ConnectedWallet {
    type: 'ethereum';
    address: string;
    chainId: string;
    walletClientType: string;
    switchChain(targetChainId: `0x${string}` | number): Promise<void>;
    getEthereumProvider(): Promise<EIP1193Provider>;
    sign(message: string): Promise<string>;
  }
  export function usePrivy(): {
    ready: boolean;
    authenticated: boolean;
    user: { id: string } | null;
    logout(): Promise<void>;
    getAccessToken(): Promise<string | null>;
  };
  export function useWallets(): { wallets: ConnectedWallet[]; ready: boolean };
  export function useLogin(callbacks?: { onComplete?: (...args: never[]) => void; onError?: (error: string) => void }): { login(): void };
}
