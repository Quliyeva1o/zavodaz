import { test } from "node:test";
import assert from "node:assert/strict";
import { isBotUserAgent } from "../../src/lib/bot-detect.ts";

test("isBotUserAgent: no User-Agent at all counts as a bot", () => {
  assert.equal(isBotUserAgent(null), true);
  assert.equal(isBotUserAgent(""), true);
});

test("isBotUserAgent: known crawlers and tools are caught, case-insensitively", () => {
  for (const ua of [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "facebookexternalhit/1.1",
    "TelegramBot (like TwitterBot)",
    "curl/8.4.0",
    "python-requests/2.31.0",
    "HEADLESSCHROME/120.0",
  ]) {
    assert.equal(isBotUserAgent(ua), true, ua);
  }
});

test("isBotUserAgent: ordinary browsers are not flagged", () => {
  for (const ua of [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  ]) {
    assert.equal(isBotUserAgent(ua), false, ua);
  }
});
