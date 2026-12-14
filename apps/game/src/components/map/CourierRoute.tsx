import { COURIER_ROUTE, locationFor } from '@tamga/content';

/*
 * The dotted courier route through the Chapter 3 gift deliveries (PRD §5.5), drawn inside the
 * map's SVG in map pixels: a 2×2 dot every 6 px between the stops, in delivery order. Legs already
 * walked burn gold; the rest wait in dim wax, and the next stop gets a ring.
 */

const STOPS = COURIER_ROUTE.flatMap((id) => {
  const l = locationFor(id);
  return l ? [l.mapPos] : [];
});

/** Each dot, with the leg it belongs to (leg i runs from stop i to stop i + 1). */
const DOTS = STOPS.slice(1).flatMap((to, leg) => {
  const from = STOPS[leg]!;
  const n = Math.floor(Math.hypot(to.x - from.x, to.y - from.y) / 6);
  return Array.from({ length: Math.max(0, n - 1) }, (_, k) => ({
    leg,
    x: Math.round(from.x + ((to.x - from.x) * (k + 1)) / n) - 1,
    y: Math.round(from.y + ((to.y - from.y) * (k + 1)) / n) - 1,
  }));
});

/** `reached`: how many stops after the first are delivered (0 to the route's length − 1). */
export function CourierRoute({ reached = 0 }: { reached?: number }) {
  const next = STOPS[reached + 1];
  return (
    <g>
      {DOTS.map((d) => (
        <rect key={`${d.x}-${d.y}`} x={d.x} y={d.y} width={2} height={2} fill={d.leg < reached ? '#f8d98a' : '#8a6a3a'} />
      ))}
      {next && <rect x={next.x - 7} y={next.y - 7} width={14} height={14} fill="none" stroke="#f8d98a" strokeWidth={1} strokeDasharray="2 2" />}
    </g>
  );
}

/** How far along the route the story is: each delivery is a flag or an objective. */
export function routeReached(flags: Readonly<Record<string, boolean>>, done: readonly string[]): number {
  const steps = [flags['delivered-market'], flags['delivered-harbour'], done.includes('ch3-deliveries'), done.includes('ch3-last-seal'), done.includes('ch3-midwinter-morning')];
  const first = steps.findIndex((s) => !s);
  return first === -1 ? steps.length : first;
}
