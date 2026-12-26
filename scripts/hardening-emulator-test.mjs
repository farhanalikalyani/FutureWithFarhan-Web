// Abuse tests: ways a student could try to cheat, impersonate or overload the
// app. Runs against the Firebase Emulator Suite only (127.0.0.1).
//
//   1. Start emulators:  npx firebase-tools emulators:start --project demo-fwf --only auth,firestore,functions
//   2. Run:              node scripts/hardening-emulator-test.mjs
import { createRequire } from "node:module";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } from "firebase/auth";
import {
  getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, deleteDoc, updateDoc, collection, getDocs, query, where, serverTimestamp,
} from "firebase/firestore";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
const PROJECT = "demo-fwf";
const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp: adminInit } = require("firebase-admin/app");
const { getFirestore: adminDb } = require("firebase-admin/firestore");
const { getAuth: adminAuth } = require("firebase-admin/auth");
adminInit({ projectId: PROJECT });
const root = adminDb();

let passed = 0;
let failed = 0;
const ok = (name) => { passed += 1; console.log("  ✔ " + name); };
const bad = (name, e) => { failed += 1; console.log("  ✖ " + name + "  →  " + (e?.message || e)); };
async function check(name, fn) { try { await fn(); ok(name); } catch (e) { bad(name, e); } }
async function denied(name, fn) {
  try { await fn(); bad(name, "it was allowed"); } catch (e) {
    if (/permission|PERMISSION_DENIED/i.test(e.code + e.message)) ok(name); else bad(name, e);
  }
}
async function rejects(name, code, fn) {
  try { await fn(); bad(name, "it was allowed"); } catch (e) {
    if (e.code === "functions/" + code) ok(name); else bad(name, (e.code || "") + " " + e.message);
  }
}
const assert = (c, msg) => { if (!c) throw new Error(msg); };

const run = Date.now().toString(36);
function client(name) {
  const app = initializeApp({ apiKey: "demo", projectId: PROJECT, appId: "demo" }, name + run);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const fns = getFunctions(app);
  connectFunctionsEmulator(fns, "127.0.0.1", 5001);
  return { auth, db, email: `${name}-${run}@fwf.test`, call: async (n, data) => (await httpsCallable(fns, n)(data)).data };
}
// The same profile the app writes on sign-up (firebase/auth.js).
const profile = (c) => ({
  name: "Student", email: c.email, isAdmin: false, isPremium: false, createdAt: serverTimestamp(),
  xp: 0, streak: 0, testsCompleted: 0, emailVerified: false,
});
async function signUp(c) {
  c.uid = (await createUserWithEmailAndPassword(c.auth, c.email, "pw-" + Math.random().toString(36).slice(2))).user.uid;
  await setDoc(doc(c.db, "users", c.uid), profile(c));
}

const [ali, sara, admin, mallory] = ["ali", "sara", "admin", "mallory"].map(client);
await Promise.all([ali, sara, admin].map(signUp));
const me = (c) => doc(c.db, "users", c.uid);
const day = new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);

console.log("\nAdministrators");
await root.doc("users/" + admin.uid).update({ isAdmin: true });
await denied("an admin whose email was never verified has no admin access", () => getDocs(collection(admin.db, "users")));
await adminAuth().updateUser(admin.uid, { emailVerified: true });
await admin.auth.currentUser.getIdToken(true);
await check("an admin with a verified email has admin access", () => getDocs(collection(admin.db, "users")));

console.log("\nProfiles");
await denied("a student cannot show someone else's email to admins", () => updateDoc(me(ali), { email: sara.email }));
await denied("a student cannot mark their own email as verified", () => updateDoc(me(ali), { emailVerified: true }));
await denied("a student cannot give themself a role", () => updateDoc(me(ali), { role: "admin" }));
await denied("a student cannot store unknown fields", () => updateDoc(me(ali), { junk: "x".repeat(50000) }));
await denied("a name has a length limit", () => updateDoc(me(ali), { name: "x".repeat(5000) }));
await check("sign-up is refused with someone else's email", async () => {
  mallory.uid = (await createUserWithEmailAndPassword(mallory.auth, mallory.email, "pw-" + Math.random())).user.uid;
  let allowed = true;
  try { await setDoc(me(mallory), { ...profile(mallory), email: sara.email }); } catch { allowed = false; }
  assert(!allowed, "it was allowed");
});
await check("the app's own profile edits still work", async () => {
  await updateDoc(me(ali), { name: "Ali A", city: "Lahore", educationLevel: "FSc", dreamCareer: "Engineer", updatedAt: new Date().toISOString() });
  await setDoc(me(ali), { dailyGoal: 30 }, { merge: true });
  await setDoc(me(ali), { schedule: [{ id: "1", title: "Physics", done: false }] }, { merge: true });
  await setDoc(me(ali), { eligibility: { percent: 80 } }, { merge: true });
  await setDoc(me(ali), { examPlan: { exam: "nust-net", date: "2027-01-17" } }, { merge: true });
  await setDoc(me(ali), { examPlan: null }, { merge: true });
});
await check("a student with a verified email can record that at login", async () => {
  await adminAuth().updateUser(sara.uid, { emailVerified: true });
  await sara.auth.currentUser.getIdToken(true);
  await setDoc(me(sara), { emailVerified: true }, { merge: true });
});
await check("an old profile with extra fields can still be edited", async () => {
  await root.doc("users/" + sara.uid).update({ role: "student", uid: sara.uid, email: "Old.Address@fwf.test" });
  await updateDoc(me(sara), { city: "Quetta" });
});

