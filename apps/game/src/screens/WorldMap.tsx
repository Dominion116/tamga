import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { LocationId } from '@tamga/content';
import { chapterFor, chapterNumeral, locationFor, MAP_HEIGHT, MAP_WIDTH } from '@tamga/content';
import { coarsePointer } from '../app/landscape';
import { useReducedMotion } from '../app/motion';
import { boxOf, pointOf } from '../app/scale';
import { useEscapeKey } from '../app/useEscapeKey';
import { VitreaMap } from '../art/VitreaMap';
import type { CourierPhase } from '../components/map/CourierWipe';
import { CourierWipe } from '../components/map/CourierWipe';
import { CourierRoute, routeReached } from '../components/map/CourierRoute';
import { LocationPanel } from '../components/map/LocationPanel';
import { MapLocation } from '../components/map/MapLocation';
import { NextPointer } from '../components/map/NextPointer';
import { NightCounter } from '../components/map/NightCounter';
import { PixelButton } from '../components/ui';
import { goTo, travelTo } from '../state/actions';
import { markerFor, nightsToMidwinter, travelBlock, visibleMarkers } from '../state/map';
import { nextStep } from '../state/guide';
import { newProgress } from '../state/progress';
import { getState, useStore } from '../state/store';
import styles from './WorldMap.module.css';

/** Whole-number zoom only (PRD §5.5): each map pixel is 1 or 2 art pixels. */
type Zoom = 1 | 2;

/** The camera: zoom, and the map pixel (× zoom) at the viewport's top-left, in art pixels. */
interface Camera {
  z: Zoom;
  x: number;
  y: number;
}

interface Size {
  w: number;
  h: number;
}

const PAN_STEP = 24;
/** Screen pixels a pointer must move before a press becomes a drag. */
const DRAG_SLOP = 4;

const WARD_LABELS: readonly { text: string; x: number; y: number }[] = [
  { text: 'The Millreach', x: 128, y: 28 },
  { text: 'The Glass Spire', x: 320, y: 66 },
  { text: 'Brinehook Docks', x: 548, y: 222 },
  { text: 'The Lower Ring', x: 104, y: 204 },
];

function readPx(): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--px')) || 1;
}

function clamp(cam: Camera, view: Size): Camera {
  const maxX = Math.max(0, MAP_WIDTH * cam.z - view.w);
  const maxY = Math.max(0, MAP_HEIGHT * cam.z - view.h);
  return { z: cam.z, x: Math.min(maxX, Math.max(0, cam.x)), y: Math.min(maxY, Math.max(0, cam.y)) };
}

/** Changes zoom keeping the map point under `at` (viewport art pixels) where it is. */
function zoomAt(cam: Camera, z: Zoom, at: { x: number; y: number }, view: Size): Camera {
  if (z === cam.z) return cam;
  const k = z / cam.z;
  return clamp({ z, x: (cam.x + at.x) * k - at.x, y: (cam.y + at.y) * k - at.y }, view);
}

/** The part of the viewport the location panel leaves uncovered: left of the side panel, or above the sheet. */
function clearArea(view: Size): Size {
  return coarsePointer() ? { w: view.w, h: Math.round(view.h * 0.4) } : { w: view.w - 124, h: view.h };
}

/** Pans, if needed, so a place sits in the uncovered part of the map. */
function keepClear(cam: Camera, pos: { x: number; y: number }, view: Size): Camera {
  const area = clearArea(view);
  const x = pos.x * cam.z - cam.x;
  const y = pos.y * cam.z - cam.y;
  const m = 20;
  if (x > m && x < area.w - m && y > m + 16 && y < area.h - m) return cam;
  return clamp({ z: cam.z, x: pos.x * cam.z - area.w / 2, y: pos.y * cam.z - (area.h + 16) / 2 }, view);
}

function centredOn(z: Zoom, pos: { x: number; y: number }, view: Size): Camera {
  return clamp({ z, x: pos.x * z - view.w / 2, y: pos.y * z - view.h / 2 }, view);
}

