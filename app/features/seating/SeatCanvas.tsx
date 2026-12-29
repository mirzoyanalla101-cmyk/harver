import { Box, IconButton, Stack } from "@chakra-ui/react";
import { Minus, Plus, Scan } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { Seat, SeatMapData, SeatState } from "./types";

type Loaded = Omit<SeatMapData, "seats"> & { seats: Seat[] };
interface Props {
  map: Loaded;
  states: Map<number, SeatState>;
  selected: Set<number>;
  onToggle: (seat: Seat) => void;
  /** Seats to bring into view when `key` changes. */
  focus: { key: number; seats: Seat[] } | null;
}
interface View {
  scale: number;
  x: number;
  y: number;
}

const SIZE = 17; // seat width in map units
const INK = "#1B1730";
const letterOn: Record<string, string> = { "#FFC629": INK, "#FF5A3D": INK };
const wheelchair = "M12 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-1 1.5h2v4h4.5l2 6-1.9.6-1.6-4.6H11v-6ZM9.5 11v2.1a4 4 0 1 0 5 5h2A6 6 0 1 1 9.5 11Z";

/**
 * All seats on one canvas: thousands stay smooth, where thousands of page elements would not.
 * The canvas is for pointers only. SeatList offers the same seats to keyboards and screen readers.
 */
