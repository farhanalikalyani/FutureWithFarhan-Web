// Ready-made lists (functions/lists.js): how many database reads they cost, and
// that students still see every admin change. Needs the emulators:
//   node scripts/lists-emulator-test.mjs
import { createRequire } from "node:module";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FWF_CACHE_SECONDS = "300";
const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue, Query } = require("firebase-admin/firestore");
const { clearCache } = require("./exam/cache");
const { notesList, papersList } = require("./content");
const { practiceList } = require("./exam/practice");
const { run } = require("./api");
const { MAX_AGE } = require("./lists");
import { initializeApp as clientApp } from "firebase/app";
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } from "firebase/auth";
import { getFirestore as clientDb, connectFirestoreEmulator, doc, getDoc, setDoc, writeBatch, serverTimestamp } from "firebase/firestore";

initializeApp({ projectId: "demo-fwf" });
const db = getFirestore();
// Counts what Firestore would bill: each document returned, at least one per query.
let reads = 0;
const get = Query.prototype.get;
Query.prototype.get = async function(...a) { const s = await get.apply(this, a); reads += Math.max(1, s.size); return s; };
const getAll = db.getAll.bind(db);
db.getAll = async (...refs) => { reads += refs.length; return getAll(...refs); };
const cost = async (fn) => { reads = 0; const value = await fn(); return { value, reads }; };

let passed = 0, failed = 0;
async function check(name, fn) {
  try { const note = await fn(); passed += 1; console.log("  ✔ " + name + (note ? "  (" + note + ")" : "")); }
  catch (e) { failed += 1; console.log("  ✖ " + name + "  →  " + (e?.message || e)); }
}
const denied = (name, fn) => check(name, async () => {
  try { await fn(); } catch (e) { if (/permission/i.test(e.code + e.message)) return; throw e; }
  throw new Error("it was allowed");
});
const assert = (c, m) => { if (!c) throw new Error(m); };
const restart = clearCache; // a server that starts again has an empty memory
const mark = (g) => db.doc("listChanges/" + g).set({ at: FieldValue.serverTimestamp() });

const id = Date.now().toString(36);
const batch = db.batch();
for (let i = 0; i < 440; i++) batch.set(db.doc(`pastPapers/L${id}-${i}`), { title: "Paper " + i, category: "NET", year: "2020", online: { q: ["x"] }, fileURL: "https://secret.example/file", createdAt: FieldValue.serverTimestamp() });
for (let i = 0; i < 40; i++) batch.set(db.doc(`notes/L${id}-${i}`), { title: "Note " + i, subject: "Physics", content: "SECRET-TEXT", createdAt: FieldValue.serverTimestamp() });
await batch.commit();
const subject = "biology";
const qs = db.batch();
for (let i = 0; i < 300; i++) qs.set(db.doc(`examQuestions/L${id}-${i}`), { status: "published", usage: i % 10 ? "both" : "exam", statement: (i % 10 ? "Question " : "EXAM-ONLY ") + i, options: [{ id: "A", text: "1" }, { id: "B", text: "2" }], subject, topic: "Cells", exams: ["NET"], createdAt: FieldValue.serverTimestamp() });
await qs.commit();
await Promise.all(["notes", "papers", "questions"].map(mark));

console.log("\nCost");
let papers;
for (const [name, fn, key] of [["past papers", () => papersList(db), "papers"], ["notes", () => notesList(db), "notes"], ["practice questions", () => practiceList(db, "u", { tag: "NET", subject }), "questions"]]) {
  await check(name + ": built once, then 2 reads after every server restart", async () => {
    restart(); const first = await cost(fn);
    restart(); const again = await cost(fn);
    const warm = await cost(fn);
    if (key === "papers") papers = again.value.papers;
    assert(JSON.stringify(first.value) === JSON.stringify(again.value), "the stored list is different");
    assert(again.reads === 2 && warm.reads === 0, `after a restart ${again.reads}, warm ${warm.reads}`);
    return `first ${first.reads} reads, then ${again.reads}`;
  });
}
await check("students who arrive together share one load", async () => {
  await mark("papers"); restart();
  const n = papers.length;
  const r = await cost(() => Promise.all(Array.from({ length: 20 }, () => papersList(db))));
  assert(r.reads <= n + 2, r.reads + " reads for 20 students");
  return `${r.reads} reads for 20 students`;
});

