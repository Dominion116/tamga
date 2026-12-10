import { useEffect, useLayoutEffect, useState } from 'react';
import { BASE_HEIGHT, BASE_WIDTH } from '@tamga/shared';
import { coarsePointer } from './landscape';

/*
 * Fitting the game to the screen (PRD §5.15). The layout needs at least 320×180 art pixels; the
 * scale is the largest at which that fits, and whatever room is left over becomes more view, not a
 * border. So a long phone sees more street to the sides, and a tablet more sky. On a touch screen
 * held upright the whole game is turned a quarter clockwise, because iPhones do not let a page turn
 * the screen itself.
 */

/** The most the stage shows, in art pixels: the size of the World Map at 1×. */
const MAX_WIDTH = 640;
const MAX_HEIGHT = 360;

/** The largest scale at which 320×180 art pixels fit, to a hundredth. */
export function computeScale(viewportWidth: number, viewportHeight: number): number {
  const fit = Math.min(viewportWidth / BASE_WIDTH, viewportHeight / BASE_HEIGHT);
  return Math.max(1, Math.floor(fit * 100) / 100);
}

/** The screen as the game sees it, in CSS pixels: when turned, its width is the phone's height. */
interface GameScreen {
  width: number;
  height: number;
  turned: boolean;
}

function readScreen(mayTurn: boolean): GameScreen {
  const vv = window.visualViewport;
  // Times vv.scale, so pinching to zoom the page does not shrink the game under the fingers.
  const width = vv ? vv.width * vv.scale : window.innerWidth;
  const height = vv ? vv.height * vv.scale : window.innerHeight;
  const turned = mayTurn && height > width && coarsePointer();
  return turned ? { width: height, height: width, turned } : { width, height, turned };
}

function useScreen(mayTurn: boolean): GameScreen {
  const [screen, setScreen] = useState(() => readScreen(mayTurn));
  useLayoutEffect(() => {
    const update = () => {
      const next = readScreen(mayTurn);
      setScreen((s) => (s.width === next.width && s.height === next.height && s.turned === next.turned ? s : next));
    };
    update();
    window.addEventListener('resize', update);
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, [mayTurn]);
  return screen;
}

/** What is on the page now, for turning pointer positions back into the game's own directions. */
let current: GameScreen = { width: 0, height: 0, turned: false };

/** A pointer's position in the game's own directions. */
export function pointOf(event: { clientX: number; clientY: number }): { x: number; y: number } {
  return current.turned ? { x: event.clientY, y: current.height - event.clientX } : { x: event.clientX, y: event.clientY };
}

/** An element's box in the game's own directions. */
export function boxOf(element: Element): { left: number; top: number; width: number; height: number } {
  const r = element.getBoundingClientRect();
  return current.turned
    ? { left: r.top, top: current.height - r.right, width: r.height, height: r.width }
    : { left: r.left, top: r.top, width: r.width, height: r.height };
}

export interface StageFit {
  /** CSS pixels per art pixel. */
  scale: number;
  /** The stage, in CSS pixels. */
  width: number;
  height: number;
}

/**
 * Fits the stage to the screen and publishes it on <html>: `--px`, the screen's and the stage's
 * sizes, and `data-turned`. A fixed scale (from Settings) is capped to what fits.
 */
export function useStageFit(fixedScale: number | undefined, mayTurn: boolean): StageFit {
  const screen = useScreen(mayTurn);
  const auto = computeScale(screen.width, screen.height);
  const scale = fixedScale === undefined ? auto : Math.min(fixedScale, auto);
  const width = Math.min(screen.width, MAX_WIDTH * scale);
  const height = Math.min(screen.height, MAX_HEIGHT * scale);

  useLayoutEffect(() => {
    const root = document.documentElement;
    current = screen;
    root.toggleAttribute('data-turned', screen.turned);
    root.style.setProperty('--px', `${scale}px`);
    root.style.setProperty('--screen-w', `${screen.width}px`);
    root.style.setProperty('--screen-h', `${screen.height}px`);
    root.style.setProperty('--stage-h', `${height}px`);
  }, [screen, scale, height]);

  // Leaving the game (the #dev page) gives the page back as it was.
  useEffect(
    () => () => {
      current = { width: 0, height: 0, turned: false };
      const root = document.documentElement;
      root.removeAttribute('data-turned');
      ['--screen-w', '--screen-h', '--stage-h'].forEach((name) => root.style.removeProperty(name));
    },
    [],
  );

  return { scale, width, height };
}

/** Sets `--px` for a page that is not the game (the #dev page), which may preview any scale. */
export function usePageScale(fixedScale?: number): number {
  const screen = useScreen(false);
  const scale = fixedScale ?? computeScale(screen.width, screen.height);
  useEffect(() => {
    document.documentElement.style.setProperty('--px', `${scale}px`);
  }, [scale]);
  return scale;
}
