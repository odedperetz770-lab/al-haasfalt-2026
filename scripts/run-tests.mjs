#!/usr/bin/env node
// Runs every src/**/*.test.ts in its own Node process; exits non-zero if any fail.
import { readdirSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const hook = pathToFileURL(join(root, "scripts/test-resolve-hook.mjs")).href;
const register = `data:text/javascript,import{register}from"node:module";register(${JSON.stringify(hook)});`;

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (name.endsWith(".test.ts")) acc.push(p);
  }
  return acc;
}

// node:sqlite (used by the D1 fakes in some tests) needs a flag on Node 22.12, the CI version.
const sqliteFlag = process.allowedNodeEnvironmentFlags.has("--experimental-sqlite") ? ["--experimental-sqlite"] : [];

const failed = [];
for (const file of walk(join(root, "src")).sort()) {
  const res = spawnSync(process.execPath, ["--experimental-strip-types", ...sqliteFlag, "--no-warnings", "--import", register, file], {
    cwd: root,
    encoding: "utf8",
  });
  const name = relative(root, file);
  if (res.status === 0) {
    console.log(`ok   ${name}`);
  } else {
    failed.push(name);
    console.log(`FAIL ${name}\n${(res.stderr || res.stdout).split("\n").filter((l) => !/^\s+at /.test(l)).slice(0, 8).join("\n")}`);
  }
}
if (failed.length) {
  console.error(`\n${failed.length} test file(s) failed`);
  process.exit(1);
}
console.log("\nall tests passed");
