import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.goto("http://localhost:5173");
const result = await page.evaluate(async () => {
  const { exportCanvas, bounds } = await import("/src/lib/renderBoard.ts");
  const obj = {
    id: "ink-test",
    type: "line",
    layerId: "layer-test",
    color: "#e4ebe2",
    size: 6,
    opacity: 1,
    points: [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ],
  };
  const canvas = await exportCanvas({
    id: "slide-test",
    name: "Export contrast check",
    background: "blank",
    layers: [{ id: "layer-test", name: "Ink", visible: true, locked: false }],
    objects: [obj],
  });
  return {
    pixel: Array.from(
      canvas.getContext("2d").getImageData(150, 100, 1, 1).data,
    ),
    box: bounds({
      ...obj,
      type: "rect",
      points: [
        { x: 200, y: 200 },
        { x: 100, y: 100 },
      ],
    }),
  };
});
expect(result.pixel.slice(0, 3)).toEqual([40, 51, 68]);
expect(result.box).toEqual({ x: 100, y: 100, w: 100, h: 100 });
console.log("PASS dark-theme light ink remains readable on light exports");
console.log("PASS reverse-drag shapes retain normalized selection bounds");
await browser.close();
