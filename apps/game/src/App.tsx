import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react';
import { useApplySettings } from './app/applySettings';
import { Shell } from './app/Shell';
import { ToastViewport } from './components/ui';
import { accountsEnabled } from './net/config';
import { setInviteCode } from './overlays/FriendSeat';
import { openOverlay } from './state/actions';
import { useStore } from './state/store';
import { resumeAtBoot } from './wallet/account';

// The design-system page is its own chunk, so it costs the game nothing until #dev is opened.
const DevPage = lazy(() => import('./dev/DevPage'));
// Privy is large and only accounts need it: it loads when someone signs in, or comes back signed in.
const PrivyBridge = lazy(() => import('./wallet/privy/PrivyBridge'));

function subscribeHash(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

function useHash(): string {
  return useSyncExternalStore(subscribeHash, () => window.location.hash);
}

/** No URL router (PRD §6.1): the game is one shell; #dev swaps in the design-system page. */
export function App() {
  const hash = useHash();
  const privy = useStore((s) => s.session.privy);
  useApplySettings();
  useEffect(resumeAtBoot, []);
  // A friend's invite (#table=CODE): the inspector's seat opens over whatever screen is up.
  useEffect(() => {
    const match = /^#table=([A-Za-z0-9]{6})$/.exec(hash);
    if (!match?.[1]) return;
    setInviteCode(match[1]);
    openOverlay('friendSeat');
  }, [hash]);
  return (
    <>
      {hash === '#dev' ? (
        <Suspense fallback={null}>
          <DevPage />
        </Suspense>
      ) : (
        <Shell />
      )}
      <ToastViewport />
      {privy && accountsEnabled && (
        <Suspense fallback={null}>
          <PrivyBridge />
        </Suspense>
      )}
    </>
  );
}
