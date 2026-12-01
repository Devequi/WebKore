import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";

const server = await createServer({
  cacheDir: "node_modules/.vite-cards-qa",
  optimizeDeps: { entries: ["tests/dados/qa-browser.html", "tests/dados/position-ui.html"], include: ["react", "react-dom/client", "lucide-react", "recharts"] },
  server: { host: "127.0.0.1", port: 0, open: false },
});
let browser;
try {
  await server.listen();
  const origin = server.resolvedUrls.local[0];
  browser = await chromium.launch({ ...(process.platform === "win32" ? { channel: "msedge" } : {}) });
  const page = await browser.newPage({ viewport: { width: 767, height: 900 }, reducedMotion: "reduce" });
  page.setDefaultNavigationTimeout(120_000);
  page.setDefaultTimeout(60_000);
  const resize = width => page.setViewportSize({ width, height: 900 });
  const fitsViewport = () => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.goto(new URL("tests/dados/qa-browser.html", origin).href);
  const panel = page.locator(".chart-panel");
  const control = panel.locator(".collapsible-panel__heading-toggle");
  const table = panel.locator("details");
  await table.locator("summary").click();
  await control.press("Enter");
  await expect(control).toHaveAttribute("aria-expanded", "false");

  for (const width of [768, 1366]) {
    await resize(width);
    await expect(control).toHaveCount(0);
    const title = panel.getByRole("heading");
    await title.click();
    await expect(title).not.toHaveCSS("cursor", "pointer");
    await expect(table.locator("table")).toBeVisible();
    await table.locator("summary").click();
    await expect(table.locator("table")).toBeHidden();
    await table.locator("summary").click();
    await fitsViewport();
  }
  await resize(390);
  await expect(control).toHaveAttribute("aria-expanded", "false");
  await control.press("Space");
  await expect(table.locator("table")).toBeVisible();
  await fitsViewport();

  await page.goto(new URL("tests/dados/position-ui.html", origin).href);
  const form = page.locator(".position-evaluation details").first();
  const summary = form.locator("summary");
  const field = form.locator("input").first();
  await expect(field).toBeHidden();
  await summary.press("Enter");
  await field.fill("17");
  await summary.press("Space");
  await expect(field).toBeHidden();
  await resize(768);
  await form.getByRole("heading").click();
  await expect(summary).toBeHidden();
  await expect(field).toBeVisible();
  await expect(field).toHaveValue("17");
  await resize(767);
  await expect(field).toBeHidden();
  await summary.press("Enter");
  await expect(field).toHaveValue("17");
  await resize(1366);
  await expect(summary).toBeHidden();
  await resize(390);
  await expect(summary).toBeVisible();
  await expect(field).toBeVisible();
  await fitsViewport();
  console.log("OK: cards, tabela e formulário em 390, 767, 768 e 1366 px.");
} finally {
  await browser?.close();
  await server.close();
}
