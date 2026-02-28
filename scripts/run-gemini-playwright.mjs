#!/usr/bin/env node
import os from "node:os";
import path from "node:path";

function fail(message) {
  process.stdout.write(JSON.stringify({ error: message }));
  process.exit(1);
}

const rawPayload = process.argv[2];
if (!rawPayload) {
  fail("Missing payload argument for Gemini Playwright script");
}

let payload;
try {
  payload = JSON.parse(rawPayload);
} catch (error) {
  fail(`Invalid payload JSON: ${error instanceof Error ? error.message : String(error)}`);
}

const geminiUrl = payload.geminiUrl || "https://gemini.google.com/app";
const timeoutMs = Number(payload.timeoutMs || 120000);
const prompt = String(payload.prompt || "").trim();
const profileDir =
  payload.profileDir || path.join(os.homedir(), ".liuclaw", "chrome-playwright-profile");

if (!prompt) {
  fail("Prompt is required for Gemini automation");
}

let playwright;
try {
  playwright = await import("playwright");
} catch {
  fail(
    "Missing playwright dependency. Install with: pnpm add -D playwright"
  );
}

const { chromium } = playwright;
const context = await chromium.launchPersistentContext(profileDir, {
  channel: "chrome",
  headless: false
});

try {
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto(geminiUrl, { waitUntil: "domcontentloaded", timeout: timeoutMs });

  const selectors = [
    'textarea[aria-label*="Enter a prompt"]',
    'textarea[placeholder*="prompt"]',
    'div[contenteditable="true"]'
  ];

  let found = false;
  for (const selector of selectors) {
    const locator = page.locator(selector).first();
    if ((await locator.count()) === 0) {
      continue;
    }

    await locator.click({ timeout: 10000 });
    try {
      await locator.fill(prompt, { timeout: 10000 });
    } catch {
      await page.keyboard.insertText(prompt);
    }

    found = true;
    break;
  }

  if (!found) {
    fail("Could not find Gemini prompt input. Verify login/session in Chrome profile.");
  }

  await page.keyboard.press("Enter");

  const initialLength = await page.evaluate(() => document.body.innerText.length);
  await page.waitForFunction(
    (len) => document.body.innerText.length > len + 100,
    initialLength,
    { timeout: Math.min(timeoutMs, 90000) }
  );

  const answer = await page.evaluate(() => {
    const body = document.body.innerText || "";
    return body.slice(-5000).trim();
  });

  process.stdout.write(
    JSON.stringify({
      answer,
      modelLabel: "gemini-web-playwright"
    })
  );
} finally {
  await context.close();
}
