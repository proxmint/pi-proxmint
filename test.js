import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import proxmint from "./index.js";

const tools = {};
proxmint({ registerTool: (t) => (tools[t.name] = t) });
let calls;
const answer = (status, data, isError = false) => {
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init, params: JSON.parse(init.body).params });
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: { content: [{ type: "text", text: JSON.stringify(data) }], isError } }), { status });
  };
};
const run = (name, args = {}, signal) => tools[name].execute("id", args, signal);
beforeEach(() => {
  calls = [];
  process.env.PROXMINT_API_KEY = "pmk_test";
});

test("proxmint_fetch asks the hosted server, with residential text as the default", async () => {
  answer(200, { ok: true, status: 200, url: "https://example.com/", title: "Example Domain", truncated: false, content: "Hello" });
  const out = await run("proxmint_fetch", { url: "https://example.com", country: "de" });
  assert.equal(calls[0].url, "https://proxmint.com/api/mcp");
  assert.equal(calls[0].init.headers.authorization, "Bearer pmk_test");
  assert.deepEqual(calls[0].params, { name: "fetch_url", arguments: { url: "https://example.com", country: "de", product: "residential", format: "text" } });
  assert.match(out.content[0].text, /"title":"Example Domain".*\n\nHello$/s);
  assert.equal(out.details.content, undefined);
});

test("a long page is cut and says so; a file that is not text does not break it", async () => {
  answer(200, { ok: true, content: Array.from({ length: 5000 }, (_, i) => `line ${i}`).join("\n") });
  assert.match((await run("proxmint_fetch", { url: "https://a.test" })).content[0].text, /\[Cut: 2000 of 5000 lines shown\]$/);
  answer(200, { ok: true, content: null, note: "Not a text response, so the body was not read." });
  assert.match((await run("proxmint_fetch", { url: "https://a.test/x.png" })).content[0].text, /Not a text response/);
});

test("a failed fetch reaches the model with its reason; errors throw", async () => {
  answer(200, { ok: false, reason: "no_exits", advice: "Try without a country." });
  assert.match((await run("proxmint_fetch", { url: "https://a.test" })).content[0].text, /no_exits.*Try without a country/);
  answer(200, { error: "No mobile product on this account" }, true);
  await assert.rejects(run("proxmint_fetch", { url: "https://a.test", product: "mobile" }), /No mobile product/);
  answer(401, {});
  await assert.rejects(run("proxmint_account"), /refused the API key/);
});

test("no key, or a broken one: a clear message that never quotes it, and no request", async () => {
  delete process.env.PROXMINT_API_KEY;
  await assert.rejects(run("proxmint_account"), /Set PROXMINT_API_KEY/);
  process.env.PROXMINT_API_KEY = "pmk_a b";
  await assert.rejects(run("proxmint_account"), (e) => /space or line break/.test(e.message) && !e.message.includes("pmk_a"));
  assert.equal(calls.length, 0);
});

test("stopping the agent stops the request", async () => {
  globalThis.fetch = (_url, { signal }) => new Promise((_, no) => signal.addEventListener("abort", () => no(signal.reason)));
  const stop = new AbortController();
  const p = run("proxmint_account", {}, stop.signal);
  stop.abort(new Error("stopped"));
  await assert.rejects(p, /stopped/);
});
