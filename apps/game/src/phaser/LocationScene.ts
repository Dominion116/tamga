import Phaser from 'phaser';
import type { SheetArt } from './art';
import {
  backdropArt,
  benchArt,
  bubbleArt,
  collectibleArt,
  CANDLE,
  GLASS,
  INK,
  lanternArt,
  npcArt,
  tableArt,
  TILE,
  tilesetArt,
  WREN_ANIMS,
  wrenArt,
} from './art';
import type { PropSprite, SceneData, Zone } from './bridge';
import { fromPhaser, toPhaser } from './bridge';
import { interiorTilesetArt, PLACE_ART } from './placeArt';

/*
 * The side-scrolling location template (PRD §5.6): three parallax layers, a ground and walkway tile
 * layer with collision, camera follow inside the world bounds, Wren with idle/walk/run/interact,
 * props whose zones light a candle outline when she is in range, and collectibles picked up by
 * walking over them. It reads input (keyboard, gamepad, and the touch stick through the bridge)
 * and reports through the bridge; it never touches game state.
 */

/** The height the backdrops are painted for. A taller view shows more sky, or wall, above them. */
const VIEW_H = 180;
const TILE_SIZE = 16;
const ROWS = 12;
const GROUND_ROW = 10;
const GROUND_Y = GROUND_ROW * TILE_SIZE;
const WALK_SPEED = 64;
const RUN_SPEED = 112;
const PARALLAX = [0.12, 0.35, 0.65] as const;

interface PropView {
  zone: Zone;
  x: number;
  reach: number;
  highlight: Phaser.GameObjects.Sprite | null;
  bubble: Phaser.GameObjects.Sprite | null;
}

interface Pickup {
  id: string;
  sprite: Phaser.GameObjects.Sprite;
}

type Keys = Record<'W' | 'A' | 'S' | 'D' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'SHIFT' | 'E' | 'SPACE', Phaser.Input.Keyboard.Key>;

const PROP_ART: Record<Exclude<PropSprite, 'npc'>, () => SheetArt> = {
  lantern: lanternArt,
  bench: benchArt,
  table: tableArt,
};

/** Adds a sheet as a texture with numbered frames, plus its highlight twin as `key-hi`. */
function addSheet(scene: Phaser.Scene, key: string, art: SheetArt): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.addCanvas(key, art.canvas);
  for (let f = 0; f < art.frames; f++) texture?.add(f, 0, f * art.frameWidth, 0, art.frameWidth, art.frameHeight);
  if (art.highlight) addSheet(scene, `${key}-hi`, { ...art, canvas: art.highlight, highlight: undefined });
}

function addAnim(scene: Phaser.Scene, key: string, texture: string, start: number, count: number, frameRate: number, repeat: number) {
  if (scene.anims.exists(key)) return;
  scene.anims.create({
    key,
    frames: Array.from({ length: count }, (_, i) => ({ key: texture, frame: start + i })),
    frameRate,
    repeat,
  });
}

/** Places with their own art (placeArt.ts) get their own textures; the rest share their ward's. */
const tilesKey = (d: SceneData) => (PLACE_ART[d.location]?.interior ? 'tiles-interior' : `tiles-${d.ward}`);
const backdropKey = (d: SceneData) => (PLACE_ART[d.location] ? `bg-${d.location}` : `bg-${d.ward}-${d.seed}`);

