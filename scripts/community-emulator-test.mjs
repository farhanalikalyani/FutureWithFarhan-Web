// Tests the Firestore rules for community posts and replies, against the Firebase
// Emulator Suite. Uses new accounts and posts each run.
//
//   1. Start emulators:  npx firebase-tools emulators:start --project demo-fwf --only auth,firestore
//   2. Run:              node scripts/community-emulator-test.mjs
//
// AUTH_PORT and FIRESTORE_PORT change the ports. It only ever connects to 127.0.0.1.
import { createRequire } from "node:module";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import {
  getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, addDoc, collection, increment, serverTimestamp,
  updateDoc, setDoc, deleteDoc, writeBatch,
} from "firebase/firestore";

const AUTH = process.env.AUTH_PORT || 9099;
const FIRESTORE = process.env.FIRESTORE_PORT || 8080;
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:" + FIRESTORE;
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:" + AUTH;
const require = createRequire(new URL("../functions/package.json", import.meta.url));
require("firebase-admin/app").initializeApp({ projectId: "demo-fwf" });
const root = require("firebase-admin/firestore").getFirestore();
const rootAuth = require("firebase-admin/auth").getAuth();

let passed = 0, failed = 0;
const ok = (n) => { passed += 1; console.log("  ok    " + n); };
const bad = (n, e) => { failed += 1; console.log("  FAIL  " + n + ": " + (e?.message || e)); };
async function check(n, fn) { try { await fn(); ok(n); } catch (e) { bad(n, e); } }
async function denied(n, fn) {
  try { await fn(); bad(n, "expected a refusal but it succeeded"); }
  catch (e) { if (/permission/i.test(e.code + e.message)) ok(n); else bad(n, e); }
}
const equal = (a, b) => { if (a !== b) throw new Error(`expected ${b}, got ${a}`); };

const run = Date.now().toString(36);
async function client(name, role) {
  const app = initializeApp({ apiKey: "demo", projectId: "demo-fwf", appId: "demo" }, name + run);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:" + AUTH, { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", Number(FIRESTORE));
  if (role === "none") return { db };
  const email = `${name}-${run}@fwf.test`, password = "pw-" + Math.random().toString(36).slice(2);
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  if (role === "admin") {
    await rootAuth.updateUser(user.uid, { emailVerified: true });
    await root.doc("users/" + user.uid).set({ name, email, isAdmin: true });
    await signInWithEmailAndPassword(auth, email, password);
    await auth.currentUser.getIdToken(true);
  }
  return { db, uid: user.uid };
}

const [ali, sara, admin, guest] = await Promise.all([client("ali"), client("sara"), client("admin", "admin"), client("guest", "none")]);
const post = { title: "How do I prepare?", content: "Three months left.", category: "General", authorName: "Ali", authorId: ali.uid, likes: 0, replies: 0 };
const newPost = async () => (await addDoc(collection(ali.db, "community"), { ...post, createdAt: serverTimestamp() })).id;
const pid = await newPost();
const body = (c, extra = {}) => ({ content: "Start with past papers.", authorName: "Sara", authorId: c.uid, createdAt: serverTimestamp(), ...extra });

// The same two batches the app sends (firebase/community.js), with room to cheat.
function add(c, { postId = pid, data = body(c), count = { replies: increment(1) }, id, named } = {}) {
  const ref = id ? doc(c.db, "community", postId, "replies", id) : doc(collection(c.db, "community", postId, "replies"));
  const b = writeBatch(c.db);
  b.set(ref, data);
  b.update(doc(c.db, "community", postId), { ...count, lastReplyId: named ?? ref.id });
  return b.commit().then(() => ref.id);
}
function remove(c, id, { postId = pid, by = -1, named = "-" + id } = {}) {
  const b = writeBatch(c.db);
  b.delete(doc(c.db, "community", postId, "replies", id));
  b.update(doc(c.db, "community", postId), { replies: increment(by), lastReplyId: named });
  return b.commit();
}
const stored = async (id = pid) => (await root.doc("community/" + id).get()).data();
const reply = (c, id) => doc(c.db, "community", pid, "replies", id);
let r1, r2;

