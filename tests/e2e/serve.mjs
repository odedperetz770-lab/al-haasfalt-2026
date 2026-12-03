// Local server for the e2e journeys: `wrangler dev` (local, no secrets/AI/Browser/cron) behind a tiny buffer.
// Why the buffer: wrangler's dev proxy exits with "Network connection lost" when a browser closes
// mid-request. This front always reads the Worker's whole answer, so wrangler never sees the abort.
import { spawn } from "node:child_process";
import http from "node:http";

const PORT = 8798; // playwright.config.ts
const WORKER_PORT = 8799;

const wrangler = spawn(
  `npx wrangler dev --local --config tests/e2e/wrangler.e2e.jsonc --port ${WORKER_PORT} --persist-to .wrangler/e2e-state`,
  { shell: true, stdio: "inherit" },
);
wrangler.on("exit", (code) => process.exit(code ?? 1));

http
  .createServer((req, res) => {
    const fail = () => res.headersSent || res.writeHead(502).end();
    const upstream = http.request(
      { host: "127.0.0.1", port: WORKER_PORT, method: req.method, path: req.url, headers: req.headers, agent: false },
      (answer) => {
        const chunks = [];
        answer.on("data", (c) => chunks.push(c));
        answer.on("error", fail);
        answer.on("end", () => {
          if (res.destroyed) return;
          res.writeHead(answer.statusCode, answer.headers);
          res.end(Buffer.concat(chunks));
        });
      },
    );
    upstream.on("error", fail);
    req.pipe(upstream);
  })
  .listen(PORT, "127.0.0.1");
