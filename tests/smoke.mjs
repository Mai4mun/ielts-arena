import { chromium } from "@playwright/test";
const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") console.log("CONSOLE", m.text());
});
await page.goto("http://localhost:5173");
await page.waitForTimeout(2000);
await page.screenshot({ path: "artifacts/home-desktop.png", fullPage: true });
console.log("title", await page.title(), "errors", errors);
await page
  .getByRole("button", { name: "Teach with Smart Board", exact: true })
  .click();
await page.waitForTimeout(1500);
await page.screenshot({ path: "artifacts/split.png" });
console.log("canvas", await page.locator(".canvas-host").boundingBox());
await page.getByRole("button", { name: "Maximize board", exact: true }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: "artifacts/board.png" });
console.log("errors", errors);
await browser.close();
