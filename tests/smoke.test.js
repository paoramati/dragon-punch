const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { after, before, test } = require("node:test");
const { chromium } = require("playwright");

const GAME_URL = pathToFileURL(path.join(__dirname, "..", "index.html")).href;
let browser;

before(async () => {
  browser = await chromium.launch({ headless: true, channel: process.env.CI ? "chrome" : undefined });
});
after(async () => browser?.close());

test("loads the playable Dragon Punch arcade game without browser errors", async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto(GAME_URL);
  assert.match(await page.title(), /Dragon Punch/);
  assert.equal(await page.getByRole("heading", { name: "Dragon Punch" }).count(), 1);
  assert.equal(await page.locator("#game-canvas").count(), 1);
  assert.match(await page.getByRole("status").textContent(), /Press Enter to start/);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  assert.match(await page.getByRole("status").textContent(), /Fight through the docks/);
  assert.deepEqual(errors, []);
  await page.close();
});

test("supports keyboard combat and fits a narrow viewport", async () => {
  const page = await browser.newPage({ viewport: { width: 320, height: 700 } });
  await page.goto(GAME_URL);
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    canvas: document.querySelector("#game-canvas").getBoundingClientRect().width
  }));
  assert.ok(dimensions.document <= dimensions.viewport, "page must not scroll horizontally");
  assert.ok(dimensions.canvas <= dimensions.viewport, "canvas must fit viewport");
  await page.keyboard.press("Enter");
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(120);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.press("j");
  await page.keyboard.press("k");
  await page.keyboard.press("l");
  await page.waitForTimeout(100);
  assert.deepEqual(await page.locator("[data-action]").count(), 7);
  await page.close();
});