/**
 * The World Map (PRD §5.5): Vitrea at 640×360, panned by drag, arrow keys or touch, zoomed 1× or
 * 2× by wheel, pinch or +/-. Markers for every known place; the panel to travel; the night counter
 * in the corner. In Chapter 3 every ward is lit and the courier route is drawn.
 */
export function WorldMap() {
  const saved = useStore((s) => s.progress.current);
  const progress = useMemo(() => saved ?? newProgress(), [saved]);
  const reduced = useReducedMotion();

  const viewportRef = useRef<HTMLDivElement>(null);
  const view = useRef<Size>({ w: 320, h: 180 });
  const [cam, setCam] = useState<Camera>({ z: 1, x: 0, y: 0 });
  const [selected, setSelected] = useState<LocationId | null>(null);
  const [trip, setTrip] = useState<{ phase: CourierPhase; to: LocationId } | null>(null);
  const [arrival, setArrival] = useState('');

  const here = locationFor(progress.currentLocation);
  const chapter = chapterFor(progress.currentChapter);
  const next = nextStep(progress);
  const numeral = chapterNumeral(chapter);
  const lit = progress.currentChapter === 'ch3';
  const completed = progress.completedChapters.filter((c) => c !== 'prologue').length;
  const warmth = lit ? 0.9 : Math.min(0.4, 0.06 + completed * 0.07);
  const markers = visibleMarkers(progress);
  /** The next step's place, when it is a place on the map that Wren can see and is not standing at. */
  const nextPlace = next && next.location !== progress.currentLocation ? markers.find((m) => m.location.id === next.location)?.location : undefined;
  const selectedMarker = selected ? markers.find((m) => m.location.id === selected) : undefined;

  // Measure the viewport in art pixels; the first time, centre on Wren.
  const centred = useRef(false);
  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const px = readPx();
      view.current = { w: el.clientWidth / px, h: el.clientHeight / px };
      if (!centred.current && here) {
        centred.current = true;
        // Close up on a touch screen, where the places need room between them for a finger.
        const z: Zoom = coarsePointer() ? 2 : 1;
        // With the next place close enough, centre between it and Wren so both are in view.
        const goal = nextStep(getState().progress.current ?? newProgress());
        const there = goal && goal.location !== here.id ? locationFor(goal.location)?.mapPos : undefined;
        const fits = there && Math.abs(there.x - here.mapPos.x) * z < view.current.w - 160 && Math.abs(there.y - here.mapPos.y) * z < view.current.h - 140;
        const middle = there && fits ? { x: (there.x + here.mapPos.x) / 2, y: (there.y + here.mapPos.y) / 2 } : here.mapPos;
        setCam(centredOn(z, middle, view.current));
      } else {
        setCam((c) => clamp(c, view.current));
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const pan = useCallback((dx: number, dy: number) => {
    setCam((c) => clamp({ ...c, x: c.x + dx, y: c.y + dy }, view.current));
  }, []);

  const zoomTo = useCallback((z: Zoom, at?: { x: number; y: number }) => {
    setCam((c) => zoomAt(c, z, at ?? { x: view.current.w / 2, y: view.current.h / 2 }, view.current));
  }, []);

  /** A point on the screen as viewport art pixels. */
  const toView = (point: { x: number; y: number }) => {
    const box = viewportRef.current ? boxOf(viewportRef.current) : { left: 0, top: 0 };
    const px = readPx();
    return { x: (point.x - box.left) / px, y: (point.y - box.top) / px };
  };

  // The wheel zooms around the cursor. Registered by hand: React's wheel listener is passive.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.deltaY === 0) return;
      const at = toView(pointOf(event));
      setCam((c) => zoomAt(c, event.deltaY < 0 ? 2 : 1, at, view.current));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // ── Drag and pinch ──
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef({ travelled: 0, dragging: false, pinch: 0 });
  const swallowClick = useRef(false);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointers.current.set(event.pointerId, pointOf(event));
    if (pointers.current.size === 1) drag.current = { travelled: 0, dragging: false, pinch: 0 };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      drag.current.pinch = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      drag.current.dragging = true;
    }
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const last = pointers.current.get(event.pointerId);
    if (!last) return;
    const now = pointOf(event);
    pointers.current.set(event.pointerId, now);

    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      const ratio = distance / (drag.current.pinch || distance);
      if (ratio > 1.3 || ratio < 0.77) {
        const mid = toView({ x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 });
        zoomTo(ratio > 1 ? 2 : 1, mid);
        drag.current.pinch = distance;
      }
      return;
    }

    const dx = now.x - last.x;
    const dy = now.y - last.y;
    drag.current.travelled += Math.abs(dx) + Math.abs(dy);
    if (!drag.current.dragging && drag.current.travelled > DRAG_SLOP) {
      drag.current.dragging = true;
      // Captured only once it is a drag, so a plain click still reaches the marker under it.
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (drag.current.dragging) {
      const px = readPx();
      pan(-dx / px, -dy / px);
    }
  };

  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    if (drag.current.dragging) swallowClick.current = true;
    if (pointers.current.size === 0) drag.current = { travelled: 0, dragging: false, pinch: 0 };
  };

  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.stopPropagation();
    event.preventDefault();
  };

  const onMapClick = (event: MouseEvent<HTMLDivElement>) => {
    // A click on open map (not a marker) closes the panel.
    if (!(event.target as HTMLElement).closest('button')) setSelected(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-PAN_STEP, 0],
      ArrowRight: [PAN_STEP, 0],
      ArrowUp: [0, -PAN_STEP],
      ArrowDown: [0, PAN_STEP],
    };
    const move = moves[event.key];
    if (move) pan(...move);
    else if (event.key === '+' || event.key === '=') zoomTo(2);
    else if (event.key === '-' || event.key === '_') zoomTo(1);
    else return;
    event.preventDefault();
  };

  /** Keeps a focused marker on screen, for keyboard players tabbing through places. */
  const onMarkerFocus = (pos: { x: number; y: number }) => {
    setCam((c) => {
      const x = pos.x * c.z - c.x;
      const y = pos.y * c.z - c.y;
      const margin = 24;
      const inside = x > margin && x < view.current.w - margin && y > margin + 20 && y < view.current.h - margin;
      return inside ? c : centredOn(c.z, pos, view.current);
    });
  };

  // ── Travel ──
  const arrive = (id: LocationId) => {
    if (travelTo(id) !== null) return;
    const to = locationFor(id);
    if (!to) return;
    setArrival(`Wren arrives at ${to.name}.`);
    setCam((c) => keepClear(c, to.mapPos, view.current));
  };

  const travel = (id: LocationId) => {
    if (travelBlock(progress, id) !== null || trip) return;
    if (reduced) arrive(id);
    else setTrip({ phase: 'cover', to: id });
  };

  const onTripStep = () => {
    if (!trip) return;
    if (trip.phase === 'cover') {
      arrive(trip.to);
      setTrip({ ...trip, phase: 'reveal' });
    } else {
      setTrip(null);
    }
  };

  useEscapeKey(() => {
    if (trip) return;
    if (selected) setSelected(null);
    else goTo('chapterSelect');
  });

  const chapterLabelFor = (id: LocationId) => {
    const l = locationFor(id);
    if (!l || l.chapter === progress.currentChapter) return undefined;
    const n = chapterNumeral(chapterFor(l.chapter));
    return n ? `Chapter ${n}` : 'Prologue';
  };

  return (
    <div className={styles.screen} data-lit={lit || undefined}>
      <div
        ref={viewportRef}
        className={styles.viewport}
        tabIndex={0}
        role="region"
        aria-label="Map of Vitrea. Arrow keys pan, plus and minus zoom."
        aria-describedby="map-help"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
        onClick={onMapClick}
        onKeyDown={onKeyDown}
      >
        <div
          className={styles.world}
          style={{
            width: `calc(${MAP_WIDTH * cam.z} * var(--px))`,
            height: `calc(${MAP_HEIGHT * cam.z} * var(--px))`,
            transform: `translate(calc(${-Math.round(cam.x)} * var(--px)), calc(${-Math.round(cam.y)} * var(--px)))`,
          }}
        >
          <VitreaMap warmth={warmth}>{lit && <CourierRoute reached={routeReached(progress.flags, progress.completedObjectives)} />}</VitreaMap>
          {WARD_LABELS.map((w) => (
            <span
              key={w.text}
              className={styles.ward}
              style={{ left: `calc(${w.x * cam.z} * var(--px))`, top: `calc(${w.y * cam.z} * var(--px))` }}
              aria-hidden="true"
            >
              {w.text}
            </span>
          ))}
          <ul className={styles.markers} aria-label="Places">
            {markers.map((m) => (
              <li key={m.location.id} onFocus={() => onMarkerFocus(m.location.mapPos)}>
                <MapLocation
                  marker={m}
                  zoom={cam.z}
                  selected={selected === m.location.id}
                  chapterLabel={chapterLabelFor(m.location.id)}
                  next={!!next && next.location === m.location.id}
                  onSelect={() => {
                    setSelected(m.location.id);
                    setCam((c) => keepClear(c, m.location.mapPos, view.current));
                  }}
                />
              </li>
            ))}
          </ul>
        </div>
        {nextPlace && !trip && (
          <NextPointer
            x={nextPlace.mapPos.x * cam.z - cam.x}
            y={nextPlace.mapPos.y * cam.z - cam.y}
            view={view.current}
            name={nextPlace.name}
            onGo={() => setCam((c) => centredOn(c.z, nextPlace.mapPos, view.current))}
          />
        )}
      </div>

      <header className={styles.header}>
        <PixelButton variant="glass" size="sm" onClick={() => goTo('chapterSelect')}>
          Back
        </PixelButton>
        <h1 className={styles.title}>
          {numeral ? `Chapter ${numeral}` : 'Prologue'} · {chapter.title}
          {next && (
            <span className={styles.next}>
              Next: {next.location === progress.currentLocation ? 'Select Wren’s pin, then choose Go in.' : next.text}
            </span>
          )}
        </h1>
        <NightCounter nights={nightsToMidwinter(progress)} />
      </header>

      <div className={styles.zoom}>
        <PixelButton
          variant="glass"
          size="sm"
          aria-label={cam.z === 1 ? 'Zoom in' : 'Zoom out'}
          onClick={() => zoomTo(cam.z === 1 ? 2 : 1)}
        >
          {cam.z === 1 ? '+' : '−'}
        </PixelButton>
        {here && (
          <PixelButton
            variant="glass"
            size="sm"
            onClick={() => {
              setSelected(here.id);
              setCam((c) => keepClear(centredOn(c.z, here.mapPos, view.current), here.mapPos, view.current));
            }}
          >
            Find Wren
          </PixelButton>
        )}
      </div>
      <p id="map-help" className={styles.srOnly}>
        Drag or use the arrow keys to pan; wheel, pinch or plus and minus to zoom. Choose a place to see it and travel.
      </p>
      <p className={styles.srOnly} role="status">
        {arrival}
      </p>

      {selectedMarker && (
        <LocationPanel
          key={selectedMarker.location.id}
          marker={markerFor(progress, selectedMarker.location)}
          progress={progress}
          block={travelBlock(progress, selectedMarker.location.id)}
          onTravel={() => travel(selectedMarker.location.id)}
          onEnter={() => goTo('gameplay')}
          onClose={() => setSelected(null)}
        />
      )}

      <CourierWipe
        phase={trip?.phase ?? 'idle'}
        to={(trip && locationFor(trip.to)?.name) ?? ''}
        onDone={onTripStep}
      />
    </div>
  );
}