export class LocationScene extends Phaser.Scene {
  /** This location, as React described it. (`data` is taken: Phaser.Scene has its own.) */
  private spec!: SceneData;
  private wren!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private layer!: Phaser.Tilemaps.TilemapLayer;
  private backdrops: Phaser.GameObjects.TileSprite[] = [];
  private keys: Keys | null = null;
  private props: PropView[] = [];
  private pickups: Pickup[] = [];
  private zone: PropView | null = null;
  private frozen = false;
  private canRun = true;
  private running = false;
  private interacting = false;
  private virtual = { dx: 0, run: false };
  private touchInteract = false;
  private lastX = -1;
  private padWas: Record<string, boolean> = {};
  private usedPad = false;
  private unsubscribe: (() => void)[] = [];
  /** Set once the scene has let go of the bridge: it must not act on anything it hears after that. */
  private disposed = false;
  /** Where the next step is (world x), and the arrow that points to it from the edge of the screen. */
  private goalX: number | null = null;
  private arrow: Phaser.GameObjects.Graphics | null = null;

  constructor() {
    super('location');
  }

  init(data: SceneData): void {
    this.disposed = false;
    this.spec = data;
    this.props = [];
    this.pickups = [];
    this.zone = null;
    this.interacting = false;
    this.running = false;
    this.lastX = -1;
    this.backdrops = [];
    this.arrow = null;
  }

