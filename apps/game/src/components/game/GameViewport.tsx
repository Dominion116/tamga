import { useEffect, useRef, useState } from 'react';
import type Phaser from 'phaser';
import { useStage } from '../../app/Stage';
import type { SceneData } from '../../phaser/bridge';
import { fromPhaser, toPhaser } from '../../phaser/bridge';
import { PixelButton } from '../ui';
import styles from './GameViewport.module.css';

interface GameViewportProps {
  scene: SceneData;
  /** Changing this reloads the scene (a new location, a loaded save, a restart). */
  sceneKey: string;
}

type Status = 'loading' | 'ready' | 'failed';

/**
 * The Phaser host (PRD §5.6): a canvas that fills the stage, at the stage's scale. Phaser is loaded
 * on first use, in its own chunk. Scenes after the first are sent over the bridge.
 */
export function GameViewport({ scene, sceneKey }: GameViewportProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const engine = useRef<typeof import('../../phaser/createGame') | null>(null);
  const latest = useRef(scene);
  latest.current = scene;
  const { scale: zoom, width: stageWidth, height: stageHeight } = useStage();
  // Rounded up to whole art pixels; the stage cuts off the part of a pixel left over.
  const width = Math.ceil(stageWidth / zoom);
  const height = Math.ceil(stageHeight / zoom);
  const view = useRef({ width, height, zoom });
  view.current = { width, height, zoom };
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);

  // Create the game once (again after a retry), destroy it on the way out.
  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    const ready = fromPhaser.on('scene:ready', () => setStatus('ready'));
    import('../../phaser/createGame')
      .then((mod) => {
        if (cancelled || !hostRef.current) return;
        engine.current = mod;
        gameRef.current = mod.createGame(hostRef.current, latest.current, view.current);
      })
      .catch(() => {
        if (!cancelled) setStatus('failed');
      });
    return () => {
      cancelled = true;
      ready();
      if (gameRef.current && engine.current) engine.current.destroyGame(gameRef.current);
      gameRef.current = null;
    };
  }, [attempt]);

  // A new scene once the game is running: the first one went in with createGame.
  const firstKey = useRef(sceneKey);
  useEffect(() => {
    if (sceneKey === firstKey.current) return;
    firstKey.current = sceneKey;
    if (gameRef.current) toPhaser.emit('scene:load', latest.current);
  }, [sceneKey]);

  useEffect(() => {
    if (gameRef.current && engine.current) engine.current.setView(gameRef.current, { width, height, zoom });
  }, [width, height, zoom]);

  return (
    <div className={styles.viewport}>
      <div ref={hostRef} className={styles.host} />
      {status === 'loading' && <p className={styles.loading}>Lighting the street…</p>}
      {status === 'failed' && (
        <div className={styles.failed} role="alert">
          <p>The street could not be drawn. Check the connection and try again.</p>
          <PixelButton variant="candle" size="sm" onClick={() => setAttempt((a) => a + 1)}>
            Try again
          </PixelButton>
        </div>
      )}
    </div>
  );
}
