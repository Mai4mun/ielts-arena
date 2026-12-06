import type { Slide, BoardObject, Point } from "../types";
export const W = 1600,
  H = 900;
const images = new Map<string, HTMLImageElement>();
export function getImage(src: string, onLoad?: () => void) {
  let im = images.get(src);
  if (!im) {
    if (images.size >= 96) images.delete(images.keys().next().value!);
    im = new Image();
    im.src = src;
    images.set(src, im);
  }
  if (!im.complete && onLoad)
    im.addEventListener("load", onLoad, { once: true });
  return im;
}
export function background(
  ctx: CanvasRenderingContext2D,
  slide: Slide,
  dark = false,
) {
  ctx.save();
  ctx.fillStyle = slide.backgroundCustom || (dark ? "#202837" : "#fffefb");
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = dark ? "#3c485a" : "#e0e5ea";
  ctx.fillStyle = dark ? "#8a99ac" : "#8995a1";
  ctx.lineWidth = 1;
  ctx.font = "18px system-ui";
  const bg = slide.background;
  if (["lined", "ielts"].includes(bg)) {
    for (let y = bg === "ielts" ? 220 : 80; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(60, y);
      ctx.lineTo(W - 60, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "#e8a9a4";
    ctx.beginPath();
    ctx.moveTo(100, 60);
    ctx.lineTo(100, H - 30);
    ctx.stroke();
    if (bg === "ielts") {
      ctx.fillText("WRITING PRACTICE", 65, 55);
      ctx.strokeRect(60, 80, W - 120, 100);
    }
  }
  if (bg === "grid") {
    ctx.beginPath();
    for (let x = 0; x < W; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = 0; y < H; y += 40) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
  }
  if (bg === "dotted") {
    for (let x = 40; x < W; x += 40)
      for (let y = 40; y < H; y += 40) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  if (bg === "vocab") {
    ctx.fillText("WORD", 80, 80);
    ctx.fillText("MEANING", 500, 80);
    ctx.fillText("IN CONTEXT", 1020, 80);
    ctx.strokeRect(60, 100, W - 120, H - 160);
    [460, 980].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 100);
      ctx.lineTo(x, H - 60);
      ctx.stroke();
    });
    for (let y = 200; y < H - 60; y += 100) {
      ctx.beginPath();
      ctx.moveTo(60, y);
      ctx.lineTo(W - 60, y);
      ctx.stroke();
    }
  }
  if (bg === "essay") {
    ["INTRODUCTION", "BODY · IDEA 01", "BODY · IDEA 02", "CONCLUSION"].forEach(
      (t, i) => {
        ctx.fillText(t, 80, 80 + i * 205);
        ctx.strokeRect(60, 100 + i * 205, W - 120, 150);
      },
    );
  }
  if (bg === "presentation") {
    ctx.font = "20px system-ui";
    ctx.fillText("PRESENTATION TITLE", 80, 85);
    ctx.beginPath();
    ctx.moveTo(80, 120);
    ctx.lineTo(W - 80, 120);
    ctx.stroke();
    ctx.strokeRect(80, 180, W - 160, H - 260);
  }
  if (bg === "mindmap") {
    ctx.beginPath();
    ctx.ellipse(800, 450, 160, 75, 0, 0, Math.PI * 2);
    ctx.stroke();
    [
      [330, 220],
      [1270, 220],
      [330, 680],
      [1270, 680],
    ].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.moveTo(800 + (x < 800 ? -140 : 140), 450 + (y < 450 ? -30 : 30));
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.strokeRect(x - 140, y - 55, 280, 110);
    });
  }
  if (bg === "flowchart") {
    [250, 650, 1050].forEach((x, i) => {
      ctx.strokeRect(x, 345, 300, 150);
      if (i < 2) {
        ctx.beginPath();
        ctx.moveTo(x + 300, 420);
        ctx.lineTo(x + 390, 420);
        ctx.lineTo(x + 378, 410);
        ctx.moveTo(x + 390, 420);
        ctx.lineTo(x + 378, 430);
        ctx.stroke();
      }
    });
  }
  ctx.restore();
}
export function drawObject(
  ctx: CanvasRenderingContext2D,
  o: BoardObject,
  onImage?: () => void,
) {
  ctx.save();
  ctx.globalAlpha = o.opacity;
  ctx.strokeStyle = o.color;
  ctx.fillStyle = o.color;
  ctx.lineWidth = o.size;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  let x = o.x || 0,
    y = o.y || 0,
    w = o.w || 0,
    h = o.h || 0;
  if (o.type === "stroke" && o.points?.length) {
    ctx.beginPath();
    let p = o.points;
    ctx.moveTo(p[0].x, p[0].y);
    if (p.length === 1) {
      ctx.lineTo(p[0].x + 0.1, p[0].y + 0.1);
    }
    for (let i = 1; i < p.length; i++) {
      let prev = p[i - 1],
        cur = p[i];
      ctx.quadraticCurveTo(
        prev.x,
        prev.y,
        (prev.x + cur.x) / 2,
        (prev.y + cur.y) / 2,
      );
    }
    ctx.lineTo(p[p.length - 1].x, p[p.length - 1].y);
    ctx.stroke();
  }
  if (o.type === "line" || o.type === "arrow") {
    let p = o.points || [
      { x, y },
      { x: x + w, y: y + h },
    ];
    ctx.beginPath();
    ctx.moveTo(p[0].x, p[0].y);
    ctx.lineTo(p[p.length - 1].x, p[p.length - 1].y);
    ctx.stroke();
    if (o.type === "arrow") {
      let a = p[0],
        b = p[p.length - 1],
        angle = Math.atan2(b.y - a.y, b.x - a.x),
        n = Math.max(18, o.size * 4);
      ctx.beginPath();
      ctx.moveTo(
        b.x - n * Math.cos(angle - 0.45),
        b.y - n * Math.sin(angle - 0.45),
      );
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(
        b.x - n * Math.cos(angle + 0.45),
        b.y - n * Math.sin(angle + 0.45),
      );
      ctx.stroke();
    }
  }
  if (o.type === "rect") ctx.strokeRect(x, y, w, h);
  if (o.type === "circle") {
    ctx.beginPath();
    ctx.ellipse(
      x + w / 2,
      y + h / 2,
      Math.abs(w / 2) || 1,
      Math.abs(h / 2) || 1,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }
  if (o.type === "triangle") {
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.stroke();
  }
  if (o.type === "text") {
    ctx.font = `${o.fontScale || 32}px system-ui`;
    ctx.textBaseline = "top";
    (o.text || "")
      .split("\n")
      .forEach((line, i) =>
        ctx.fillText(line, x, y + i * (o.fontScale || 32) * 1.3),
      );
  }
  if (o.type === "image" && o.src) {
    let im = getImage(o.src, onImage);
    if (im.complete && im.naturalWidth) ctx.drawImage(im, x, y, w, h);
  }
  ctx.restore();
}
export function renderSlide(
  ctx: CanvasRenderingContext2D,
  slide: Slide,
  dark = false,
  onImage?: () => void,
) {
  background(ctx, slide, dark);
  for (let layer of slide.layers) {
    if (layer.visible)
      slide.objects
        .filter((o) => o.layerId === layer.id)
        .forEach((o) => drawObject(ctx, o, onImage));
  }
}
export function bounds(o: BoardObject) {
  if (o.points?.length) {
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const p of o.points) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    // Shape construction also keeps its two pointer endpoints.
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }
  const x = o.x || 0,
    y = o.y || 0,
    w =
      o.w ??
      (o.text || " ").split("\n").reduce((n, l) => Math.max(n, l.length), 1) *
        (o.fontScale || 32) *
        0.6,
    h = o.h ?? (o.fontScale || 32) * 1.3 * (o.text?.split("\n").length || 1);
  return {
    x: w < 0 ? x + w : x,
    y: h < 0 ? y + h : y,
    w: Math.abs(w),
    h: Math.abs(h),
  };
}
export function hitObject(o: BoardObject, p: Point) {
  const b = bounds(o),
    m = Math.max(12, o.size);
  return (
    p.x >= b.x - m &&
    p.x <= b.x + b.w + m &&
    p.y >= b.y - m &&
    p.y <= b.y + b.h + m
  );
}
export async function exportCanvas(slide: Slide) {
  await Promise.all(
    slide.objects
      .filter((o) => o.src)
      .map(
        (o) =>
          new Promise<void>((resolve) => {
            let im = getImage(o.src!);
            if (im.complete) resolve();
            else {
              im.addEventListener("load", () => resolve(), { once: true });
              im.addEventListener("error", () => resolve(), { once: true });
            }
          }),
      ),
  );
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const bg = slide.backgroundCustom;
  const lightPaper =
    !bg ||
    [1, 3, 5].reduce((sum, i) => sum + parseInt(bg.slice(i, i + 2), 16), 0) >
      400;
  const exportSlide = lightPaper
    ? {
        ...slide,
        objects: slide.objects.map((o) =>
          ["#ffffff", "#e4ebe2"].includes(o.color.toLowerCase())
            ? { ...o, color: "#283344" }
            : o,
        ),
      }
    : slide;
  renderSlide(c.getContext("2d")!, exportSlide, false);
  return c;
}
