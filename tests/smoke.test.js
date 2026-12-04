const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { after, before, test } = require("node:test");
const { chromium } = require("playwright");

const GAME_URL = pathToFileURL(path.join(__dirname, "..", "index.html")).href;
let browser;

before(async () => {
  browser = await chromium.launch({
    headless: true,
    channel: process.env.CI ? "chrome" : undefined,
  });
});

after(async () => browser?.close());

test("loads the Dragon Punch scaffold without browser errors", async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto(GAME_URL);
  assert.equal(await page.title(), "Dragon Punch");
  assert.equal(await page.getByRole("heading", { name: "Dragon Punch" }).count(), 1);
  assert.equal(await page.locator("#game-canvas").count(), 1);
  assert.match(await page.getByRole("status").textContent(), /Gameplay has not been implemented/);
  assert.deepEqual(errors, []);
  await page.close();
});

test("canvas fits a narrow viewport", async () => {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
  await page.goto(GAME_URL);
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    canvas: document.querySelector("#game-canvas").getBoundingClientRect().width,
  }));

  assert.ok(dimensions.document <= dimensions.viewport, "page must not scroll horizontally");
  assert.ok(dimensions.canvas <= dimensions.viewport, "canvas must fit viewport");
  await page.close();
});