export function SeatCanvas({ map, states, selected, onToggle, focus }: Props) {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<View>({ scale: 1, x: 0, y: 0 });
  const fitScale = useRef(1);
  const frame = useRef(0);
  const moving = useRef(0);
  /** Where a running zoom is heading, so a resize half-way does not lose it. */
  const goal = useRef<View | null>(null);
  /** The box size the current view was worked out for. */
  const size = useRef({ w: 0, h: 0 });

  // Seats in a coarse grid, so a tap only checks its neighbours.
  const grid = useMemo(() => {
    const cells = new Map<string, Seat[]>();
    for (const seat of map.seats) {
      const key = `${Math.floor(seat.x / 40)},${Math.floor(seat.y / 40)}`;
      const cell = cells.get(key);
      if (cell) cell.push(seat);
      else cells.set(key, [seat]);
    }
    return cells;
  }, [map]);

  const stageLabel = t("seats.stage");
  const draw = useCallback(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = c.width / ratio;
    const h = c.height / ratio;
    const { scale, x, y } = view.current;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * x, ratio * y);
    const font = getComputedStyle(c).fontFamily;

    const { stage } = map;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(stage.x, stage.y, stage.width, stage.height, [6, 6, 40, 40]);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `650 ${Math.min(stage.height * 0.42, 34)}px ${font}`;
    ctx.fillText(stageLabel, stage.x + stage.width / 2, stage.y + stage.height / 2);

    ctx.fillStyle = "#F3F1FB";
    for (const section of map.sections) {
      ctx.beginPath();
      section.outline.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      ctx.fill();
    }

    const left = -x / scale - SIZE;
    const top = -y / scale - SIZE;
    const right = (w - x) / scale + SIZE;
    const bottom = (h - y) / scale + SIZE;
    const detail = SIZE * scale; // seat width on screen
    const half = SIZE / 2;
    for (const seat of map.seats) {
      if (seat.x < left || seat.x > right || seat.y < top || seat.y > bottom) continue;
      const mine = selected.has(seat.id);
      const state = states.get(seat.id) ?? "free";
      const zone = map.zones[seat.zone];
      const color = zone?.color ?? INK;
      if (state === "sold" && !mine) {
        // Small and crossed: recognisable without colour.
        if (detail > 9) {
          ctx.strokeStyle = "#A7A2BC";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(seat.x - 3.5, seat.y - 3.5);
          ctx.lineTo(seat.x + 3.5, seat.y + 3.5);
          ctx.moveTo(seat.x + 3.5, seat.y - 3.5);
          ctx.lineTo(seat.x - 3.5, seat.y + 3.5);
          ctx.stroke();
        } else {
          ctx.fillStyle = "#C6C1D8";
          ctx.fillRect(seat.x - 2.5, seat.y - 2.5, 5, 5);
        }
        continue;
      }
      const grow = mine ? 1.22 : 1;
      const r = half * grow;
      ctx.beginPath();
      if (detail < 6 && !mine) ctx.rect(seat.x - r, seat.y - r, r * 2, r * 2);
      else ctx.roundRect(seat.x - r, seat.y - r, r * 2, r * 2, seat.accessible ? 3 : [r, r, 3, 3]);
      if (state === "held" && !mine) {
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = "#5C5773";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let d = -SIZE; d <= SIZE; d += 5) {
          ctx.moveTo(seat.x - half + d, seat.y + half);
          ctx.lineTo(seat.x + half + d, seat.y - half);
        }
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.fillStyle = mine ? INK : color;
      ctx.fill();
      if (mine) {
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(seat.x - 4.5, seat.y + 0.5);
        ctx.lineTo(seat.x - 1.2, seat.y + 3.8);
        ctx.lineTo(seat.x + 4.8, seat.y - 3);
        ctx.stroke();
      } else if (seat.accessible && detail > 8) {
        ctx.save();
        ctx.translate(seat.x - 7, seat.y - 7);
        ctx.scale(14 / 24, 14 / 24);
        ctx.fillStyle = letterOn[color] ?? "#fff";
        ctx.fill(new Path2D(wheelchair));
        ctx.restore();
      } else if (detail > 13 && zone) {
        ctx.fillStyle = letterOn[color] ?? "#fff";
        ctx.font = `700 ${detail > 26 ? 8 : 9.5}px ${font}`;
        ctx.fillText(detail > 26 ? String(seat.number) : zone.code, seat.x, seat.y + 1);
      }
    }
    // Row numbers once there is room for them.
    if (detail > 19) {
      ctx.fillStyle = "#5C5773";
      ctx.font = `600 9px ${font}`;
      let previous: Seat | undefined;
      for (const seat of map.seats) {
        if (!previous || previous.row !== seat.row || previous.section !== seat.section) ctx.fillText(seat.row, seat.x - SIZE * 0.95, seat.y);
        previous = seat;
      }
    }
  }, [map, states, selected, stageLabel]);

  const drawRef = useRef(draw);
  const redraw = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => drawRef.current());
  }, []);
  useEffect(() => {
    drawRef.current = draw;
    redraw();
  }, [draw, redraw]);

  const limits = useCallback(
    (v: View): View => {
      const c = box.current;
      if (!c) return v;
      const scale = Math.min(Math.max(v.scale, fitScale.current), 3.2);
      // Keep at least part of the room on screen; centre it when it is smaller than the box.
      const clamp = (offset: number, size: number, room: number) => {
        const length = room * scale;
        return length <= size ? (size - length) / 2 : Math.min(size * 0.45, Math.max(size - length - size * 0.45, offset));
      };
      return { scale, x: clamp(v.x, c.clientWidth, map.width), y: clamp(v.y, c.clientHeight, map.height) };
    },
    [map],
  );

  const go = useCallback(
    (target: View, smooth = true) => {
      cancelAnimationFrame(moving.current);
      const end = limits(target);
      goal.current = null;
      if (box.current) size.current = { w: box.current.clientWidth, h: box.current.clientHeight };
      if (!smooth || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        view.current = end;
        redraw();
        return;
      }
      goal.current = end;
      const start = view.current;
      const began = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - began) / 260);
        const e = 1 - (1 - p) ** 3;
        view.current = { scale: start.scale + (end.scale - start.scale) * e, x: start.x + (end.x - start.x) * e, y: start.y + (end.y - start.y) * e };
        drawRef.current();
        if (p < 1) moving.current = requestAnimationFrame(step);
        else goal.current = null;
      };
      moving.current = requestAnimationFrame(step);
    },
    [limits, redraw],
  );

  const zoomAt = useCallback(
    (factor: number, px?: number, py?: number, smooth = true) => {
      const c = box.current;
      if (!c) return;
      const cx = px ?? c.clientWidth / 2;
      const cy = py ?? c.clientHeight / 2;
      const v = view.current;
      const scale = Math.min(Math.max(v.scale * factor, fitScale.current), 3.2);
      const k = scale / v.scale;
      go({ scale, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k }, smooth);
    },
    [go],
  );

  const fit = useCallback((smooth: boolean) => go({ scale: fitScale.current, x: 0, y: 0 }, smooth), [go]);

  useEffect(() => {
    const c = canvas.current;
    const b = box.current;
    if (!c || !b) return;
    let first = true;
    const observer = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const current = goal.current ?? view.current;
      const wasFit = first || Math.abs(current.scale - fitScale.current) < 0.001;
      c.width = Math.round(b.clientWidth * ratio);
      c.height = Math.round(b.clientHeight * ratio);
      fitScale.current = Math.min(b.clientWidth / map.width, b.clientHeight / map.height);
      if (wasFit) fit(false);
      // Keep whatever was in the middle in the middle.
      else go({ ...current, x: current.x + (b.clientWidth - size.current.w) / 2, y: current.y + (b.clientHeight - size.current.h) / 2 }, false);
      first = false;
      drawRef.current();
    });
    observer.observe(b);
    void document.fonts.ready.then(redraw);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(moving.current);
    };
  }, [map, fit, go, redraw]);

  // Bring suggested seats into view.
  const shown = useRef(0);
  useEffect(() => {
    const b = box.current;
    if (!focus || !b || focus.key === shown.current || focus.seats.length === 0) return;
    shown.current = focus.key;
    const x = focus.seats.reduce((s, r) => s + r.x, 0) / focus.seats.length;
    const y = focus.seats.reduce((s, r) => s + r.y, 0) / focus.seats.length;
    const scale = Math.max(1.3, view.current.scale);
    go({ scale, x: b.clientWidth / 2 - x * scale, y: b.clientHeight / 2 - y * scale });
  }, [focus, go]);

  // Pointers: drag to move, two fingers or the wheel to zoom, tap to choose.
  const latest = useRef({ grid, onToggle });
  useEffect(() => {
    latest.current = { grid, onToggle };
  });
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let travelled = 0;
    let pinched = false;
    const at = (e: MouseEvent) => {
      const rect = c.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      c.setPointerCapture(e.pointerId);
      cancelAnimationFrame(moving.current);
      goal.current = null;
      pointers.set(e.pointerId, at(e));
      if (pointers.size === 1) {
        travelled = 0;
        pinched = false;
      } else pinched = true;
    };
    const move = (e: PointerEvent) => {
      const old = pointers.get(e.pointerId);
      if (!old) return;
      const now = at(e);
      if (pointers.size === 1) {
        travelled += Math.hypot(now.x - old.x, now.y - old.y);
        if (travelled > 8) {
          view.current = limits({ ...view.current, x: view.current.x + now.x - old.x, y: view.current.y + now.y - old.y });
          redraw();
        }
      } else if (pointers.size === 2) {
        const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
        if (other) {
          const before = Math.hypot(old.x - other.x, old.y - other.y) || 1;
          const after = Math.hypot(now.x - other.x, now.y - other.y);
          view.current = limits({ ...view.current, x: view.current.x + (now.x - old.x) / 2, y: view.current.y + (now.y - old.y) / 2 });
          zoomAt(after / before, (now.x + other.x) / 2, (now.y + other.y) / 2, false);
        }
      }
      pointers.set(e.pointerId, now);
    };
    const up = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId) || pointers.size > 0 || pinched || travelled > 8 || e.type === "pointercancel") return;
      const { x, y } = at(e);
      const v = view.current;
      const wide = e.pointerType !== "mouse";
      // Seats too small to hit on purpose: the first tap comes closer instead.
      if (SIZE * v.scale < (wide ? 19 : 9)) {
        zoomAt((wide ? 27 : 20) / (SIZE * v.scale), x, y);
        return;
      }
      const mx = (x - v.x) / v.scale;
      const my = (y - v.y) / v.scale;
      let hit: Seat | undefined;
      let best = Math.max(SIZE * 0.62, (wide ? 16 : 0) / v.scale);
      const gx = Math.floor(mx / 40);
      const gy = Math.floor(my / 40);
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (const seat of latest.current.grid.get(`${gx + i},${gy + j}`) ?? []) {
            const d = Math.hypot(seat.x - mx, seat.y - my);
            if (d < best) {
              best = d;
              hit = seat;
            }
          }
      if (hit) latest.current.onToggle(hit);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const { x, y } = at(e);
      cancelAnimationFrame(moving.current);
      zoomAt(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006), x, y, false);
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("wheel", wheel, { passive: false });
    return () => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      c.removeEventListener("wheel", wheel);
    };
  }, [limits, redraw, zoomAt]);

  const control = { variant: "solid", size: "md", bg: "white", color: "ink", borderWidth: "1px", borderColor: "slate", _hover: { bg: "lilac" } } as const;
  return (
    <Box ref={box} position="relative" w="full" h="full" overflow="hidden">
      <canvas
        ref={canvas}
        role="img"
        aria-label={t("seats.canvas")}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", touchAction: "none", cursor: "pointer" }}
      />
      <Stack position="absolute" right={3} bottom={3} gap={1.5}>
        <IconButton {...control} aria-label={t("seats.zoomIn")} onClick={() => zoomAt(1.6)}>
          <Plus />
        </IconButton>
        <IconButton {...control} aria-label={t("seats.zoomOut")} onClick={() => zoomAt(1 / 1.6)}>
          <Minus />
        </IconButton>
        <IconButton {...control} aria-label={t("seats.fit")} onClick={() => fit(true)}>
          <Scan />
        </IconButton>
      </Stack>
    </Box>
  );
}
