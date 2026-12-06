import { chromium, expect } from "@playwright/test";
import fs from "node:fs/promises";
await fs.mkdir("artifacts", { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 1080 },
  hasTouch: true,
  acceptDownloads: true,
});
const page = await context.newPage();
const errors = [],
  warnings = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") warnings.push(m.text());
});
page.on("dialog", (d) =>
  d.accept(d.type() === "prompt" ? "Renamed test board" : undefined),
);
await page.goto("http://localhost:5173");
await page
  .getByRole("button", { name: "Teach with Smart Board", exact: true })
  .click();
await page.getByRole("button", { name: "Maximize board", exact: true }).click();
await page.waitForTimeout(600);
const cdp = await context.newCDPSession(page);
const read = () =>
  page.evaluate(async () => {
    const db = await new Promise((res) => {
      let r = indexedDB.open("from-batch-107");
      r.onsuccess = () => res(r.result);
    });
    return new Promise((res) => {
      let r = db.transaction("boards").objectStore("boards").getAll();
      r.onsuccess = () => res(r.result);
    });
  });
const saved = async () => {
  await page.waitForTimeout(1700);
  return (await read())[0];
};
const click = (n) => page.getByRole("button", { name: n, exact: true }).click();
let results = [];
const pass = (n) => {
  results.push({ name: n, status: "PASS" });
  console.log("PASS", n);
};
let r = await page.locator(".canvas-plane").boundingBox(),
  cx = r.x + r.width * 0.45,
  cy = r.y + r.height * 0.45;
await cdp.send("Input.dispatchTouchEvent", {
  type: "touchStart",
  touchPoints: [{ x: cx, y: cy, id: 1 }],
});
for (let i = 1; i <= 20; i++)
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: cx + i * 3, y: cy + Math.sin(i / 4) * 15, id: 1 }],
  });
await cdp.send("Input.dispatchTouchEvent", {
  type: "touchEnd",
  touchPoints: [],
});
expect((await saved()).slides[0].objects).toHaveLength(1);
pass("One-finger touch handwriting");
let n = (await saved()).slides[0].objects.length;
await cdp.send("Input.dispatchTouchEvent", {
  type: "touchStart",
  touchPoints: [
    { x: cx - 50, y: cy + 80, id: 2 },
    { x: cx + 50, y: cy + 80, id: 3 },
  ],
});
for (let i = 1; i <= 12; i++) {
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [
      { x: cx - 50 - i * 4, y: cy + 80 + i, id: 2 },
      { x: cx + 50 + i * 4, y: cy + 80 + i, id: 3 },
    ],
  });
}
await cdp.send("Input.dispatchTouchEvent", {
  type: "touchEnd",
  touchPoints: [],
});
await page.waitForTimeout(300);
expect(
  await page.locator(".zoom-controls>button:not(.icon-btn)").innerText(),
).not.toBe("100%");
expect((await saved()).slides[0].objects.length).toBe(n);
pass("Two-finger pinch zoom does not add a stroke or change slides");
await click("Fit to screen");
await click("Select & move");
r = await page.locator(".canvas-plane").boundingBox();
const old = (await saved()).slides[0].objects[0].points[0];
cx = r.x + r.width * 0.45;
cy = r.y + r.height * 0.45;
await page.mouse.move(cx + 25, cy);
await page.mouse.down();
await page.mouse.move(cx + 90, cy + 30, { steps: 10 });
await page.mouse.up();
expect((await saved()).slides[0].objects[0].points[0].x).toBeGreaterThan(
  old.x + 20,
);
pass("Select and move a freehand object");
await click("Duplicate selected object");
expect((await saved()).slides[0].objects.length).toBe(2);
await page.keyboard.press("Delete");
expect((await saved()).slides[0].objects.length).toBe(1);
pass("Duplicate and delete selected objects");
await click("Eraser");
const d = await saved(),
  pt = d.slides[0].objects[0].points[0];
r = await page.locator(".canvas-plane").boundingBox();
await page.mouse.click(
  r.x + (pt.x / 1600) * r.width,
  r.y + (pt.y / 900) * r.height,
);
expect((await saved()).slides[0].objects.length).toBe(0);
pass("Object eraser removes an editable stroke");
await click("Add slide");
await page.getByRole("button", { name: "Previous slide", exact: true }).tap();
await expect(page.locator(".slide-card").first()).toHaveClass(/chosen/);
await page.getByRole("button", { name: "Next slide", exact: true }).tap();
await expect(page.locator(".slide-card").nth(1)).toHaveClass(/chosen/);
pass("Touch slide chevrons work independently of pinch");
await click("Enter focus mode");
await expect(page.locator(".navbar")).toBeHidden();
await click("Exit focus");
await expect(page.locator(".navbar")).toBeVisible();
pass("Global fullscreen/focus enter and floating exit");
await click("Presentation mode");
await expect(page.locator(".navbar")).toBeHidden();
await expect(page.locator(".slide-strip")).toBeHidden();
await page.locator(".exit-focus").click();
pass("Presentation mode enters/exits without losing slides");
await page.locator(".title-button").click();
await saved();
expect((await read())[0].name).toBe("Renamed test board");
await page.locator(".back-library").click();
await page
  .getByRole("button", { name: "Options for Renamed test board", exact: true })
  .click();
await click("Duplicate");
await page.waitForTimeout(300);
await expect(page.locator(".saved-board")).toHaveCount(2);
await page
  .getByRole("button", {
    name: "Options for Renamed test board (copy)",
    exact: true,
  })
  .click();
await click("Delete board");
await page.waitForTimeout(300);
await expect(page.locator(".saved-board")).toHaveCount(1);
pass("Board file rename, duplicate and confirmed deletion");
await page
  .getByRole("button", {
    name: "A little head start Ten thoughtfully simple templates. Explore template gallery",
  })
  .click();
await expect(page.locator(".template-gallery>button")).toHaveCount(10);
await page
  .locator(".template-gallery>button")
  .filter({ has: page.getByRole("heading", { name: "Mind Map", exact: true }) })
  .click();
await page.waitForTimeout(700);
expect((await read()).some((d) => d.template === "mindmap")).toBeTruthy();
pass("Ten templates and new board from template");
await page.locator(".brand-logo").click();
await page.waitForTimeout(300);
await click("Teaching side by side");
await click("Full-width website");
await expect(page.locator(".board-dock")).toBeHidden();
await click("Teach with Smart Board");
await expect(page.locator(".board-dock")).toBeVisible();
pass("Split collapse and reopen preserve board");
for (const [width, height] of [
  [1920, 1080],
  [2560, 1440],
  [3840, 2160],
  [1024, 768],
  [768, 1024],
  [390, 844],
]) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(200);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({ path: `artifacts/split-${width}.png` });
}
pass("No document overflow at 1080p, 1440p, 4K, laptop, tablet and mobile");
await page.setViewportSize({ width: 1440, height: 1080 });
await page.locator(".canvas-host").hover();
await page.keyboard.down("Control");
await page.mouse.wheel(0, -100);
await page.keyboard.up("Control");
await page.waitForTimeout(200);
console.log("consoleErrors", warnings);
expect(errors).toEqual([]);
await fs.writeFile(
  "artifacts/touch-results.json",
  JSON.stringify({ results, errors, warnings }, null, 2),
);
await browser.close();
