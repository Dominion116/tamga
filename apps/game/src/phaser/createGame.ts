import Phaser from 'phaser';
import { BASE_HEIGHT, BASE_WIDTH } from '@tamga/shared';
import type { SceneData } from './bridge';
import { LocationScene } from './LocationScene';

/*
 * The Phaser game (PRD §5.6): a 320×180 canvas drawn at the stage's zoom, pixel art drawn without
 * smoothing. Imported only by GameViewport through a dynamic import, so Phaser is its own chunk and
 * the menus never load it.
 */
export function createGame(parent: HTMLElement, first: SceneData, zoom: number): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: BASE_WIDTH,
    height: BASE_HEIGHT,
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    backgroundColor: '#0a1320',
    banner: false,
    disableContextMenu: true,
    scale: { mode: Phaser.Scale.ScaleModes.NONE, width: BASE_WIDTH, height: BASE_HEIGHT, zoom },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 900 }, debug: false } },
    // The touch controls are DOM buttons, so the canvas takes no pointer input of its own.
    input: { keyboard: true, mouse: false, touch: false, gamepad: true },
    audio: { noAudio: true },
    scene: [],
  });
  game.scene.add('location', LocationScene, true, first);
  return game;
}

/** Follows the stage's scale. */
export function setZoom(game: Phaser.Game, zoom: number): void {
  game.scale.setZoom(zoom);
}

export function destroyGame(game: Phaser.Game): void {
  game.destroy(true);
}
