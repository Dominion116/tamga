import type { ComponentType } from 'react';
import { useEffect, useState } from 'react';
import { BootLoader } from '../screens/BootLoader';
import { ChapterComplete } from '../screens/ChapterComplete';
import { ChapterSelect } from '../screens/ChapterSelect';
import { Credits } from '../screens/Credits';
import { Ending } from '../screens/Ending';
import { Gameplay } from '../screens/Gameplay';
import { Landing } from '../screens/Landing';
import { MainMenu } from '../screens/MainMenu';
import { WorldMap } from '../screens/WorldMap';
import type { ScreenId } from '../state/store';
import { useStore } from '../state/store';
import { useReducedMotion } from './motion';
import type { WipePhase } from './Wipe';
import { Wipe } from './Wipe';
import styles from './ScreenRouter.module.css';

const SCREENS: Record<ScreenId, ComponentType> = {
  boot: BootLoader,
  landing: Landing,
  menu: MainMenu,
  chapterSelect: ChapterSelect,
  worldMap: WorldMap,
  gameplay: Gameplay,
  chapterComplete: ChapterComplete,
  ending: Ending,
  credits: Credits,
};

/**
 * The screen machine (PRD §6.1): exactly one screen at a time, chosen by `session.screen`.
 * Changes run through the Wipe: cover, swap while covered, reveal. With reduced motion, a cut.
 * The landing page is a cut too: it fills the window, and the Wipe only covers the stage.
 */
export function ScreenRouter() {
  const target = useStore((s) => s.session.screen);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState<ScreenId>(target);
  const [phase, setPhase] = useState<WipePhase>('idle');

  useEffect(() => {
    if (target === shown || phase !== 'idle') return;
    if (reduced || target === 'landing' || shown === 'landing') setShown(target);
    else setPhase('cover');
  }, [target, shown, phase, reduced]);

  const onWipeDone = () => {
    if (phase === 'cover') {
      // Swap to whatever is wanted now; it may have changed again mid-wipe.
      setShown(target);
      setPhase('reveal');
    } else {
      setPhase('idle');
    }
  };

  const Screen = SCREENS[shown];
  return (
    <>
      <main key={shown} className={styles.screen}>
        <Screen />
      </main>
      <Wipe phase={phase} onDone={onWipeDone} />
    </>
  );
}
