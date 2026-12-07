import { lazy, Suspense, useSyncExternalStore } from 'react';
import { useApplySettings } from './app/applySettings';
import { Shell } from './app/Shell';
import { ToastViewport } from './components/ui';

// The design-system page is its own chunk, so it costs the game nothing until #dev is opened.
const DevPage = lazy(() => import('./dev/DevPage'));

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
  useApplySettings();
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
    </>
  );
}
