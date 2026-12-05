// The `matcher` option (step 7, custom-slug-proxy.ts reuses RedirectMapCache with a single-segment matcher
// instead of the default renamed-slug lookup). Caching/staleness behaviour itself is covered by redirect-map.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { RedirectMapCache } from "../../src/features/factory/redirect-map.ts";

test("a custom matcher replaces the default renamed-slug lookup", async () => {
  const cache = new RedirectMapCache({
    load: async () => [["agrotradesupply", "/fabrik/agro-trade-supply"]],
    version: () => 0,
    matcher: (map, path) => {
      const segments = path.split("/").filter(Boolean);
      return segments.length === 1 ? (map.get(segments[0].toLowerCase()) ?? null) : null;
    },
  });
  assert.equal(await cache.lookup("/AgroTradeSupply"), "/fabrik/agro-trade-supply");
  assert.equal(await cache.lookup("/AgroTradeSupply/extra"), null);
});

test("without a matcher, the default renamed-slug (parent-path prefix) lookup still applies", async () => {
  const cache = new RedirectMapCache({
    load: async () => [["/fabrik/a", "/fabrik/b"]],
    version: () => 0,
  });
  assert.equal(await cache.lookup("/fabrik/a/media"), "/fabrik/b/media");
});