console.log("Adding");
await check("a student replies and the count goes up", async () => { r1 = await add(sara); equal((await stored()).replies, 1); });
await check("the post's author replies too", async () => { r2 = await add(ali); equal((await stored()).replies, 2); });
await check("another student reads the replies", async () => equal((await getDocs(collection(ali.db, "community", pid, "replies"))).size, 2));
await denied("a guest cannot read replies", () => getDocs(collection(guest.db, "community", pid, "replies")));
await denied("a guest cannot reply", () => add(guest, { data: body({ uid: "nobody" }) }));
await denied("a reply in someone else's name", () => add(sara, { data: body(ali) }));
await denied("an empty reply", () => add(sara, { data: body(sara, { content: "" }) }));
await denied("a reply over 2,000 letters", () => add(sara, { data: body(sara, { content: "x".repeat(2001) }) }));
await denied("a reply with extra fields", () => add(sara, { data: body(sara, { verified: true }) }));
await denied("a reply with a made-up date", () => add(sara, { data: body(sara, { createdAt: new Date(2020, 0, 1) }) }));
await denied("a reply without counting it", () => setDoc(doc(collection(sara.db, "community", pid, "replies")), body(sara)));
await denied("a reply to a post that does not exist", () => add(sara, { postId: "missingpost123456" }));

console.log("Count");
await denied("raising the count without a reply", () => updateDoc(doc(sara.db, "community", pid), { replies: increment(1), lastReplyId: "aaaaaaaaaaaaaaaaaaaa" }));
await denied("raising the count with an old reply", () => updateDoc(doc(sara.db, "community", pid), { replies: increment(1), lastReplyId: r1 }));
await denied("lowering the count without a delete", () => updateDoc(doc(sara.db, "community", pid), { replies: increment(-1), lastReplyId: "-" + r1 }));
await denied("adding 50 for one reply", () => add(sara, { count: { replies: increment(50) } }));
await denied("a reply and a changed post text together", () => add(sara, { count: { replies: increment(1), content: "spam" } }));
await denied("a new post that starts with a count", () => addDoc(collection(sara.db, "community"), { ...post, authorId: sara.uid, replies: 5, createdAt: serverTimestamp() }));
await denied("a new post that names a reply", () => addDoc(collection(sara.db, "community"), { ...post, authorId: sara.uid, lastReplyId: "x", createdAt: serverTimestamp() }));
await denied("the author changing lastReplyId alone", () => updateDoc(doc(ali.db, "community", pid), { lastReplyId: "aaaaaaaaaaaaaaaaaaaa" }));
await denied("a like that adds ten", () => updateDoc(doc(sara.db, "community", pid), { likes: increment(10) }));
await denied("a like together with a reply count", () => updateDoc(doc(sara.db, "community", pid), { likes: increment(1), replies: increment(1) }));
await denied("another student editing the post", () => updateDoc(doc(sara.db, "community", pid), { content: "spam" }));
await denied("another student deleting the post", () => deleteDoc(doc(sara.db, "community", pid)));
await denied("the author handing the post to someone else", () => updateDoc(doc(ali.db, "community", pid), { authorId: sara.uid }));
await denied("the author raising the reply count", () => updateDoc(doc(ali.db, "community", pid), { replies: 99 }));
await check("likes still work on a post with replies", () => updateDoc(doc(sara.db, "community", pid), { likes: increment(1) }));
await check("the author still edits a post with replies", () => updateDoc(doc(ali.db, "community", pid), { content: "Two months left." }));

console.log("Deleting");
await denied("editing a reply", () => updateDoc(reply(sara, r1), { content: "changed" }));
await denied("deleting someone else's reply", () => remove(ali, r1));
await denied("deleting your reply without counting it", () => deleteDoc(reply(ali, r2)));
await denied("deleting your reply but raising the count", () => remove(ali, r2, { by: 1 }));
await check("a student deletes their own reply", async () => { await remove(sara, r1); equal((await stored()).replies, 1); });
await check("an admin deletes any reply", async () => { await remove(admin, r2); equal((await stored()).replies, 0); });
await check("two students reply at the same moment", async () => { await Promise.all([add(sara), add(ali)]); equal((await stored()).replies, 2); });
await check("an admin deletes a post and its 60 replies", async () => {
  const id = await newPost();
  const b = root.batch();
  for (let i = 0; i < 60; i++) b.set(root.collection(`community/${id}/replies`).doc(), { content: "r" + i, authorName: "S", authorId: sara.uid, createdAt: new Date() });
  await b.commit();
  const list = (await getDocs(collection(admin.db, "community", id, "replies"))).docs;
  await deleteDoc(doc(admin.db, "community", id));
  const d = writeBatch(admin.db); list.forEach((x) => d.delete(x.ref)); await d.commit();
  equal((await root.collection(`community/${id}/replies`).get()).size, 0);
  equal((await getDoc(doc(admin.db, "community", id))).exists(), false);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
