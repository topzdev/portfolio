// Checks the Ko-fi webhook with a fake token, against an in-memory stand-in for Netlify Blobs
// (the package's own local server does not work on Windows). Run after `next build`: node scripts/test-kofi.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { text } from "node:stream/consumers";

const PORT = 3117;
const site = `http://localhost:${PORT}`;
const stored = new Map(); // what Blobs would keep
let failures = 0; // how many requests the store answers with an error first
const blobs = createServer(async (request, response) => {
  if (failures > 0 && failures--) return response.writeHead(503).end("busy");
  if (request.method === "PUT") stored.set(request.url, await text(request));
  else if (!stored.has(request.url)) response.statusCode = 404;
  response.end(request.method === "GET" ? stored.get(request.url) : undefined);
});
await new Promise((done) => blobs.listen(0, done));
const { port } = blobs.address();
const context = { siteID: "local", token: "local", edgeURL: `http://localhost:${port}`, uncachedEdgeURL: `http://localhost:${port}` };
const blobsContext = Buffer.from(JSON.stringify(context)).toString("base64");

async function serve(token) {
  const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    env: { ...process.env, NETLIFY_BLOBS_CONTEXT: blobsContext, KOFI_VERIFICATION_TOKEN: token }, stdio: "ignore",
  });
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${site}/api/kofi`).then((r) => r.ok, () => false)) return next;
    await new Promise((done) => setTimeout(done, 200));
  }
  next.kill();
  throw new Error("the site did not start");
}
const stopped = (next) => new Promise((done) => { next.on("exit", done); next.kill(); });

const payload = (extra) => new URLSearchParams({ data: JSON.stringify({ type: "Donation", amount: "3.00", currency: "USD", from_name: "Fake Donor", email: "fake@example.com", message: "hi", ...extra }) });
const post = (body) => fetch(`${site}/api/kofi`, { method: "POST", body }).then((r) => r.status);
const last = () => fetch(`${site}/api/kofi`).then((r) => r.json()).then((r) => r.last);

let server;
try {
  server = await serve("right");
  const before = await last();
  assert.equal(await post(payload({ verification_token: "wrong" })), 401, "wrong token");
  assert.equal(await post(payload({})), 401, "no token");
  assert.equal(await post(new URLSearchParams({ data: "not json" })), 400, "bad JSON");
  assert.equal(await post(payload({ verification_token: "right", type: "Shop Order" })), 200, "shop order");
  assert.equal(await post(payload({ verification_token: "right", type: "Subscription", is_first_subscription_payment: false })), 200, "renewal");
  assert.equal(await last(), before, "none of those count");

  assert.equal(await post(payload({ verification_token: "right" })), 200, "donation");
  const first = await last();
  assert.notEqual(first, before, "a donation counts");
  assert.equal(await post(payload({ verification_token: "right", type: "Subscription", is_first_subscription_payment: true })), 200);
  assert.notEqual(await last(), first, "a new supporter counts");

  assert.deepEqual([...stored.keys()], ["/local/site:kofi/last"]);
  assert.match(stored.get("/local/site:kofi/last"), /^[0-9a-f-]{36}$/, "nothing about the donor is kept");

  failures = 1;
  assert.ok(await last(), "a store error is retried, not left hanging");

  await stopped(server);
  server = await serve("");
  const kept = await last();
  assert.equal(await post(payload({ verification_token: "" })), 503, "no token set up");
  assert.equal(await last(), kept);
  console.log("Ko-fi webhook: all checks passed");
} finally {
  server?.kill();
  blobs.closeAllConnections();
  blobs.close();
}
