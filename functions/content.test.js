const test = require("node:test");
const assert = require("node:assert/strict");
const content = require("./content");
const {logLimit, resetRates} = require("./limits");
const {cachedDocs, clearCache} = require("./exam/cache");

const snapOf = (id, data) => ({id, exists: !!data, data: () => data, get: (k) => data && data[k]});
function fakeDb(store) {
  const writes = [];
  const reads = [];
  const collection = (name) => {
    const q = {
      orderBy: () => q, select: () => q,
      get: async () => ({docs: Object.entries(store[name] || {}).map(([id, d]) => snapOf(id, d))}),
      doc: (id) => ({
        id,
        get: async () => snapOf(id, (store[name] || {})[id]),
        read: () => {
          reads.push(id);
          return snapOf(id, (store[name] || {})[id]);
        },
        set: async (d) => writes.push([name + "/" + id, d]),
      }),
    };
    return q;
  };
  return {writes, reads, collection, getAll: async (...refs) => refs.map((r) => r.read())};
}
const store = () => ({
  notes: {
    free: {title: "Free", subject: "Physics", content: "FREE TEXT", fileURL: "https://drive.google.com/x"},
    paid: {title: "Paid", subject: "Physics", content: "PAID TEXT", access: "premium", batches: ["net-2027"]},
  },
  pastPapers: {p: {title: "P", category: "NET", fileURL: "https://drive.google.com/y", online: {sections: [{id: "a", ids: ["q1"]}]}}},
  users: {
    student: {}, payer: {isPremium: true}, member: {batches: ["net-2027"]}, other: {batches: ["mdcat-2027"]}, boss: {isAdmin: true},
    busy: {activity: {"2026-12-25": {opens: content.NOTES_PER_DAY}}},
  },
});
const NOW = Date.UTC(2026, 11, 25, 8);

test("lists never carry note text, file links or question ids", async () => {
  const db = fakeDb(store());
  const text = JSON.stringify([await content.notesList(db), await content.papersList(db)]);
  for (const secret of ["TEXT", "drive.google", "fileURL", "q1", "sections"]) assert.ok(!text.includes(secret), secret);
  assert.deepEqual((await content.notesList(db)).notes.map((n) => n.premium), [false, true]);
});

test("premium notes open only for premium, batch and admin accounts", async () => {
  const db = fakeDb(store());
  const open = (uid, id) => content.noteOpen(db, uid, {id}, NOW);
  assert.equal((await open("student", "free")).note.content, "FREE TEXT");
  assert.ok(!("fileURL" in (await open("student", "free")).note));
  for (const uid of ["payer", "member", "boss"]) assert.equal((await open(uid, "paid")).note.content, "PAID TEXT", uid);
  for (const uid of ["student", "other", "nobody"]) await assert.rejects(open(uid, "paid"), {code: "permission-denied"}, uid);
  await assert.rejects(open("student", "missing"), {code: "not-found"});
  await assert.rejects(open("student", "../users/boss"), {code: "invalid-argument"});
});

test("the daily limit on notes is enforced", async () => {
  await assert.rejects(content.noteOpen(fakeDb(store()), "busy", {id: "free"}, NOW), {code: "resource-exhausted"});
});

test("a stopped burst is logged for the admins once in ten minutes", async () => {
  resetRates();
  const db = fakeDb({});
  for (let i = 0; i < 3; i++) await logLimit(db, "noteOpen", "u", NOW + i);
  assert.equal(db.writes.length, 1);
  await logLimit(db, "noteOpen", "u", NOW + 11 * 60000);
  assert.equal(db.writes.length, 2);
  await logLimit({}, "noteOpen", "other", NOW); // a broken database is not an error here
});

test("documents are read once while they are fresh, and keep their order", async () => {
  process.env.FWF_CACHE_SECONDS = "60";
  clearCache();
  const db = fakeDb({q: {a: {n: 1}, b: {n: 2}, c: {n: 3}}});
  await cachedDocs(db, "q", ["a", "b"], NOW);
  const got = await cachedDocs(db, "q", ["c", "b", "a", "gone"], NOW);
  assert.deepEqual(got.map((s) => s.exists && s.data().n), [3, 2, 1, false]);
  assert.deepEqual(db.reads, ["a", "b", "c", "gone"]);
  await cachedDocs(db, "q", ["a"], NOW + 61000);
  assert.equal(db.reads.length, 5);
  delete process.env.FWF_CACHE_SECONDS;
  clearCache();
});
