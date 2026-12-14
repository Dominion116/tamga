import { useEffect, useMemo, useRef, useState } from 'react';
import { locationFor } from '@tamga/content';
import { useInputDevice, setInputDevice } from '../app/inputDevice';
import { useReducedMotion } from '../app/motion';
import { useEscapeKey } from '../app/useEscapeKey';
import { GameViewport } from '../components/game/GameViewport';
import { GameHUD } from '../components/hud/GameHUD';
import { TouchControls } from '../components/hud/TouchControls';
import { toast } from '../components/ui';
import type { Zone } from '../phaser/bridge';
import { fromPhaser, toPhaser } from '../phaser/bridge';
import { npcOfZone, npcZone, sceneFor } from '../phaser/sceneData';
import { goTo, openOverlay, pickUp, recordPlayTime, rest, setOil } from '../state/actions';
import { MAX_OIL } from '../state/player';
import { nextStep } from '../state/guide';
import { setWrenX } from '../state/position';
import { newProgress } from '../state/progress';
import { getState, useStore } from '../state/store';
import { tableAt } from '../state/story';
import { arriveAt, inspect, oilTip, openTable, talkTo } from '../state/storyActions';
import styles from './Gameplay.module.css';

/** Play time is banked this often, and when the screen is left. */
const BANK_MS = 15_000;
/** Lamp oil per second: spent running, recovered otherwise (PRD §5.6). */
const OIL_SPEND = 25;
const OIL_REFILL = 10;
/** Once dry, Wren can run again when the lamp has this much back. */
const OIL_RECOVERED = 30;
/** The first time the lamp runs down to this, the game says what the oil is for. */
const OIL_TIP_AT = 40;

/** What Wren's interact does in each kind of zone. */
function answer(zone: Zone): void {
  switch (zone.kind) {
    case 'talk': {
      const npc = npcOfZone(zone.id);
      if (!npc) break;
      toPhaser.emit('npc:emote', { id: zone.id, emote: 'talk' });
      talkTo(npc);
      break;
    }
    case 'inspect':
      inspect(`prop:${zone.id}`);
      break;
    case 'table': {
      const progress = getState().progress.current;
      const table = progress ? tableAt(progress, progress.currentLocation) : null;
      if (table) openTable(table.game, table.then);
      else toast.show({ title: zone.name, body: 'The table is quiet. Nobody has set a game here yet.' });
      break;
    }
    case 'rest':
      rest();
      toast.show({ tone: 'success', title: 'Wren rests', body: 'Lives and lamp oil are full again.' });
      break;
  }
}

/**
 * The gameplay screen (PRD §5.6): the Phaser viewport, the HUD over it, touch controls when
 * playing by touch. It is the React side of the bridge:
 * it describes each scene, answers what Phaser reports, freezes Phaser under any overlay, runs the
 * Lamp oil, and banks play time.
 */
