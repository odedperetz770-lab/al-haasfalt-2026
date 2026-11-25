import { GoogleRestClient } from "./http.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// A stored access token expires after about an hour: a 401 refreshes once and retries.
let token = "old";
let refreshes = 0;
const seen: string[] = [];
const fetcher = (async (_url: string, init: RequestInit) => {
  const auth = (init.headers as Record<string, string>).authorization;
  seen.push(auth);
  return auth === "Bearer new"
    ? new Response(JSON.stringify({ labels: [] }), { status: 200 })
    : new Response(JSON.stringify({ error: { message: "Invalid Credentials" } }), { status: 401 });
}) as unknown as typeof fetch;
const client = new GoogleRestClient(fetcher, {
  async getAccessToken() { return { ok: true, value: token }; },
  async refresh() { refreshes++; token = "new"; return { ok: true, value: true }; },
});
const r = await client.request<{ labels: unknown[] }>("c1", "https://gmail.googleapis.com/gmail/v1/users/me/labels");
assert(r.ok, "request succeeds after a refresh");
assert(refreshes === 1, "refreshes exactly once");
assert(seen.join(",") === "Bearer old,Bearer new", "retries with the new token");

// Without refresh() a 401 is returned as-is (no retry loop).
let calls = 0;
const plain = new GoogleRestClient((async () => { calls++; return new Response("{}", { status: 401 }); }) as unknown as typeof fetch, {
  async getAccessToken() { return { ok: true, value: "x" }; },
});
const r2 = await plain.request("c1", "https://example.test");
assert(!r2.ok && calls === 1, "no refresh source: one call, error returned");

console.log("google http tests ok");
