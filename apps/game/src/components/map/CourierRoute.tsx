import { COURIER_ROUTE, locationFor } from '@tamga/content';

/*
 * The static dotted courier route through the Chapter 5 gift deliveries (PRD §5.5), drawn inside
 * the map's SVG in map pixels: a 2×2 dot every 6 px between the stops, in delivery order.
 */

const STOPS = COURIER_ROUTE.flatMap((id) => {
  const l = locationFor(id);
  return l ? [l.mapPos] : [];
});

const DOTS = STOPS.slice(1).flatMap((to, i) => {
  const from = STOPS[i]!;
  const n = Math.floor(Math.hypot(to.x - from.x, to.y - from.y) / 6);
  return Array.from({ length: Math.max(0, n - 1) }, (_, k) => ({
    x: Math.round(from.x + ((to.x - from.x) * (k + 1)) / n) - 1,
    y: Math.round(from.y + ((to.y - from.y) * (k + 1)) / n) - 1,
  }));
});

export function CourierRoute() {
  return (
    <g>
      {DOTS.map((d) => (
        <rect key={`${d.x}-${d.y}`} x={d.x} y={d.y} width={2} height={2} fill="#f8d98a" />
      ))}
    </g>
  );
}