console.log("\nBookmarks");
const mark = (c, item, over = {}) => setDoc(doc(c.db, "bookmarks", `${c.uid}_${item}`), {
  userId: c.uid, itemId: item, type: "note", title: "Cells", category: "Biology", createdAt: serverTimestamp(), ...over,
});
await check("a student saves and finds a bookmark", async () => {
  await mark(ali, "n1");
  await mark(ali, "n1");
  const s = await getDocs(query(collection(ali.db, "bookmarks"), where("userId", "==", ali.uid)));
  assert(s.size === 1, "found " + s.size);
});
await denied("a bookmark cannot be pushed into another student's list", () =>
  updateDoc(doc(ali.db, "bookmarks", `${ali.uid}_n1`), { userId: sara.uid }));
await denied("a bookmark cannot hold unknown or huge data", () => mark(ali, "n2", { junk: "x".repeat(50000) }));

console.log("\nProfile picture");
const photo = (by, of = by) => doc(by.db, "users", of.uid, "media", "photo");
const jpeg = (chars) => "data:image/jpeg;base64," + "A".repeat(chars);
const savePhoto = (by, data, of = by, over = {}) => setDoc(photo(by, of), { data, updatedAt: serverTimestamp(), ...over });
await check("a student saves, changes and reads their own picture", async () => {
  await savePhoto(ali, jpeg(20000));
  await savePhoto(ali, jpeg(59000));
  assert((await getDoc(photo(ali))).data().data.length > 59000, "not saved");
});
await denied("another student cannot see it", () => getDoc(photo(sara, ali)));
await denied("another student cannot replace it", () => savePhoto(sara, jpeg(100), ali));
await denied("a picture has a size limit", () => savePhoto(ali, jpeg(70000)));
await denied("only a JPEG picture can be saved", () => savePhoto(ali, "data:image/svg+xml;base64,AAAA"));
await denied("a web address cannot be saved as a picture", () => savePhoto(ali, "https://example.com/a.jpg"));
await denied("a picture cannot carry other data", () => savePhoto(ali, jpeg(100), ali, { junk: "x" }));
await denied("no other files can be stored beside it", () => setDoc(doc(ali.db, "users", ali.uid, "media", "other"), { data: jpeg(100), updatedAt: serverTimestamp() }));
await check("a student removes their picture", () => deleteDoc(photo(ali)));

console.log("\nCheating in an exam");
const qid = (n) => `q-${run}-${n}`;
for (const n of [1, 2, 3]) {
  await root.doc("examQuestions/" + qid(n)).set({
    statement: "Q" + n, options: ["A", "B", "C", "D"].map((id) => ({ id, text: id })), subject: "physics", topic: "Motion",
    difficulty: "easy", exams: ["NET"], status: "published", usage: "both",
  });
  await root.doc("examAnswerKeys/" + qid(n)).set({ correct: "B", explanation: "because" });
}
await root.doc("examProfiles/p-" + run).set({
  enabled: true, name: "Test", exam: "NET", questionTags: ["NET"], navigation: { mode: "free" },
  variants: [{ id: "v", name: "V", durationMinutes: 10, sections: [{ id: "s", name: "Physics", subjects: ["physics"], count: 2 }] }],
});
await root.doc("pastPapers/paper-" + run).set({
  title: "Paper", online: { profileId: "p-" + run, variantId: "v", sections: [{ id: "s", ids: [qid(1), qid(2)] }] },
});
const start = () => ali.call("examStart", { paperId: "paper-" + run });
let session;
await check("a student starts a test and sees no answers in it", async () => {
  session = (await start()).sessionId;
  const s = JSON.stringify((await getDoc(doc(ali.db, "examSessions", session))).data());
  assert(!s.includes("because") && !s.includes('"correct"'), "answer found in the session");
});
await rejects("practice does not reveal the answer to a question in the running test", "failed-precondition", () =>
  ali.call("practiceCheck", { id: qid(1), answer: "A" }));
await check("other practice questions still work during a test", () => ali.call("practiceCheck", { id: qid(3), answer: "A" }));
await denied("a student cannot extend their own time", () =>
  updateDoc(doc(ali.db, "examSessions", session), { endsAt: new Date(Date.now() + 9e6) }));
await denied("a student cannot open another student's test", () => getDoc(doc(sara.db, "examSessions", session)));
await rejects("a student cannot submit another student's test", "not-found", () => sara.call("examSubmit", { sessionId: session }));
await check("after submitting, the question can be practised", async () => {
  await ali.call("examSubmit", { sessionId: session });
  const r = await ali.call("practiceCheck", { id: qid(1), answer: "B" });
  assert(r.correct === true, JSON.stringify(r));
});

console.log("\nOverloading the free plan");
// Bursts are tested in functions/limits.test.js: the emulator starts a new
// process for every simultaneous call.
await root.doc("users/" + ali.uid).set({ activity: { [day]: { tests: 30 } } }, { merge: true });
await rejects("tests per day are capped for one account", "resource-exhausted", start);
await root.doc("users/" + ali.uid).set({ activity: { [day]: { tests: 1, questions: 1500 } } }, { merge: true });
await rejects("practice answers per day are capped for one account", "resource-exhausted", () =>
  ali.call("practiceCheck", { id: qid(3), answer: "A" }));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
