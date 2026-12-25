const test = require("node:test");
const assert = require("node:assert");
const {handle} = require("./http");
const {cached, clearCache} = require("./exam/cache");

const SITE = "https://farhanalikalyani.github.io";
const auth = {verifyIdToken: async (t) => {
  if (t !== "good") throw new Error("bad token");
  return {uid: "u1"};
}};
// Every read fails: no call below may get anything from the database.
const down = async () => {
  throw new Error("collection was reached");
};
const chain = {where: () => chain, limit: () => chain, doc: () => chain, get: down};
const db = {collection: () => chain, getAll: down};
const send = (over = {}) => handle({db, auth}, {
  method: "POST", name: "examStart", origin: SITE, authorization: "Bearer good", body: "{\"data\":{}}", ...over,
});
const status = (r) => JSON.parse(r.body).error.status;

test("the website may call the server, other sites may not", async () => {
  const ok = await send({method: "OPTIONS"});
  assert.strictEqual(ok.status, 204);
  assert.strictEqual(ok.headers["Access-Control-Allow-Origin"], SITE);
  const other = await send({method: "OPTIONS", origin: "https://evil.example"});
  assert.ok(!("Access-Control-Allow-Origin" in other.headers));
});

test("a missing or false sign-in is refused", async () => {
  assert.strictEqual(status(await send({authorization: null})), "UNAUTHENTICATED");
  const bad = await send({authorization: "Bearer forged"});
  assert.strictEqual(bad.status, 401);
  assert.strictEqual(status(bad), "UNAUTHENTICATED");
});

test("unknown calls and bad requests are refused", async () => {
  assert.strictEqual(status(await send({name: "deleteEverything"})), "NOT_FOUND");
  assert.strictEqual(status(await send({name: "constructor"})), "NOT_FOUND");
  assert.strictEqual((await send({method: "GET"})).status, 400);
  for (const body of ["", "null", "not json", "{\"data\":\"text\"}", "{\"data\":[1]}", "x".repeat(300 * 1024)]) {
    assert.strictEqual(status(await send({body})), "INVALID_ARGUMENT", body.slice(0, 20));
  }
});

test("no reply uses 403 or 404, which Netlify may replace", () => {
  assert.ok(!Object.values(require("./api").HTTP_STATUS).some((c) => c === 403 || c === 404));
});

test("a handler's own message reaches the student, an unexpected error does not", async () => {
  assert.strictEqual(status(await send()), "INVALID_ARGUMENT"); // examStart without an exam
  const log = console.error;
  console.error = () => {};
  const r = await send({body: "{\"data\":{\"profileId\":\"a\",\"variantId\":\"b\"}}"}); // every read fails
  console.error = log;
  assert.strictEqual(status(r), "INTERNAL");
  assert.ok(!/collection/.test(r.body), "internal detail leaked");
});

test("question lists are remembered only when a time is set, and never when empty", async () => {
  let loads = 0;
  const load = async () => [++loads];
  delete process.env.FWF_CACHE_SECONDS;
  await cached("k", load, 0);
  await cached("k", load, 0);
  assert.strictEqual(loads, 2);
  process.env.FWF_CACHE_SECONDS = "300";
  await cached("k", load, 0);
  await cached("k", load, 299000);
  assert.strictEqual(loads, 3);
  await cached("k", load, 301000);
  assert.strictEqual(loads, 4);
  let empty = 0;
  const none = async () => (empty++, []);
  await cached("e", none, 0);
  await cached("e", none, 1);
  assert.strictEqual(empty, 2);
  clearCache();
  delete process.env.FWF_CACHE_SECONDS;
});
