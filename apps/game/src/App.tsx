import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react';
import { useApplySettings } from './app/applySettings';
import { usePath } from './app/route';
import { Shell } from './app/Shell';
import { StorageNotice } from './components/shell/StorageNotice';
import { ToastViewport } from './components/ui';
import { accountsEnabled } from './net/config';
import { setInviteCode } from './overlays/FriendSeat';
import { openOverlay } from './state/actions';
import { useStore } from './state/store';
import { resumeAtBoot } from './wallet/account';

// The design-system page is its own chunk, so it costs the game nothing until #dev is opened.
const DevPage = lazy(() => import('./dev/DevPage'));
// The docs and the legal pages are their own chunks too.
const PAGES: Record<string, ReturnType<typeof lazy>> = {
  '/docs': lazy(() => import('./pages/docs/DocsPage')),
  '/privacy': lazy(() => import('./pages/legal/PrivacyPage')),
  '/terms': lazy(() => import('./pages/legal/TermsPage')),
};
// Privy is large and only accounts need it: it loads when someone signs in, or comes back signed in.
const PrivyBridge = lazy(() => import('./wallet/privy/PrivyBridge'));

function subscribeHash(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

function useHash(): string {
  return useSyncExternalStore(subscribeHash, () => window.location.hash);
}

/**
 * The game is one shell with its own screens (PRD §6.1). Three real addresses show documents instead:
 * /docs, /privacy and /terms. #dev swaps in the design-system page.
 */
export function App() {
  const hash = useHash();
  const path = usePath();
  const Page = PAGES[path];
  // The storage notice shows on the documents and on the way in, never over a game being played, and
  // never over a window: the Judge's Path opens a game table over the menu.
  const notice = useStore((s) => (s.session.screen === 'landing' || s.session.screen === 'menu') && s.session.overlays.length === 0);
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
      ) : Page ? (
        <Suspense fallback={null}>
          <Page />
        </Suspense>
      ) : (
        <Shell />
      )}
      {(Page || notice) && hash !== '#dev' && <StorageNotice />}
      <ToastViewport />
      {privy && accountsEnabled && (
        <Suspense fallback={null}>
          <PrivyBridge />
        </Suspense>
      )}
    </>
  );
}
