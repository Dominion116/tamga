import { useEffect } from 'react';
import type { ConnectedWallet } from '@privy-io/react-auth';
import { PrivyProvider, useLogin, usePrivy, useWallets } from '@privy-io/react-auth';
import { PRIVY_APP_ID } from '../../net/config';
import { sepolia } from '../chain';
import { publishPrivy, reportLoginError } from './link';

/*
 * Privy (PRD §11.1), loaded only when a player signs in or comes back signed in: its package is
 * large, and a guest never needs it. Email, Google or an external wallet; email and Google make an
 * embedded wallet on Sepolia. showWalletUIs: false lets the embedded wallet sign game moves and
 * decryption permits without a dialog each time, after the game's own consent screen.
 */

/** Prefer the embedded wallet: it signs silently. */
function pickWallet(wallets: ConnectedWallet[]): ConnectedWallet | null {
  return wallets.find((w) => w.walletClientType === 'privy') ?? wallets.find((w) => w.type === 'ethereum') ?? null;
}

function Listener() {
  const { ready, authenticated, logout, getAccessToken } = usePrivy();
  const { wallets, ready: walletsReady } = useWallets();
  const { login } = useLogin({ onError: (error) => reportLoginError(String(error)) });
  const wallet = walletsReady ? pickWallet(wallets) : null;

  useEffect(() => {
    publishPrivy({
      ready,
      authenticated,
      wallet: wallet && {
        address: wallet.address,
        sign: (message) => wallet.sign(message),
        switchChain: (chainId) => wallet.switchChain(chainId),
        getEthereumProvider: () => wallet.getEthereumProvider(),
      },
      login: () => login(),
      logout,
      getAccessToken,
    });
  }, [ready, authenticated, wallet, login, logout, getAccessToken]);

  useEffect(() => () => publishPrivy(null), []);
  return null;
}

export default function PrivyBridge() {
  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        loginMethods: ['email', 'google', 'wallet'],
        appearance: { theme: 'dark', accentColor: '#e8a33d', landingHeader: 'Sign in to Tamga' },
        defaultChain: sepolia,
        supportedChains: [sepolia],
        embeddedWallets: {
          ethereum: { createOnLogin: 'users-without-wallets' },
          showWalletUIs: false,
        },
      }}
    >
      <Listener />
    </PrivyProvider>
  );
}
