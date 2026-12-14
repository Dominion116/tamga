/*
 * Local typecheck only (see CLAUDE.md). Phaser is not installed in this repo and no sibling project
 * has it, so tsconfig.local.json maps 'phaser' to these deliberately loose types: they let the rest
 * of the game typecheck on this machine. Vercel's build (tsconfig.json) checks the Phaser code
 * against Phaser's real types. Add a name here when new Phaser code needs one.
 */
declare namespace Phaser {
  class Game {
    constructor(config: unknown);
    [key: string]: any;
  }
  class Scene {
    constructor(key?: string);
    [key: string]: any;
  }
  const AUTO: number;
  namespace Scale {
    const ScaleModes: { NONE: number };
  }
  namespace Animations {
    const Events: { ANIMATION_COMPLETE: string };
    type Animation = any;
  }
  namespace Scenes {
    const Events: { SHUTDOWN: string; DESTROY: string };
  }
  namespace Input {
    namespace Keyboard {
      type Key = any;
      function JustDown(key: unknown): boolean;
    }
  }
  namespace GameObjects {
    type Sprite = any;
    type TileSprite = any;
    type Graphics = any;
  }
  namespace Tilemaps {
    type TilemapLayer = any;
  }
  namespace Types {
    namespace Physics {
      namespace Arcade {
        type SpriteWithDynamicBody = any;
      }
    }
  }
}

declare module 'phaser' {
  export = Phaser;
}
