import { chromium, expect } from "@playwright/test";
import fs from "node:fs/promises";
await fs.mkdir("artifacts", { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 1080 },
  acceptDownloads: true,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) =>
  d.type() === "confirm"
    ? d.accept()
    : d.accept(d.defaultValue() || "Renamed board"),
);
const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, status: "PASS" });
    console.log("PASS", name);
  } catch (e) {
    results.push({ name, status: "FAIL", error: e.message });
    console.error("FAIL", name, e.message);
    await page.screenshot({ path: "artifacts/failure.png" });
    throw e;
  }
}
const read = () =>
  page.evaluate(async () => {
    const db = await new Promise((res, rej) => {
      let r = indexedDB.open("from-batch-107");
      r.onsuccess = () => res(r.result);
      r.onerror = rej;
    });
    return await new Promise((res, rej) => {
      const r = db.transaction("boards").objectStore("boards").getAll();
      r.onsuccess = () => res(r.result);
      r.onerror = rej;
    });
  });
async function saved() {
  await page.waitForTimeout(1900);
  return (await read())[0];
}
const click = (name) => page.getByRole("button", { name, exact: true }).click();
async function canvasPoint(x = 0.4, y = 0.4) {
  return page.locator(".canvas-plane").evaluate(
    (el, { x, y }) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width * x, y: r.top + r.height * y };
    },
    { x, y },
  );
}
async function draw(x = 0.3, y = 0.4) {
  const a = await canvasPoint(x, y);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(a.x + 45, a.y - 25, { steps: 10 });
  await page.mouse.move(a.x + 100, a.y + 35, { steps: 10 });
  await page.mouse.up();
}
await page.goto("http://localhost:5173");
await page.waitForTimeout(900);
await test("Homepage and ten destinations", async () => {
  await expect(page.locator(".skill-card")).toHaveCount(4);
  await expect(page.locator(".resource-card")).toHaveCount(5);
  await expect(page.locator(".intro-card")).toHaveCount(1);
  await click("Show Writing sections");
  await page.getByRole("link", { name: "Task 1", exact: true }).click();
  await expect(page.locator(".content-heading h1")).toContainText(
    "Writing Task 1",
  );
  await page.locator(".brand-logo").click();
  await click("Show Speaking sections");
  await page.getByRole("link", { name: "Cue Card", exact: true }).click();
  await expect(page.locator(".content-heading h1")).toContainText(
    "Speaking Cue Card",
  );
});
await test("Drawer, nested Notes and persisted dark theme", async () => {
  await click("Open navigation menu");
  await click("Expand Notes");
  await expect(page.locator(".drawer-subnav a")).toHaveCount(4);
  await click("Collapse Notes");
  await click("Switch to dark theme");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await click("Close dialog");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await click("Open navigation menu");
  await click("Switch to light theme");
  await click("Close dialog");
});
await test("Keyboard search and page navigation", async () => {
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("writing task 2");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page.locator(".content-heading h1")).toContainText(
    "Writing Task 2",
  );
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("does not exist");
  await expect(page.locator(".search-none")).toBeVisible();
  await page.keyboard.press("Escape");
});
await test("Font scaling persists", async () => {
  await click("Increase classroom font size");
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).fontSize,
    ),
  ).toBe("17.6px");
  await page.reload();
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).fontSize,
    ),
  ).toBe("17.6px");
  await click("Decrease classroom font size");
});
await test("Create and draw a persistent board in split-screen", async () => {
  await click("Teach with Smart Board");
  await page.waitForTimeout(600);
  await expect(page.locator(".board-dock")).toBeVisible();
  await draw();
  const d = await saved();
  expect(d.slides[0].objects.length).toBe(1);
  expect(d.slides[0].objects[0].points.length).toBeGreaterThan(10);
});
await test("Undo and redo real objects", async () => {
  await click("Undo · Ctrl Z");
  expect((await saved()).slides[0].objects.length).toBe(0);
  await page.keyboard.press("Control+Shift+z");
  expect((await saved()).slides[0].objects.length).toBe(1);
});
await test("Split persists across navigation without canvas remount", async () => {
  await page
    .locator(".canvas-host")
    .evaluate((el) => (el.dataset.testToken = "persistent"));
  await click("Open navigation menu");
  await page
    .locator(".drawer-nav")
    .getByRole("link", { name: "Grammar" })
    .click();
  await expect(page.locator(".content-heading h1")).toContainText("Grammar");
  expect(
    await page.locator(".canvas-host").getAttribute("data-test-token"),
  ).toBe("persistent");
  expect((await saved()).slides[0].objects.length).toBe(1);
});
await test("All split presets and draggable divider", async () => {
  await click("Teaching side by side");
  await page
    .getByRole("button", { name: "More room for the lesson 65 / 35" })
    .click();
  await expect(page.locator('[role="separator"]')).toHaveAttribute(
    "aria-valuenow",
    "65",
  );
  await click("Teaching side by side");
  await page
    .getByRole("button", { name: "More room for ideas 35 / 65" })
    .click();
  await expect(page.locator('[role="separator"]')).toHaveAttribute(
    "aria-valuenow",
    "35",
  );
  const div = page.locator(".split-divider"),
    r = await div.boundingBox();
  await page.mouse.move(r.x, r.y + 200);
  await page.mouse.down();
  await page.mouse.move(700, r.y + 200, { steps: 10 });
  await page.mouse.up();
  expect(+(await div.getAttribute("aria-valuenow"))).toBeGreaterThan(40);
  await div.dblclick({ position: { x: 0, y: 200 }, force: true });
  await expect(div).toHaveAttribute("aria-valuenow", "50");
});
await test("Shapes, text, image and brush options", async () => {
  await click("Maximize board");
  await click("Rectangle");
  await draw(0.3, 0.3);
  await click("Text");
  const a = await canvasPoint(0.4, 0.55);
  await page.mouse.click(a.x, a.y);
  await page.locator(".text-editor").fill("Classroom test");
  await click("Add to board");
  let d = await saved();
  expect(
    d.slides[0].objects.some(
      (o) => o.type === "text" && o.text === "Classroom test",
    ),
  ).toBeTruthy();
  await page
    .locator(".drawing-tools")
    .getByRole("button", { name: "Insert image", exact: true })
    .scrollIntoViewIfNeeded();
  const chooser = page.waitForEvent("filechooser");
  await click("Insert image");
  await (
    await chooser
  ).setFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j3ioAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await page.waitForTimeout(400);
  expect(
    (await saved()).slides[0].objects.some((o) => o.type === "image"),
  ).toBeTruthy();
  await click("Brush settings");
  await page
    .getByRole("slider", { name: "Brush size", exact: true })
    .fill("12");
  await page.getByRole("slider", { name: "Brush opacity" }).fill("0.5");
  await click("Color #5279db");
  await click("Close panel");
  await click("Pen");
  await draw(0.25, 0.65);
  d = await saved();
  let o = d.slides[0].objects.at(-1);
  expect(o.size).toBe(12);
  expect(o.color).toBe("#5279db");
  expect(o.opacity).toBe(0.5);
});
await test("Layer add, lock, hide and protection", async () => {
  await click("Layers");
  await click("Add layer");
  await page
    .locator(".layer-item.chosen")
    .getByRole("button", { name: "Lock layer", exact: true })
    .click();
  let before = (await saved()).slides[0].objects.length;
  await draw(0.6, 0.2);
  expect((await saved()).slides[0].objects.length).toBe(before);
  await page
    .locator(".layer-item.chosen")
    .getByRole("button", { name: "Unlock layer", exact: true })
    .click();
  await draw(0.6, 0.2);
  expect((await saved()).slides[0].objects.length).toBe(before + 1);
  await page
    .locator(".layer-item.chosen")
    .getByRole("button", { name: "Hide layer", exact: true })
    .click();
  expect((await saved()).slides[0].layers.at(-1).visible).toBe(false);
  await click("Close panel");
});
await test("Slides add, duplicate, reorder, delete and backgrounds", async () => {
  await click("Add slide");
  await click("Background & templates");
  await page
    .getByRole("button", { name: "🔲 Grid Paper", exact: true })
    .click();
  await click("Close panel");
  await click("Duplicate slide");
  await click("Move slide left");
  expect((await saved()).slides.length).toBe(3);
  await click("Delete slide");
  const d = await saved();
  expect(d.slides.length).toBe(2);
  expect(d.slides[1].background).toBe("grid");
  await page.locator(".slide-card").first().click();
});
await test("Save and refresh preserve board", async () => {
  await page.keyboard.press("Control+s");
  const d = await saved();
  await page.reload();
  await page.waitForTimeout(600);
  const preview = page
    .locator(".saved-board")
    .filter({ has: page.getByRole("heading", { name: d.name, exact: true }) })
    .last();
  await preview.locator(".saved-preview").click();
  expect(
    (await read()).find((b) => b.id === d.id).slides[0].objects.length,
  ).toBe(d.slides[0].objects.length);
});
await test("JSON, PNG, PDF exports and import", async () => {
  await click("Export & backup");
  let dl = page.waitForEvent("download");
  await page
    .getByRole("button", {
      name: "Board backup Editable JSON · all slides & layers",
    })
    .click();
  const backup = await dl;
  await backup.saveAs("artifacts/board-backup.json");
  let data = JSON.parse(
    await fs.readFile("artifacts/board-backup.json", "utf8"),
  );
  expect(data.format).toBe("from-batch-107");
  dl = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export image PNG · current slide" })
    .click();
  await (await dl).saveAs("artifacts/board-export.png");
  dl = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Export PDF Print-ready · all slides" })
    .click();
  await (await dl).saveAs("artifacts/board-export.pdf");
  const chooser = page.waitForEvent("filechooser");
  await page
    .getByRole("button", { name: "Import a backup Open a Batch 107 JSON file" })
    .click();
  await (await chooser).setFiles("artifacts/board-backup.json");
  await page.waitForTimeout(1100);
  expect(
    (await read()).some((d) => d.name.endsWith("(imported)")),
  ).toBeTruthy();
  await click("Close panel");
});
await test("Board focus floating exit preserves canvas", async () => {
  await click("Board focus");
  await expect(page.locator(".navbar")).toBeHidden();
  await page.getByRole("button", { name: "Exit focus", exact: true }).click();
  await expect(page.locator(".navbar")).toBeVisible();
  expect(await page.locator(".canvas-host").count()).toBe(1);
});
await test("Teacher notes and bookmarks", async () => {
  await click("Private teacher notes");
  await click("New note");
  await page
    .getByRole("textbox", { name: "Note title" })
    .fill("Private reminder");
  await page
    .getByRole("textbox", { name: "Private teacher note" })
    .fill("A note that stays separate.");
  await click("Close dialog");
  await click("Private teacher notes");
  await expect(page.locator(".note-list-item")).toContainText(
    "Private reminder",
  );
  await click("Close dialog");
  await click("Bookmark board");
  await click("Bookmarks");
  await expect(page.locator(".bookmark-list")).toBeVisible();
  await click("Close dialog");
});
await test("Countdown, pause, resume, reset and stopwatch", async () => {
  await click("Classroom timer");
  await page.getByRole("spinbutton", { name: "Countdown minutes" }).fill("0");
  await page.getByRole("spinbutton", { name: "Countdown seconds" }).fill("2");
  await click("Start");
  await page.waitForTimeout(2300);
  await expect(page.locator(".timer-finished")).toBeVisible();
  await click("Reset timer");
  await click("Stopwatch");
  await click("Start");
  await page.waitForTimeout(1200);
  await click("Pause");
  await expect(page.locator(".timer-digits")).toContainText("00:01");
  await click("Resume");
  await page.waitForTimeout(100);
  await click("Reset timer");
  await click("Close timer");
});
await test("All routes exist with intentional empty content", async () => {
  const routes = await page.evaluate(async () => {
    const m = await import("/src/lib/pages.ts");
    return m.pages.map((p) => p.path);
  });
  for (const r of routes) {
    await page.evaluate((r) => (location.hash = "#" + r), r);
    await page.waitForTimeout(60);
    await expect(page.locator("body")).not.toContainText("Page not found");
  }
});
await page.goto("http://localhost:5173");
await page.waitForTimeout(600);
await page.screenshot({ path: "artifacts/home-desktop.png" });
await click("Open navigation menu");
await click("Switch to dark theme");
await click("Close dialog");
await page.screenshot({ path: "artifacts/home-dark.png" });
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: "artifacts/home-mobile.png" });
expect(errors).toEqual([]);
results.push({ name: "No uncaught browser errors", status: "PASS" });
await fs.writeFile(
  "artifacts/test-results.json",
  JSON.stringify(results, null, 2),
);
console.log(JSON.stringify(results, null, 2));
await browser.close();
