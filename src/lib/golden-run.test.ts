import { test } from "node:test";
import assert from "node:assert/strict";
import { goldenAuthorized, handleGoldenRun } from "./golden-run.ts";

const TOKEN = "t".repeat(40);
const req = (h?: string) => new Request("https://al-haasfalt.com/api/qa/golden-run", { method: "POST", headers: h ? { "x-golden-token": h } : {}, body: "{}" });

test("golden runner is closed unless the secret is set and sent", async () => {
  assert.equal(goldenAuthorized(req(TOKEN), {}), false);
  assert.equal(goldenAuthorized(req(TOKEN), { GOLDEN_RUN_TOKEN: "short" }), false);
  assert.equal(goldenAuthorized(req(), { GOLDEN_RUN_TOKEN: TOKEN }), false);
  assert.equal(goldenAuthorized(req("wrong" + TOKEN), { GOLDEN_RUN_TOKEN: TOKEN }), false);
  assert.equal(goldenAuthorized(req(TOKEN), { GOLDEN_RUN_TOKEN: TOKEN }), true);
  assert.equal((await handleGoldenRun(req(), { GOLDEN_RUN_TOKEN: TOKEN })).status, 404);
});

test("no deployed config carries the golden token", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  for (const f of readdirSync(".").filter((n) => /^wrangler.*\.(jsonc?|toml)$/.test(n))) assert.ok(!readFileSync(f, "utf8").includes("GOLDEN_RUN_TOKEN"), f);
});
