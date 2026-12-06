import { useRef, useEffect, useState, useLayoutEffect } from "react";
import type { BoardObject, Slide, Point, ToolId } from "../types";
import {
  W,
  H,
  renderSlide,
  drawObject,
  bounds,
  hitObject,
} from "../lib/renderBoard";
import { uid, clamp } from "../lib/utils";
export interface CanvasProps {
  slide: Slide;
  tool: ToolId;
  color: string;
  size: number;
  opacity: number;
  layer: string;
  zoom: number;
  pan: Point;
  dark: boolean;
  selected: string | null;
  setSelected: (id: string | null) => void;
  onChange: (objects: BoardObject[]) => void;
  onView: (zoom: number, pan: Point) => void;
  onText: (p: Point, obj?: BoardObject) => void;
  onFit: (v: number) => void;
  onLocked: () => void;
}
export default function BoardCanvas(p: CanvasProps) {
  const host = useRef<HTMLDivElement>(null),
    base = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLCanvasElement>(null),
    [fit, setFit] = useState(1),
    [dimensions, setDimensions] = useState({ w: 800, h: 500 });
  const latest = useRef(p);
  latest.current = p;
  const working = useRef<BoardObject | null>(null),
    raf = useRef(0),
    moving = useRef<{ id: string; start: Point; original: BoardObject } | null>(
      null,
    ),
    erased = useRef<Set<string>>(new Set()),
    pointers = useRef(new Map<number, Point>()),
    gesture = useRef<{
      distance: number;
      center: Point;
      zoom: number;
      pan: Point;
    } | null>(null),
    drag = useRef<{ screen: Point; pan: Point } | null>(null),
    space = useRef(false);
  const scale = fit * p.zoom;
  const resolution = useRef(1);
  useLayoutEffect(() => {
    if (!host.current) return;
    const ro = new ResizeObserver((es) => {
      const r = es[0].contentRect;
      setDimensions({ w: r.width, h: r.height });
      const f = Math.min((r.width - 48) / W, (r.height - 48) / H);
      if (f > 0) {
        setFit(f);
        latest.current.onFit(f);
      }
    });
    ro.observe(host.current);
    return () => ro.disconnect();
  }, []);
  const render = () => {
    const c = base.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(resolution.current, 0, 0, resolution.current, 0, 0);
    ctx.clearRect(0, 0, W, H);
    renderSlide(ctx, latest.current.slide, latest.current.dark, () => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(render);
    });
  };
  const renderOverlay = () => {
    const c = overlay.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(resolution.current, 0, 0, resolution.current, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const q = latest.current;
    if (working.current) drawObject(ctx, working.current);
    const obj = q.slide.objects.find((o) => o.id === q.selected);
    if (obj && q.slide.layers.find((l) => l.id === obj.layerId)?.visible) {
      const b = bounds(obj);
      ctx.save();
      ctx.strokeStyle = "#5c78ef";
      ctx.lineWidth = 2 / (fit * q.zoom);
      ctx.setLineDash([8 / (fit * q.zoom), 6 / (fit * q.zoom)]);
      ctx.strokeRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16);
      ctx.restore();
    }
  };
  useEffect(() => {
    const d = clamp(
      Math.ceil(scale * (window.devicePixelRatio || 1) * 2) / 2,
      1,
      2,
    );
    if (resolution.current !== d) {
      resolution.current = d;
      for (const c of [base.current, overlay.current])
        if (c) {
          c.width = W * d;
          c.height = H * d;
        }
    }
    render();
    renderOverlay();
  }, [p.slide, p.dark, p.selected, fit, p.zoom]);
  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      base.current?.parentElement?.animate?.(
        [{ opacity: 0.65 }, { opacity: 1 }],
        { duration: 150, easing: "ease-out" },
      );
  }, [p.slide.id]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName)
      ) {
        space.current = true;
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") space.current = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      cancelAnimationFrame(raf.current);
    };
  }, []);
  const coord = (e: { clientX: number; clientY: number }): Point => {
    const r = base.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * W) / r.width,
      y: ((e.clientY - r.top) * H) / r.height,
    };
  };
  const editable = (o: BoardObject) =>
    p.slide.layers.some((l) => l.id === o.layerId && l.visible && !l.locked);
  const schedule = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(renderOverlay);
  };
  const start = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      working.current = null;
      moving.current = null;
      erased.current.clear();
      drag.current = null;
      render();
      renderOverlay();
      const [a, b] = Array.from(pointers.current.values());
      gesture.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        zoom: p.zoom,
        pan: { ...p.pan },
      };
      return;
    }
    if (pointers.current.size > 2) return;
    const pt = coord(e);
    if (space.current || p.tool === "hand") {
      drag.current = {
        screen: { x: e.clientX, y: e.clientY },
        pan: { ...p.pan },
      };
      return;
    }
    if (p.tool === "laser") {
      working.current = {
        id: "laser",
        type: "circle",
        layerId: p.layer,
        color: "#ff4567",
        size: 5,
        opacity: 0.8,
        x: pt.x - 10,
        y: pt.y - 10,
        w: 20,
        h: 20,
      };
      schedule();
      return;
    }
    if (p.tool === "select") {
      const hit = [...p.slide.layers]
        .reverse()
        .flatMap((l) =>
          l.visible
            ? [...p.slide.objects].reverse().filter((o) => o.layerId === l.id)
            : [],
        )
        .find((o) => hitObject(o, pt));
      p.setSelected(hit?.id || null);
      if (hit && editable(hit))
        moving.current = {
          id: hit.id,
          start: pt,
          original: structuredClone(hit),
        };
      else if (hit) p.onLocked();
      return;
    }
    const activeLayer = p.slide.layers.find((l) => l.id === p.layer);
    if (!activeLayer || activeLayer.locked || !activeLayer.visible) {
      p.onLocked();
      return;
    }
    if (p.tool === "text") {
      p.onText(pt);
      return;
    }
    if (p.tool === "image") return;
    if (p.tool === "eraser") {
      erased.current = new Set(
        p.slide.objects
          .filter((o) => editable(o) && hitObject(o, pt))
          .map((o) => o.id),
      );
      previewErase();
      return;
    }
    p.setSelected(null);
    working.current = {
      id: uid("obj"),
      type: ["pen", "pencil", "highlighter"].includes(p.tool)
        ? "stroke"
        : (p.tool as BoardObject["type"]),
      layerId: p.layer,
      color: p.color,
      size:
        p.tool === "highlighter"
          ? p.size * 5
          : p.tool === "pencil"
            ? Math.max(1, p.size * 0.5)
            : p.size,
      opacity: p.tool === "pencil" ? p.opacity * 0.7 : p.opacity,
      points: [pt],
      x: pt.x,
      y: pt.y,
      w: 0,
      h: 0,
    };
    schedule();
  };
  const previewErase = () => {
    const ctx = base.current?.getContext("2d");
    if (ctx)
      renderSlide(
        ctx,
        {
          ...p.slide,
          objects: p.slide.objects.filter((o) => !erased.current.has(o.id)),
        },
        p.dark,
      );
  };
  const move = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gesture.current && pointers.current.size >= 2) {
      const [a, b] = Array.from(pointers.current.values()),
        g = gesture.current;
      const distance = Math.hypot(a.x - b.x, a.y - b.y),
        center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const z = clamp((g.zoom * distance) / g.distance, 0.25, 5);
      const r = host.current!.getBoundingClientRect(),
        cx = g.center.x - r.left - dimensions.w / 2,
        cy = g.center.y - r.top - dimensions.h / 2,
        ratio = z / g.zoom;
      p.onView(z, {
        x: cx - (cx - g.pan.x) * ratio + center.x - g.center.x,
        y: cy - (cy - g.pan.y) * ratio + center.y - g.center.y,
      });
      return;
    }
    if (gesture.current) return;
    if (drag.current) {
      p.onView(p.zoom, {
        x: drag.current.pan.x + e.clientX - drag.current.screen.x,
        y: drag.current.pan.y + e.clientY - drag.current.screen.y,
      });
      return;
    }
    const pt = coord(e);
    if (moving.current) {
      const m = moving.current,
        dx = pt.x - m.start.x,
        dy = pt.y - m.start.y;
      const o = {
        ...m.original,
        x: (m.original.x || 0) + dx,
        y: (m.original.y || 0) + dy,
        points: m.original.points?.map((a) => ({ x: a.x + dx, y: a.y + dy })),
      };
      working.current = o;
      const ctx = base.current!.getContext("2d")!;
      renderSlide(
        ctx,
        { ...p.slide, objects: p.slide.objects.filter((a) => a.id !== m.id) },
        p.dark,
      );
      schedule();
      return;
    }
    if (p.tool === "eraser") {
      p.slide.objects
        .filter((o) => editable(o) && hitObject(o, pt))
        .forEach((o) => erased.current.add(o.id));
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(previewErase);
      return;
    }
    if (!working.current) return;
    const o = working.current;
    if (p.tool === "laser") {
      o.x = pt.x - 10;
      o.y = pt.y - 10;
      schedule();
      return;
    }
    if (o.type === "stroke") {
      const events = e.nativeEvent.getCoalescedEvents?.() || [e.nativeEvent];
      events.forEach((ev) => {
        const a = coord(ev),
          last = o.points![o.points!.length - 1];
        if (Math.hypot(a.x - last.x, a.y - last.y) > 0.7) o.points!.push(a);
      });
    } else {
      const first = o.points![0];
      o.w = pt.x - first.x;
      o.h = pt.y - first.y;
      o.points = [first, pt];
    }
    schedule();
  };
  const end = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (gesture.current) {
      if (!pointers.current.size) gesture.current = null;
      return;
    }
    cancelAnimationFrame(raf.current);
    if (moving.current && working.current) {
      p.onChange(
        p.slide.objects.map((o) =>
          o.id === moving.current!.id ? working.current! : o,
        ),
      );
    } else if (erased.current.size) {
      p.onChange(p.slide.objects.filter((o) => !erased.current.has(o.id)));
    } else if (working.current && p.tool !== "laser") {
      p.onChange([...p.slide.objects, working.current]);
    }
    working.current = null;
    moving.current = null;
    erased.current.clear();
    drag.current = null;
    renderOverlay();
    render();
  };
  const cancel = () => {
    pointers.current.clear();
    gesture.current = null;
    working.current = null;
    moving.current = null;
    erased.current.clear();
    drag.current = null;
    cancelAnimationFrame(raf.current);
    render();
    renderOverlay();
  };
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const q = latest.current;
      if (e.ctrlKey || e.metaKey)
        q.onView(clamp(q.zoom * (e.deltaY > 0 ? 0.9 : 1.1), 0.25, 5), q.pan);
      else q.onView(q.zoom, { x: q.pan.x - e.deltaX, y: q.pan.y - e.deltaY });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  return (
    <div
      className={`canvas-host tool-${p.tool}`}
      ref={host}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={cancel}
      onDoubleClick={(e) => {
        if (p.tool === "select") {
          let o = [...p.slide.objects]
            .reverse()
            .find(
              (o) => o.type === "text" && editable(o) && hitObject(o, coord(e)),
            );
          if (o) p.onText(coord(e), o);
        }
      }}
      aria-label="Interactive board canvas"
      role="application"
    >
      <div
        className="canvas-plane"
        style={{
          width: W,
          height: H,
          left: dimensions.w / 2 + p.pan.x,
          top: dimensions.h / 2 + p.pan.y,
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
      >
        <canvas ref={base} width={W} height={H} />
        <canvas ref={overlay} width={W} height={H} />
      </div>
    </div>
  );
}
