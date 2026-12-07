import { lazy, Suspense, useSyncExternalStore } from 'react';
import { Stage } from './app/Stage';
import { useIntegerScale } from './app/scale';
import { PixelButton, ToastViewport } from './components/ui';
import styles from './App.module.css';

// The design-system page is its own chunk, so it costs the game nothing until #dev is opened.
const DevPage = lazy(() => import('./dev/DevPage'));

function subscribeHash(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

function useHash(): string {
  return useSyncExternalStore(subscribeHash, () => window.location.hash);
}

/** Stand-in title card until the screen router and Main Menu arrive in Phase 2. */
function Home() {
  const scale = useIntegerScale();
  return (
    <Stage scale={scale}>
      <div className={styles.home}>
        <h1 className={styles.logo}>TAMGA</h1>
        <p className={styles.tagline}>A city made of glass.</p>
        <PixelButton variant="glass" size="sm" onClick={() => (window.location.hash = '#dev')}>
          Design system
        </PixelButton>
      </div>
    </Stage>
  );
}

export function App() {
  const hash = useHash();
  return (
    <>
      {hash === '#dev' ? (
        <Suspense fallback={null}>
          <DevPage />
        </Suspense>
      ) : (
        <Home />
      )}
      <ToastViewport />
    </>
  );
}
