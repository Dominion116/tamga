import Phaser from 'phaser';
import type { SceneData } from './bridge';
import { LocationScene } from './LocationScene';

/*
 * The Phaser game (PRD §5.6): a canvas as big as the stage in art pixels, drawn at the stage's zoom, without
 * smoothing. Imported only by GameViewport through a dynamic import, so Phaser is its own chunk and
 * the menus never load it.
 */

/** The canvas in whole art pixels, and how many CSS pixels each one takes. */
export interface View {
  width: number;
  height: number;
  zoom: number;
}

export function createGame(parent: HTMLElement, first: SceneData, { width, height, zoom }: View): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width,
    height,
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    backgroundColor: '#0a1320',
    banner: false,
    disableContextMenu: true,
    scale: { mode: Phaser.Scale.ScaleModes.NONE, width, height, zoom },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 900 }, debug: false } },
    // The touch controls are DOM buttons, so the canvas takes no pointer input of its own.
    input: { keyboard: true, mouse: false, touch: false, gamepad: true },
    audio: { noAudio: true },
    scene: [],
  });
  game.scene.add('location', LocationScene, true, first);
  return game;
}

/** Follows the stage's size and scale. */
export function setView(game: Phaser.Game, { width, height, zoom }: View): void {
  game.scale.setZoom(zoom);
  game.scale.resize(width, height);
}

export function destroyGame(game: Phaser.Game): void {
  // Let each scene go of the bridge first: destroying a game does not shut its scenes down.
  game.scene.getScenes(false).forEach((scene: Phaser.Scene) => (scene as unknown as { dispose?: () => void }).dispose?.());
  game.destroy(true);
}
