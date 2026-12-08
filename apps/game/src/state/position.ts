/*
 * Wren's x in the current location, as Phaser last reported it (bridge `player:moved`). Kept out of
 * the store: it changes as she walks and only a save ever needs it.
 */
let wrenX: number | null = null;

export function setWrenX(x: number | null): void {
  wrenX = x;
}

export function getWrenX(): number | null {
  return wrenX;
}