console.log("\nChanges");
await check("an edited, added and deleted paper shows after the marker moves", async () => {
  await papersList(db);
  const b = db.batch();
  b.update(db.doc(`pastPapers/L${id}-0`), { title: "RENAMED" });
  b.delete(db.doc(`pastPapers/L${id}-1`));
  b.set(db.doc(`pastPapers/L${id}-new`), { title: "NEW", createdAt: FieldValue.serverTimestamp() });
  b.set(db.doc("listChanges/papers"), { at: FieldValue.serverTimestamp() });
  await b.commit(); restart();
  const t = (await papersList(db)).papers;
  assert(t.some((p) => p.title === "RENAMED") && t.some((p) => p.title === "NEW") && !t.some((p) => p.id === `L${id}-1`), "old list");
});
await check("a change made while the list is being built is not lost", async () => {
  await mark("papers"); restart();
  const once = Query.prototype.get; let moved = false;
  Query.prototype.get = async function(...a) {
    const s = await once.apply(this, a);
    if (!moved) { moved = true; await db.doc(`pastPapers/L${id}-2`).update({ title: "MID-BUILD" }); await mark("papers"); }
    return s;
  };
  await papersList(db); Query.prototype.get = once; restart();
  assert((await papersList(db)).papers.some((p) => p.title === "MID-BUILD"), "the change was lost");
});
await check("an unpublished question leaves practice after the marker moves", async () => {
  await practiceList(db, "u", { tag: "NET", subject });
  await db.doc(`examQuestions/L${id}-1`).update({ status: "draft" }); await mark("questions"); restart();
  const r = await practiceList(db, "u", { tag: "NET", subject, search: "question 1" });
  assert(!r.questions.some((q) => q.id === `L${id}-1`), "still there");
});
await check("a forgotten marker is healed after a day", async () => {
  await db.doc(`pastPapers/L${id}-3`).update({ title: "NO-MARKER" }); restart();
  const ref = db.doc("serverLists/papers");
  await ref.update({ builtAt: Date.now() - MAX_AGE.papers - 1000 });
  assert((await papersList(db)).papers.some((p) => p.title === "NO-MARKER"), "still old");
});
await check("made-up filters store nothing", async () => {
  restart(); const n = (await db.collection("serverLists").get()).size;
  await practiceList(db, "u", { tag: "NET", subject: "nothing-here" });
  assert((await db.collection("serverLists").get()).size === n, "a list was stored");
});
await check("no links, note text or exam-only questions in stored lists", async () => {
  const { gunzipSync } = await import("node:zlib");
  const all = (await db.collection("serverLists").get()).docs.map((d) => gunzipSync(d.get("zip")).toString()).join();
  assert(!/secret\.example|SECRET-TEXT|EXAM-ONLY/.test(all), "private content is stored");
});

console.log("\nWhen the daily limit is used up");
await check("the student gets a clear message", async () => {
  const full = { collection: () => { throw Object.assign(new Error("8 RESOURCE_EXHAUSTED"), { code: 8 }); }, getAll: async () => { throw Object.assign(new Error("8 RESOURCE_EXHAUSTED"), { code: 8 }); }, doc: () => ({}) };
  restart();
  await run(full, "papersList", "u" + id, {}).then(() => { throw new Error("no error"); }, (e) => assert(e.code === "resource-exhausted" && /busy/.test(e.message), e.code + " " + e.message));
});

console.log("\nWho may touch the lists");
const client = async (name) => {
  const app = clientApp({ apiKey: "demo", projectId: "demo-fwf", appId: "demo" }, name + id);
  const auth = getAuth(app); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const c = clientDb(app); connectFirestoreEmulator(c, "127.0.0.1", 8080);
  const { user } = await createUserWithEmailAndPassword(auth, `${name}-${id}@fwf.test`, "pw-" + Math.random().toString(36).slice(2));
  return { c, uid: user.uid, auth };
};
const student = await client("lstudent"), admin = await client("ladmin");
await require("firebase-admin/auth").getAuth().updateUser(admin.uid, { emailVerified: true });
await admin.auth.currentUser.reload(); await admin.auth.currentUser.getIdToken(true);
await db.doc("users/" + admin.uid).set({ isAdmin: true });
await db.doc("users/" + student.uid).set({ isAdmin: false });
await denied("a student cannot read a stored list", () => getDoc(doc(student.c, "serverLists", "papers")));
await denied("a student cannot change a stored list", () => setDoc(doc(student.c, "serverLists", "papers"), { zip: "x" }));
await denied("an admin account cannot change a stored list either", () => setDoc(doc(admin.c, "serverLists", "papers"), { zip: "x" }));
await denied("a student cannot move a marker", () => setDoc(doc(student.c, "listChanges", "papers"), { at: serverTimestamp() }));
await denied("a marker holds nothing else", () => setDoc(doc(admin.c, "listChanges", "papers"), { at: serverTimestamp(), x: 1 }));
await check("an admin's change and its marker are saved together", async () => {
  const b = writeBatch(admin.c);
  b.set(doc(admin.c, "pastPapers", `L${id}-admin`), { title: "FROM ADMIN", createdAt: serverTimestamp() });
  b.set(doc(admin.c, "listChanges", "papers"), { at: serverTimestamp() });
  await b.commit(); restart();
  assert((await papersList(db)).papers.some((p) => p.title === "FROM ADMIN"), "not in the list");
});

// Leaves the emulator as it was.
for (const col of ["pastPapers", "notes", "examQuestions"]) {
  const d = (await get.call(db.collection(col).select())).docs.filter((x) => x.id.startsWith("L" + id));
  for (let i = 0; i < d.length; i += 400) { const b = db.batch(); d.slice(i, i + 400).forEach((x) => b.delete(x.ref)); await b.commit(); }
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
