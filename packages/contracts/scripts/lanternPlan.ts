/*
 * Lanternfall's wardens, mirrored from the contract (test/Lanternfall.ts checks them against wardenAt),
 * and a planner over their public routes: used by the tests and by the scripted Sepolia round.
 */
export const ROUTES: number[][][] = [
  [[2, 2, 9, 2, 9, 5, 2, 5], [5, 7, 5, 10, 9, 10, 9, 7]],
  [[1, 1, 8, 1, 8, 4, 1, 4], [3, 6, 8, 6, 8, 9, 3, 9], [10, 3, 10, 10]],
  [[2, 1, 8, 1, 8, 3, 2, 3], [5, 5, 5, 10], [8, 6, 10, 6, 10, 9, 8, 9]],
];
export const GRID = 12;
export const STAIRS = [11, 0];
export const PELL = 1;
export const [UP, DOWN, LEFT, RIGHT, STAY] = [0, 1, 2, 3, 4];

export function wardenAt(floor: number, warden: number, turn: number): [number, number] {
  const p = ROUTES[floor][warden];
  const n = p.length / 2;
  const leg = (i: number) => {
    const j = (i + 1) % n;
    return Math.max(Math.abs(p[2 * i] - p[2 * j]), Math.abs(p[2 * i + 1] - p[2 * j + 1]));
  };
  let total = 0;
  for (let i = 0; i < n; i++) total += leg(i);
  let step = (warden * 3 + turn) % total;
  for (let i = 0; i < n; i++) {
    const l = leg(i);
    if (step < l) {
      const [ax, ay, bx, by] = [p[2 * i], p[2 * i + 1], p[2 * ((i + 1) % n)], p[2 * ((i + 1) % n) + 1]];
      return [bx > ax ? ax + step : bx < ax ? ax - step : ax, by > ay ? ay + step : by < ay ? ay - step : ay];
    }
    step -= l;
  }
  throw new Error("unreachable");
}

export function stepOf(x: number, y: number, dir: number): [number, number] {
  if (dir === UP && y > 0) return [x, y - 1];
  if (dir === DOWN && y < GRID - 1) return [x, y + 1];
  if (dir === LEFT && x > 0) return [x - 1, y];
  if (dir === RIGHT && x < GRID - 1) return [x + 1, y];
  return [x, y];
}

export function caughtAt(floor: number, x: number, y: number, turn: number): boolean {
  for (let w = 0; w < ROUTES[floor].length; w++) {
    if (floor === 2 && w === PELL) continue;
    const [wx, wy] = wardenAt(floor, w, turn);
    if (Math.abs(x - wx) <= 1 && Math.abs(y - wy) <= 1) return true;
  }
  return false;
}

/** Breadth-first over (x, y, turn) from the floor's start: the shortest safe moves to the goal. */
export function plan(floor: number, goal: "stairs" | "caught" | "pell"): number[] {
  type Node = { x: number; y: number; t: number; path: number[] };
  const seen = new Set<string>();
  const queue: Node[] = [{ x: 0, y: 11, t: 0, path: [] }];
  while (queue.length) {
    const { x, y, t, path } = queue.shift()!;
    if (t > 120) continue;
    for (const dir of [UP, RIGHT, DOWN, LEFT, STAY]) {
      const [nx, ny] = stepOf(x, y, dir);
      const caught = caughtAt(floor, nx, ny, t + 1);
      const next = [...path, dir];
      if (goal === "caught" && caught) return next;
      if (caught) continue;
      if (goal === "stairs" && nx === STAIRS[0] && ny === STAIRS[1]) return next;
      if (goal === "pell" && floor === 2 && (t + 1 + PELL) % 2 === 0) {
        const [px, py] = wardenAt(2, PELL, t + 1);
        if (Math.abs(nx - px) <= 2 && Math.abs(ny - py) <= 2) return next;
      }
      const key = `${nx},${ny},${t + 1}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ x: nx, y: ny, t: t + 1, path: next });
    }
  }
  throw new Error(`No path to ${goal} on floor ${floor}`);
}