  create(): void {
    const d = this.spec;
    this.makeTextures();

    // The street: ground along the bottom, walkways raised two tiles, a one-tile step at each end.
    const cols = Math.ceil(d.width / TILE_SIZE);
    const grid: number[][] = Array.from({ length: ROWS }, (_, row) =>
      Array.from({ length: cols }, () => (row === GROUND_ROW ? TILE.groundTop : row > GROUND_ROW ? TILE.ground : -1)),
    );
    d.walkways.forEach(({ from, to }) => {
      const a = Math.floor(from / TILE_SIZE);
      const b = Math.ceil(to / TILE_SIZE) - 1;
      for (let c = a; c <= b; c++) {
        grid[GROUND_ROW - 2]![c] = TILE.walkTop;
        grid[GROUND_ROW - 1]![c] = TILE.walk;
      }
      if (a - 1 >= 0) grid[GROUND_ROW - 1]![a - 1] = TILE.walkTop;
      if (b + 1 < cols) grid[GROUND_ROW - 1]![b + 1] = TILE.walkTop;
    });
    const map = this.make.tilemap({ data: grid, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
    const tileset = map.addTilesetImage('tiles', tilesKey(d), TILE_SIZE, TILE_SIZE, 0, 0);
    if (!tileset) throw new Error('Tileset missing');
    this.layer = map.createLayer(0, tileset, 0, 0) as Phaser.Tilemaps.TilemapLayer;
    this.layer.setCollision([TILE.groundTop, TILE.ground, TILE.walkTop, TILE.walk]);
    this.layer.setDepth(0);

    // Props, each with its zone and (for NPCs) the speech-bubble indicator.
    d.props.forEach((p) => {
      const key = p.sprite === 'npc' ? `npc-${p.tint ?? 'plain'}` : p.sprite;
      const highlight = this.add.sprite(p.x, GROUND_Y, `${key}-hi`, 0).setOrigin(0.5, 1).setDepth(4).setVisible(false);
      const sprite = this.add.sprite(p.x, GROUND_Y, key, 0).setOrigin(0.5, 1).setDepth(5);
      let bubble: Phaser.GameObjects.Sprite | null = null;
      if (p.sprite === 'npc') {
        sprite.setFlipX(true);
        highlight.setFlipX(true);
        if (!d.reducedMotion) sprite.play(`${key}-idle`);
        bubble = this.add.sprite(p.x, GROUND_Y - 38, 'bubble', 0).setOrigin(0.5, 1).setDepth(6);
        if (!d.reducedMotion) {
          this.tweens.add({ targets: bubble, y: GROUND_Y - 40, duration: 600, yoyo: true, repeat: -1, ease: 'Stepped' });
        }
      }
      const reach = p.sprite === 'bench' || p.sprite === 'table' ? 22 : 14;
      const zone: Zone = { id: p.id, kind: p.kind, name: p.name, verb: p.verb };
      this.props.push({ zone, x: p.x, reach, highlight, bubble });
    });

    // Collectibles, glowing, on the street or up on a walkway.
    d.collectibles.forEach((c) => {
      const y = (c.high ? GROUND_Y - 2 * TILE_SIZE : GROUND_Y) - 6;
      const sprite = this.add.sprite(c.x, y, 'collectible', 0).setDepth(6);
      if (!d.reducedMotion) {
        sprite.play('collectible-glow');
        this.tweens.add({ targets: sprite, y: y - 2, duration: 700, yoyo: true, repeat: -1, ease: 'Stepped' });
      }
      this.pickups.push({ id: c.id, sprite });
    });

    // Wren.
    this.physics.world.setBounds(0, 0, d.width, ROWS * TILE_SIZE);
    this.wren = this.physics.add.sprite(d.spawnX, GROUND_Y - 1, 'wren', 0);
    this.wren.setOrigin(0.5, 1).setDepth(10);
    this.wren.body.setSize(8, 28).setOffset(4, 4);
    this.wren.setCollideWorldBounds(true);
    this.physics.add.collider(this.wren, this.layer);
    this.wren.play('wren-idle');
    this.wren.on(Phaser.Animations.Events.ANIMATION_COMPLETE, (anim: Phaser.Animations.Animation) => {
      if (anim.key === 'wren-interact') this.interacting = false;
    });

    // Camera: follows Wren inside the location, never showing past its edges.
    const camera = this.cameras.main;
    camera.startFollow(this.wren, true, 0.2, 0.2);
    camera.setRoundPixels(true);
    // Above the painted backdrop: the dark of the ceiling indoors, the night sky outside.
    camera.setBackgroundColor(PLACE_ART[d.location]?.interior ? INK[800] : GLASS[950]);
    this.fitView();
    this.scale.on('resize', this.fitView, this);

    // Input.
    this.keys = (this.input.keyboard?.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT,E,SPACE') as Keys | undefined) ?? null;

    // The bridge.
    this.unsubscribe = [
      toPhaser.on('scene:load', (next) => this.scene.restart(next)),
      toPhaser.on('guide:goal', ({ x }) => {
        this.goalX = x;
      }),
      toPhaser.on('player:freeze', () => this.setFrozen(true)),
      toPhaser.on('player:unfreeze', () => this.setFrozen(false)),
      toPhaser.on('player:stamina', ({ canRun }) => {
        this.canRun = canRun;
      }),
      toPhaser.on('input:virtual', (v) => {
        this.virtual = v;
      }),
      toPhaser.on('input:interact', () => {
        this.touchInteract = true;
      }),
      toPhaser.on('camera:cue', ({ cue, shake }) => {
        // Reduced motion keeps the flash, softened, and drops the shake (PRD §5.16).
        const camera = this.cameras.main;
        if (cue === 'flash') camera.flash(this.spec.reducedMotion ? 120 : 240, 252, 239, 196);
        else if (shake && !this.spec.reducedMotion) camera.shake(260, 0.012);
      }),
      toPhaser.on('npc:emote', ({ id }) => {
        const prop = this.props.find((p) => p.zone.id === id);
        if (prop?.bubble && !this.spec.reducedMotion) {
          this.tweens.add({ targets: prop.bubble, scale: 1.5, duration: 120, yoyo: true, ease: 'Stepped' });
        }
      }),
    ];
    // A scene that restarts shuts down; one in a game that is destroyed only gets destroyed, and
    // would otherwise go on hearing the bridge, and crash on the next freeze (see dispose).
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.dispose());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.dispose());

    this.makeArrow();
    this.setFrozen(this.frozen);
    fromPhaser.emit('scene:ready', { location: d.location });
  }

  /**
   * Fits the camera and the backdrops to the canvas, now and whenever the window changes. The street
   * keeps its place at the bottom of the view, so any extra height goes above the rooftops.
   */
  private fitView(): void {
    const { width, height } = this.scale;
    const camera = this.cameras.main;
    camera.setSize(width, height);
    camera.setBounds(0, VIEW_H - height, this.spec.width, height);
    camera.setDeadzone(48, height);
    // Parallax: three looping layers that scroll slower than the street.
    this.backdrops.forEach((layer) => layer.destroy());
    this.backdrops = [0, 1, 2].map((i) =>
      this.add
        .tileSprite(0, height - VIEW_H, width, VIEW_H, `${backdropKey(this.spec)}-${i}`)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(-30 + i),
    );
  }

  /** A chunky pixel arrow pointing right (flipped for left), in candle gold with a dark edge. */
  private makeArrow(): void {
    const g = this.add.graphics().setScrollFactor(0).setDepth(1000).setVisible(false);
    const draw = (inset: number, color: string) => {
      g.fillStyle(Number.parseInt(color.slice(1), 16), 1);
      // The shaft, then the head in three steps.
      g.fillRect(-10 - inset, -2 - inset, 12 + inset * 2, 4 + inset * 2);
      g.fillRect(0 - inset, -6 - inset, 4 + inset * 2, 12 + inset * 2);
      g.fillRect(4 - inset, -4 - inset, 3 + inset * 2, 8 + inset * 2);
      g.fillRect(7 - inset, -2 - inset, 3 + inset * 2, 4 + inset * 2);
    };
    draw(1, INK[950]);
    draw(0, CANDLE[300]);
    this.arrow = g;
  }

  /** Shows the arrow at the edge of the screen when the next step is out of view; hides it otherwise. */
  private updateArrow(time: number): void {
    const arrow = this.arrow;
    if (!arrow) return;
    const view = this.cameras.main.worldView;
    const goal = this.goalX;
    const off = goal !== null && !this.frozen && (goal < view.x + 8 || goal > view.right - 8);
    if (!off || goal === null) {
      arrow.setVisible(false);
      return;
    }
    const right = goal > view.right;
    const nudge = this.spec.reducedMotion ? 0 : Math.round(Math.sin(time / 180) * 2);
    arrow.setVisible(true);
    arrow.setScale(right ? 1 : -1, 1);
    arrow.setPosition(right ? this.scale.width - 16 - nudge : 16 + nudge, this.scale.height - VIEW_H + 70);
  }

  private makeTextures(): void {
    const d = this.spec;
    addSheet(this, 'wren', wrenArt());
    addAnim(this, 'wren-idle', 'wren', WREN_ANIMS.idle[0], WREN_ANIMS.idle[1], 4, -1);
    addAnim(this, 'wren-walk', 'wren', WREN_ANIMS.walk[0], WREN_ANIMS.walk[1], 10, -1);
    addAnim(this, 'wren-run', 'wren', WREN_ANIMS.run[0], WREN_ANIMS.run[1], 14, -1);
    addAnim(this, 'wren-interact', 'wren', WREN_ANIMS.interact[0], WREN_ANIMS.interact[1], 10, 0);
    (Object.keys(PROP_ART) as (keyof typeof PROP_ART)[]).forEach((k) => addSheet(this, k, PROP_ART[k]()));
    d.props.forEach((p) => {
      if (p.sprite !== 'npc') return;
      const key = `npc-${p.tint ?? 'plain'}`;
      addSheet(this, key, npcArt(p.tint ?? '#5b5666'));
      addAnim(this, `${key}-idle`, key, 0, 2, 2, -1);
    });
    addSheet(this, 'bubble', bubbleArt());
    addSheet(this, 'collectible', collectibleArt());
    addAnim(this, 'collectible-glow', 'collectible', 0, 2, 3, -1);
    const place = PLACE_ART[d.location];
    const tiles = tilesKey(d);
    if (!this.textures.exists(tiles)) this.textures.addCanvas(tiles, place?.interior ? interiorTilesetArt() : tilesetArt(d.ward));
    if (!this.textures.exists(`${backdropKey(d)}-0`)) {
      (place ? place.paint() : backdropArt(d.ward, d.seed)).forEach((c, i) => this.textures.addCanvas(`${backdropKey(d)}-${i}`, c));
    }
  }

  /**
   * Lets go of the bridge. The bridge channels outlive any one game, and a destroyed scene's input
   * is gone: left listening, it threw on the next freeze, which blanked the page when the player
   * came back to the game through the menu.
   */
  dispose(): void {
    this.disposed = true;
    this.scale?.off('resize', this.fitView, this);
    this.unsubscribe.forEach((off) => off());
    this.unsubscribe = [];
  }

  /** Overlays freeze the player (PRD §6.1), and give the keyboard back to the page. */
  private setFrozen(frozen: boolean): void {
    this.frozen = frozen;
    if (this.disposed) return;
    const keyboard = this.input.keyboard;
    if (keyboard) {
      keyboard.enabled = !frozen;
      if (frozen) {
        keyboard.resetKeys();
        keyboard.disableGlobalCapture();
      } else {
        keyboard.enableGlobalCapture();
      }
    }
    if (frozen && this.wren) {
      this.wren.setVelocityX(0);
      this.virtual = { dx: 0, run: false };
      // Going idle cuts the reach short, so its "complete" never comes: let go of Wren here, or she
      // could not walk again after looking at something or talking to someone.
      this.interacting = false;
      this.wren.play('wren-idle', true);
      this.setRunning(false);
    }
  }

  private setRunning(running: boolean): void {
    if (running === this.running) return;
    this.running = running;
    fromPhaser.emit('player:running', { running });
  }

  /**
   * Reads the first gamepad: its stick or d-pad, A, B, and the menu buttons as commands. Quiet, it
   * only remembers which buttons are held: while frozen, so the A that closed a dialogue is not
   * read as a fresh press when Wren is free again.
   */
  private readPad(quiet = false): { dx: number; run: boolean; interact: boolean } {
    const pad = this.input.gamepad && this.input.gamepad.total > 0 ? this.input.gamepad.getPad(0) : null;
    if (!pad) return { dx: 0, run: false, interact: false };
    const stick = pad.leftStick.x;
    const dx = pad.left ? -1 : pad.right ? 1 : Math.abs(stick) > 0.25 ? stick : 0;
    const pressed = (name: string, down: boolean) => {
      const edge = down && !this.padWas[name];
      this.padWas[name] = down;
      return edge;
    };
    const interact = pressed('A', pad.A);
    const menu = pressed('menu', pad.buttons[9]?.pressed ?? false);
    const bag = pressed('Y', pad.Y);
    const codex = pressed('X', pad.X);
    const map = pressed('view', pad.buttons[8]?.pressed ?? false);
    if (quiet) return { dx: 0, run: false, interact: false };
    const active = dx !== 0 || pad.A || pad.B || pad.X || pad.Y || menu || map;
    if (active && !this.usedPad) {
      this.usedPad = true;
      fromPhaser.emit('input:device', { device: 'gamepad' });
    }
    if (menu) fromPhaser.emit('command', { name: 'pause' });
    if (bag) fromPhaser.emit('command', { name: 'inventory' });
    if (map) fromPhaser.emit('command', { name: 'map' });
    if (codex) fromPhaser.emit('command', { name: 'codex' });
    return { dx, run: pad.B || Math.abs(stick) > 0.9, interact };
  }

  update(time: number): void {
    if (!this.wren) return;
    const camera = this.cameras.main;
    this.updateArrow(time);
    this.backdrops.forEach((layer, i) => {
      layer.tilePositionX = Math.round(camera.scrollX * PARALLAX[i]!);
    });
    if (this.frozen) {
      this.readPad(true);
      this.touchInteract = false;
      return;
    }

    const k = this.keys;
    const pad = this.readPad();
    const left = !!(k?.LEFT.isDown || k?.A.isDown);
    const right = !!(k?.RIGHT.isDown || k?.D.isDown);
    let dx = left === right ? 0 : left ? -1 : 1;
    if (dx === 0) dx = pad.dx !== 0 ? Math.sign(pad.dx) : this.virtual.dx !== 0 ? Math.sign(this.virtual.dx) : 0;
    const runHeld = !!k?.SHIFT.isDown || pad.run || this.virtual.run;
    const interact =
      (k ? Phaser.Input.Keyboard.JustDown(k.E) || Phaser.Input.Keyboard.JustDown(k.SPACE) : false) ||
      pad.interact ||
      this.touchInteract;
    this.touchInteract = false;

    const body = this.wren.body;
    const running = dx !== 0 && runHeld && this.canRun;
    this.setRunning(running);
    this.wren.setVelocityX(this.interacting ? 0 : dx * (running ? RUN_SPEED : WALK_SPEED));
    if (dx !== 0) this.wren.setFlipX(dx < 0);

    // Steps: walking into a one-tile rise climbs it, so walkways need no jump.
    if (dx !== 0 && body.onFloor() && (dx > 0 ? body.blocked.right : body.blocked.left)) {
      const aheadX = dx > 0 ? body.right + 1 : body.left - 1;
      const foot = body.bottom - 8;
      const wall = this.layer.getTileAtWorldXY(aheadX, foot);
      const clear = !this.layer.getTileAtWorldXY(aheadX, foot - TILE_SIZE) && !this.layer.getTileAtWorldXY(aheadX, foot - 2 * TILE_SIZE);
      if (wall && clear) body.reset(this.wren.x + dx * 3, this.wren.y - TILE_SIZE);
    }

    if (!this.interacting) {
      this.wren.play(dx === 0 ? 'wren-idle' : running ? 'wren-run' : 'wren-walk', true);
    }

    this.updateZone();
    if (interact && this.zone) {
      this.interacting = true;
      this.wren.setVelocityX(0);
      this.wren.setFlipX(this.zone.x < this.wren.x);
      this.wren.play('wren-interact');
      fromPhaser.emit('interact', this.zone.zone);
    }

    this.collect();

    const x = Math.round(this.wren.x);
    if (Math.abs(x - this.lastX) >= 8) {
      this.lastX = x;
      fromPhaser.emit('player:moved', { x });
    }
  }

  /** The nearest prop in reach, on the street: its outline lights and the prompt shows. */
  private updateZone(): void {
    const onStreet = this.wren.y >= GROUND_Y - 2;
    let best: PropView | null = null;
    if (onStreet) {
      for (const p of this.props) {
        const d = Math.abs(p.x - this.wren.x);
        if (d <= p.reach && (!best || d < Math.abs(best.x - this.wren.x))) best = p;
      }
    }
    if (best === this.zone) return;
    if (this.zone) {
      this.zone.highlight?.setVisible(false);
      fromPhaser.emit('zone:exit', { id: this.zone.zone.id });
    }
    this.zone = best;
    if (best) {
      best.highlight?.setVisible(true);
      fromPhaser.emit('zone:enter', best.zone);
    }
  }

  private collect(): void {
    const feet = this.wren.y;
    this.pickups = this.pickups.filter((p) => {
      const near = Math.abs(p.sprite.x - this.wren.x) <= 8 && p.sprite.y <= feet + 2 && p.sprite.y >= feet - 32;
      if (!near) return true;
      fromPhaser.emit('collectible:pickup', { id: p.id });
      this.tweens.killTweensOf(p.sprite);
      if (this.spec.reducedMotion) p.sprite.destroy();
      else {
        this.tweens.add({ targets: p.sprite, y: p.sprite.y - 12, alpha: 0, duration: 300, ease: 'Stepped', onComplete: () => p.sprite.destroy() });
      }
      return false;
    });
  }
}