export function Gameplay() {
  const saved = useStore((s) => s.progress.current);
  const progress = useMemo(() => saved ?? newProgress(), [saved]);
  const player = useStore((s) => s.player);
  const spawn = useStore((s) => s.session.spawn);
  const overlayOpen = useStore((s) => s.session.overlays.length > 0);
  const reduced = useReducedMotion();
  const device = useInputDevice();
  const [zone, setZone] = useState<Zone | null>(null);

  // The scene reloads when Wren changes place, when something asks for a respawn, or when the
  // motion setting changes. Picking up a collectible changes progress but not the scene.
  const sceneKey = `${progress.currentLocation}:${spawn.token}:${reduced ? 'still' : 'moving'}`;
  const scene = useMemo(
    () => sceneFor(getState().progress.current ?? newProgress(), getState().session.spawn.x, reduced),
    [sceneKey, reduced],
  );
  useEffect(() => {
    setZone(null);
    setWrenX(scene.spawnX);
  }, [scene]);

  // Where the next step is, so the scene can point to it from the edge of the screen when it is out of view.
  const goalRef = useRef<number | null>(null);
  useEffect(() => {
    const step = nextStep(progress);
    const target = step && step.location === progress.currentLocation ? step.target : null;
    const prop = target ? scene.props.find((p) => (target.kind === 'table' ? p.id === 'table' : p.id === npcZone(target.npc))) : undefined;
    goalRef.current = prop ? prop.x : null;
    toPhaser.emit('guide:goal', { x: goalRef.current });
  }, [progress, scene]);

  // Any overlay freezes Wren (PRD §6.1); re-sent when a scene starts.
  const frozen = overlayOpen;
  const frozenRef = useRef(frozen);
  frozenRef.current = frozen;
  useEffect(() => {
    toPhaser.emit(frozen ? 'player:freeze' : 'player:unfreeze');
  }, [frozen]);

  // What Phaser reports.
  const running = useRef(false);
  useEffect(() => {
    const offs = [
      fromPhaser.on('scene:ready', ({ location }) => {
        toPhaser.emit(frozenRef.current ? 'player:freeze' : 'player:unfreeze');
        toPhaser.emit('guide:goal', { x: goalRef.current });
        // Arriving somewhere plays the scene waiting there (PRD §5.7).
        arriveAt(location);
      }),
      fromPhaser.on('zone:enter', (z) => setZone(z)),
      fromPhaser.on('zone:exit', ({ id }) => setZone((z) => (z?.id === id ? null : z))),
      fromPhaser.on('interact', answer),
      fromPhaser.on('collectible:pickup', ({ id }) => {
        const found = pickUp(id);
        if (found) {
          toast.show({ tone: 'success', title: `${found.name} found`, body: `${found.done} of ${found.total} this chapter.` });
        }
      }),
      fromPhaser.on('player:running', ({ running: r }) => {
        running.current = r;
      }),
      fromPhaser.on('player:moved', ({ x }) => setWrenX(x)),
      fromPhaser.on('input:device', ({ device: d }) => setInputDevice(d)),
      fromPhaser.on('command', ({ name }) => shortcut(name)),
    ];
    return () => offs.forEach((off) => off());
  }, []);

  // Lamp oil: spent while running, recovered otherwise; a dry lamp stops the running.
  useEffect(() => {
    let canRun = true;
    let tipped = false;
    const STEP_MS = 100;
    const timer = setInterval(() => {
      if (frozenRef.current) return;
      const { oil } = getState().player;
      const next = running.current ? oil - (OIL_SPEND * STEP_MS) / 1000 : oil + (OIL_REFILL * STEP_MS) / 1000;
      setOil(Math.min(MAX_OIL, next));
      if (!tipped && running.current && next < OIL_TIP_AT) {
        tipped = true;
        oilTip();
      }
      if (canRun && next <= 0) {
        canRun = false;
        toPhaser.emit('player:stamina', { canRun: false });
      } else if (!canRun && next >= OIL_RECOVERED) {
        canRun = true;
        toPhaser.emit('player:stamina', { canRun: true });
      }
    }, STEP_MS);
    toPhaser.emit('player:stamina', { canRun: true });
    return () => clearInterval(timer);
  }, []);

  // Escape pauses; I, C and M are the shortcuts (PRD §5.6).
  useEscapeKey(() => openOverlay('pause'));
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (getState().session.overlays.length > 0 || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === 'i') shortcut('inventory');
      else if (key === 'c') shortcut('codex');
      else if (key === 'm') shortcut('map');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Play time, banked while the page is visible (moved here from the Phase 3 stub).
  const chapter = progress.currentChapter;
  useEffect(() => {
    let since: number | null = document.visibilityState === 'visible' ? performance.now() : null;
    const bank = () => {
      const now = performance.now();
      if (since !== null) recordPlayTime(chapter, now - since);
      since = document.visibilityState === 'visible' ? now : null;
    };
    const timer = setInterval(bank, BANK_MS);
    document.addEventListener('visibilitychange', bank);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', bank);
      bank();
    };
  }, [chapter]);

  return (
    <div className={styles.screen}>
      <h1 className="visually-hidden">{locationFor(progress.currentLocation)?.name ?? 'Vitrea'}</h1>
      <GameViewport scene={scene} sceneKey={sceneKey} />
      <GameHUD progress={progress} player={player} device={device} zone={zone} onShortcut={shortcut} />
      {device === 'touch' && <TouchControls />}
    </div>
  );
}

function shortcut(action: 'inventory' | 'codex' | 'map' | 'pause'): void {
  if (getState().session.overlays.length > 0) return;
  if (action === 'map') goTo('worldMap');
  else openOverlay(action);
}
