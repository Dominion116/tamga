import type { ComponentType } from 'react';
import { useEffect, useState } from 'react';
import { BootLoader } from '../screens/BootLoader';
import { Credits } from '../screens/Credits';
import { MainMenu } from '../screens/MainMenu';
import { PlaceholderScreen } from '../screens/PlaceholderScreen';
import type { ScreenId } from '../state/store';
import { useStore } from '../state/store';
import { useReducedMotion } from './motion';
import type { WipePhase } from './Wipe';
import { Wipe } from './Wipe';
import styles from './ScreenRouter.module.css';

/** Screens that later phases build; until then they say so and lead back to the menu. */
const ChapterSelect = () => <PlaceholderScreen title="Chapter Select" phase={3} />;
const WorldMap = () => <PlaceholderScreen title="World Map" phase={4} />;
const Gameplay = () => <PlaceholderScreen title="Prologue" phase={5} note="Your autosave is kept, so Continue now works." />;
const ChapterComplete = () => <PlaceholderScreen title="Chapter Complete" phase={3} />;

const SCREENS: Record<ScreenId, ComponentType> = {
  boot: BootLoader,
  menu: MainMenu,
  chapterSelect: ChapterSelect,
  worldMap: WorldMap,
  gameplay: Gameplay,
  chapterComplete: ChapterComplete,
  credits: Credits,
};

/**
 * The screen machine (PRD §6.1): exactly one screen at a time, chosen by `session.screen`.
 * Changes run through the Wipe: cover, swap while covered, reveal. With reduced motion, a cut.
 */
export function ScreenRouter() {
  const target = useStore((s) => s.session.screen);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState<ScreenId>(target);
  const [phase, setPhase] = useState<WipePhase>('idle');

  useEffect(() => {
    if (target === shown || phase !== 'idle') return;
    if (reduced) setShown(target);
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
      <div key={shown} className={styles.screen}>
        <Screen />
      </div>
      <Wipe phase={phase} onDone={onWipeDone} />
    </>
  );
}
