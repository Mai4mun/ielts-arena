import { chromium, expect } from "@playwright/test";
import fs from "node:fs/promises";
await fs.mkdir("artifacts", { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:5173");
const click = (n) => page.getByRole("button", { name: n, exact: true }).click();
const results = [];
const pass = (n) => {
  console.log("PASS", n);
  results.push({ name: n, status: "PASS" });
};
await page.evaluate(() => {
  document.documentElement.requestFullscreen = () =>
    Promise.reject(new Error("Denied in test"));
});
await click("Enter focus mode");
await expect(page.locator(".navbar")).toBeHidden();
await expect(page.locator(".exit-focus")).toBeVisible();
await page.locator(".exit-focus").click();
await expect(page.locator(".navbar")).toBeVisible();
pass("Denied fullscreen retains usable distraction-free fallback");
await click("Bookmarks");
await click("Save current page");
await expect(page.locator(".bookmark-list b")).toContainText("Home");
await click("Close dialog");
pass("Home page can be bookmarked through the collection utility");
await page.setViewportSize({ width: 390, height: 844 });
await click("Open navigation menu");
await click("Increase drawer font size");
expect(
  await page.evaluate(
    () => getComputedStyle(document.documentElement).fontSize,
  ),
).toBe("17.6px");
await click("Decrease drawer font size");
await click("Close dialog");
pass("Touch-sized classroom font controls remain accessible on small screens");
await page.setViewportSize({ width: 1440, height: 1080 });
await click("Teach with Smart Board");
await click("Maximize board");
await click("Export & backup");
const chooser = page.waitForEvent("filechooser");
await page
  .getByRole("button", { name: "Import a backup Open a Batch 107 JSON file" })
  .click();
await (
  await chooser
).setFiles({
  name: "damaged.json",
  mimeType: "application/json",
  buffer: Buffer.from(
    JSON.stringify({
      format: "from-batch-107",
      version: 1,
      board: { name: "broken", slides: [{ id: "invalid" }] },
    }),
  ),
});
await expect(page.locator(".app-toast")).toContainText("invalid slide");
await click("Close panel");
await expect(page.locator(".canvas-host")).toBeVisible();
pass("Damaged backup is rejected without replacing or crashing the board");
const kinds = [
  ["Straight line", "line"],
  ["Arrow", "arrow"],
  ["Rectangle", "rect"],
  ["Circle", "circle"],
  ["Triangle", "triangle"],
  ["Pencil", "stroke"],
  ["Highlighter", "stroke"],
];
for (let i = 0; i < kinds.length; i++) {
  await click(kinds[i][0]);
  let r = await page.locator(".canvas-plane").boundingBox();
  let x = r.x + r.width * (0.2 + i * 0.07),
    y = r.y + r.height * 0.4;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 32, y + 35, { steps: 6 });
  await page.mouse.up();
}
await page.waitForTimeout(1700);
const objects = await page.evaluate(async () => {
  const db = await new Promise((res) => {
    const r = indexedDB.open("from-batch-107");
    r.onsuccess = () => res(r.result);
  });
  return new Promise((res) => {
    let r = db.transaction("boards").objectStore("boards").getAll();
    r.onsuccess = () => res(r.result[0].slides[0].objects);
  });
});
expect(objects.map((o) => o.type)).toEqual(kinds.map((k) => k[1]));
expect(objects.at(-1).opacity).toBe(0.3);
pass(
  "All geometric tools, pencil and transparent highlighter create real objects",
);
await click("Text");
let r = await page.locator(".canvas-plane").boundingBox();
await page.mouse.click(r.x + r.width * 0.3, r.y + r.height * 0.65);
await page.locator(".text-editor").fill("Original text");
await click("Add to board");
await page.getByRole("button", { name: "Selected", exact: true }).click();
await page.locator(".text-editor").fill("Edited text");
await click("Save changes");
await page.waitForTimeout(1700);
pass("Text can be inserted and reopened for editing");
await click("Classroom timer");
await click("Stopwatch");
await click("Start");
await click("Close timer");
await page.waitForTimeout(1200);
await click("Classroom timer");
await expect(page.locator(".timer-digits")).not.toHaveText("00:00");
await click("Reset timer");
await click("Close timer");
pass("Closing and reopening the timer preserves its running state");
await page.emulateMedia({ reducedMotion: "reduce" });
const duration = await page
  .locator(".drawing-tools")
  .evaluate((el) => getComputedStyle(el).animationDuration);
expect(["0s", "1e-06s"]).toContain(duration);
pass("Reduced-motion CSS is honored");
expect(errors).toEqual([]);
await fs.writeFile(
  "artifacts/edge-results.json",
  JSON.stringify({ results, errors }, null, 2),
);
await page.screenshot({ path: "artifacts/board-tools.png" });
await browser.close();
