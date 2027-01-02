// Security tests for Firestore rules and the server calls, run against
// the Firebase Emulator Suite. Uses new accounts each run and does not wipe
// existing emulator data.
//
//   1. Start emulators:  npx firebase-tools emulators:start --project demo-fwf --only auth,firestore,functions
//   2. Run:              node scripts/security-emulator-test.mjs
//
// Never run against a live project: it only connects to 127.0.0.1.
import { createRequire } from "node:module";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signOut } from "firebase/auth";
import {
  getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, updateDoc, addDoc, collection,
  increment, serverTimestamp, deleteDoc, getDocs,
} from "firebase/firestore";
import { getFunctions, connectFunctionsEmulator, httpsCallable, httpsCallableFromURL } from "firebase/functions";

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
const PROJECT = "demo-fwf";
const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp: adminInit } = require("firebase-admin/app");
const { getFirestore: adminDb } = require("firebase-admin/firestore");
adminInit({ projectId: PROJECT });
const root = adminDb();

let passed = 0;
let failed = 0;
const ok = (name) => { passed += 1; console.log("  ✔ " + name); };
const bad = (name, e) => { failed += 1; console.log("  ✖ " + name + "  →  " + (e?.message || e)); };
async function check(name, fn) { try { await fn(); ok(name); } catch (e) { bad(name, e); } }
async function denied(name, fn) {
  try { await fn(); bad(name, "expected permission-denied but it succeeded"); } catch (e) {
    if (/permission|PERMISSION_DENIED/i.test(e.code + e.message)) ok(name); else bad(name, e);
  }
}
async function rejects(name, code, fn) {
  try { await fn(); bad(name, "expected " + code + " but it succeeded"); } catch (e) {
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
  // FWF_SERVER=http://127.0.0.1:9999 tests the Netlify host instead of Cloud Functions.
  const target = (n) => (process.env.FWF_SERVER ? httpsCallableFromURL(fns, `${process.env.FWF_SERVER}/api/${n}`) : httpsCallable(fns, n));
  const fn = (n) => async (data) => (await target(n)(data)).data;
  return {
    app, auth, db,
    practiceList: fn("practiceList"), practiceCheck: fn("practiceCheck"), migrate: fn("migrateLegacyMcqs"),
    logOpen: fn("logOpen"), reviewMistake: fn("reviewMistake"),
    notesList: fn("notesList"), noteOpen: fn("noteOpen"), papersList: fn("papersList"), examPrepare: fn("examPrepare"), examStart: fn("examStart"), examSubmit: fn("examSubmit"),
  };
}
async function signUp(c, who, extra = {}) {
  const email = who + "-" + run + "@fwf.test";
  const cred = await createUserWithEmailAndPassword(c.auth, email, "test-pass-" + Math.random().toString(36).slice(2));
  await setDoc(doc(c.db, "users", cred.user.uid), {
    name: who, email, isAdmin: false, isPremium: false, xp: 0, streak: 0, testsCompleted: 0, ...extra,
  });
  return cred.user.uid;
}

async function main() {
  const alice = client("alice");
  const bob = client("bob");
  const admin = client("admin");
  const aliceUid = await signUp(alice, "alice");
  const bobUid = await signUp(bob, "bob");
  const adminUid = await signUp(admin, "admin");
  await root.doc("users/" + adminUid).update({ isAdmin: true });
  await require("firebase-admin/auth").getAuth().updateUser(adminUid, { emailVerified: true });
  await admin.auth.currentUser.getIdToken(true);

  console.log("\nUser roles");
  const eve = client("eve");
  await denied("a new student cannot create a profile marked premium", async () => {
    const cred = await createUserWithEmailAndPassword(eve.auth, "eve-" + run + "@fwf.test", "test-pass-x1y2z3");
    await setDoc(doc(eve.db, "users", cred.user.uid), { name: "eve", isPremium: true });
  });
  await denied("a new student cannot create a profile marked admin", async () => {
    await setDoc(doc(eve.db, "users", eve.auth.currentUser.uid), { name: "eve", isAdmin: true });
  });
  await denied("a student cannot make themself premium", () => updateDoc(doc(alice.db, "users", aliceUid), { isPremium: true }));
  await denied("a student cannot make themself admin", () => updateDoc(doc(alice.db, "users", aliceUid), { isAdmin: true }));
  await check("a student can still edit their own name", () => updateDoc(doc(alice.db, "users", aliceUid), { name: "Alice A" }));
  await denied("a student cannot read another student's profile", () => getDoc(doc(bob.db, "users", aliceUid)));
  await denied("a student cannot edit another student's profile", () => updateDoc(doc(bob.db, "users", aliceUid), { name: "x" }));
  await check("an admin can grant premium", () => updateDoc(doc(admin.db, "users", aliceUid), { isPremium: true }));

  console.log("\nProgress counters (server only)");
  await denied("a new student cannot start with XP", async () => {
    await setDoc(doc(eve.db, "users", eve.auth.currentUser.uid), { name: "eve", xp: 500 });
  });
  await denied("a new student cannot start with activity", async () => {
    await setDoc(doc(eve.db, "users", eve.auth.currentUser.uid), { name: "eve", activity: { "2026-01-01": { questions: 99 } } });
  });
  await denied("a student cannot give themself XP", () => updateDoc(doc(alice.db, "users", aliceUid), { xp: 1000 }));
  await denied("a student cannot change their streak", () => updateDoc(doc(alice.db, "users", aliceUid), { streak: 30 }));
  await denied("a student cannot change their test count", () => updateDoc(doc(alice.db, "users", aliceUid), { testsCompleted: increment(5) }));
  await denied("a student cannot add answered questions to their activity", () =>
    setDoc(doc(alice.db, "users", aliceUid), { activity: { "2026-12-11": { questions: increment(50) } } }, { merge: true }));
  await check("a student can still save their daily goal and schedule", () =>
    setDoc(doc(alice.db, "users", aliceUid), { dailyGoal: 30, schedule: [{ day: "Mon", task: "Biology" }] }, { merge: true }));
  await check("student can save the exams they prepare for", () =>
    setDoc(doc(alice.db, "users", aliceUid), { prep: { exams: ["NET", "ECAT"], university: "nust", field: "computing" } }, { merge: true }));
  await check("student can change them, or choose none", async () => {
    await setDoc(doc(alice.db, "users", aliceUid), { prep: { exams: ["MDCAT"], university: "", field: "" } }, { merge: true });
    await setDoc(doc(alice.db, "users", aliceUid), { prep: { exams: [] } }, { merge: true });
  });
  await denied("an exam FWF does not have is refused", () =>
    setDoc(doc(alice.db, "users", aliceUid), { prep: { exams: ["HACK"] } }, { merge: true }));
  await denied("extra data inside the exam choice is refused", () =>
    setDoc(doc(alice.db, "users", aliceUid), { prep: { exams: ["NET"], isAdmin: true } }, { merge: true }));
  await denied("a very long university name is refused", () =>
    setDoc(doc(alice.db, "users", aliceUid), { prep: { exams: ["NET"], university: "x".repeat(61) } }, { merge: true }));
  await denied("nobody can change another student's exams", () =>
    setDoc(doc(bob.db, "users", aliceUid), { prep: { exams: ["CSS"] } }, { merge: true }));
  await check("opening a note is counted by the server", async () => {
    await alice.logOpen({ route: "notes", title: "Cell biology", subject: "Biology", url: "https://example.com/n.pdf" });
    const u = (await root.doc("users/" + aliceUid).get()).data();
    const today = new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
    assert(u.activity?.[today]?.opens >= 1 && u.lastResource?.title === "Cell biology", JSON.stringify(u.lastResource));
  });
  await rejects("an unknown resource type is refused", "invalid-argument", () => alice.logOpen({ route: "admin", title: "x" }));

  console.log("\nLocker");
  const lockerDoc = { title: "Matric certificate", type: "certificate", url: "https://example.com/c.pdf", description: "", date: "2024" };
  let aliceLocker;
  await check("a student saves a document to their own locker", async () => {
    aliceLocker = (await addDoc(collection(alice.db, "locker"), { ...lockerDoc, userId: aliceUid, createdAt: serverTimestamp() })).id;
  });
  await denied("a student cannot save a document into someone else's locker", () =>
    addDoc(collection(alice.db, "locker"), { ...lockerDoc, userId: bobUid, createdAt: serverTimestamp() }));
  await denied("a student cannot hand their document to another user", () =>
    updateDoc(doc(alice.db, "locker", aliceLocker), { userId: bobUid }));
  await denied("a locker document rejects unknown fields", () =>
    addDoc(collection(alice.db, "locker"), { ...lockerDoc, userId: aliceUid, isAdmin: true }));
  await denied("a locker document needs a title and link", () =>
    addDoc(collection(alice.db, "locker"), { ...lockerDoc, title: "", userId: aliceUid }));
  await check("the owner can edit their document", () =>
    updateDoc(doc(alice.db, "locker", aliceLocker), { description: "Board copy" }));
  await denied("another student cannot read it", () => getDoc(doc(bob.db, "locker", aliceLocker)));
  await denied("another student cannot edit it", () => updateDoc(doc(bob.db, "locker", aliceLocker), { title: "x" }));
  await denied("another student cannot delete it", () => deleteDoc(doc(bob.db, "locker", aliceLocker)));
  await check("the owner can delete it", () => deleteDoc(doc(alice.db, "locker", aliceLocker)));

  console.log("\nCommunity");
  const post = { title: "NET tips", content: "Start with past papers.", category: "General", authorName: "alice", likes: 0, replies: 0 };
  let postId;
  await check("a student posts as themself", async () => {
    postId = (await addDoc(collection(alice.db, "community"), { ...post, authorId: aliceUid, createdAt: serverTimestamp() })).id;
  });
  await denied("a student cannot post as someone else", () =>
    addDoc(collection(alice.db, "community"), { ...post, authorId: bobUid, createdAt: serverTimestamp() }));
  await denied("a new post cannot start with fake likes", () =>
    addDoc(collection(alice.db, "community"), { ...post, likes: 500, authorId: aliceUid, createdAt: serverTimestamp() }));
  await check("another student can like a post (+1)", () => updateDoc(doc(bob.db, "community", postId), { likes: increment(1) }));
  await denied("a like cannot add more than one", () => updateDoc(doc(bob.db, "community", postId), { likes: increment(10) }));
  await denied("a like cannot reset the count", () => updateDoc(doc(bob.db, "community", postId), { likes: 0 }));
  await denied("another student cannot overwrite replies", () => updateDoc(doc(bob.db, "community", postId), { replies: 99 }));
  await denied("another student cannot edit the post text", () => updateDoc(doc(bob.db, "community", postId), { content: "spam" }));
  await denied("the author cannot hand the post to someone else", () => updateDoc(doc(alice.db, "community", postId), { authorId: bobUid }));
  await denied("the author cannot inflate likes", () => updateDoc(doc(alice.db, "community", postId), { content: "edited", likes: 50 }));
  await check("the author can edit the text", () => updateDoc(doc(alice.db, "community", postId), { content: "Start with past papers, then mocks." }));
  await denied("another student cannot delete the post", () => deleteDoc(doc(bob.db, "community", postId)));
  await check("an admin can delete the post", () => deleteDoc(doc(admin.db, "community", postId)));

  const anon = client("anon");

  console.log("\nOld MCQ bank and old test results");
  const id1 = "legacy-" + run + "-1";
  const id2 = "legacy-" + run + "-2";
  const id3 = "legacy-" + run + "-3";
  await root.doc("mcqs/" + id1).set({
    question: "Which organelle makes ATP? " + run, options: ["Nucleus", "Mitochondria", "Ribosome", "Golgi body"],
    correctAnswer: 1, category: "MDCAT", subject: "Biology", difficulty: "Easy", explanation: "Aerobic respiration.",
  });
  await root.doc("mcqs/" + id2).set({
    question: "Odd subject " + run, options: ["a", "b"], correctAnswer: 0, category: "CSS", subject: "Astrology",
  });
  await root.doc("mcqs/" + id3).set({ question: "Broken " + run, options: ["only"], correctAnswer: 0, category: "NTS" });
  await root.doc("testResults/old-" + run).set({ userId: aliceUid, examName: "Old test", score: 90, total: 10 });

  await denied("a student cannot read the old MCQ bank", () => getDoc(doc(alice.db, "mcqs", id1)));
  await denied("a student cannot write a self-scored test result", () =>
    addDoc(collection(alice.db, "testResults"), { userId: aliceUid, examName: "Fake", score: 100, total: 10 }));
  await check("a student still reads their own older results", async () => {
    assert((await getDoc(doc(alice.db, "testResults", "old-" + run))).exists(), "missing");
  });
  await denied("an admin cannot put an answer back into the old bank", () =>
    setDoc(doc(admin.db, "mcqs", "x-" + run), { question: "q", options: ["a", "b"], correctAnswer: 0 }));
  await rejects("a student cannot run the MCQ move", "permission-denied", () => alice.migrate({}));

  let moved;
  await check("an admin moves the old MCQs into the protected bank", async () => {
    moved = { moved: 0, flagged: 0, skipped: [] };
    let after = null;
    do {
      const r = await admin.migrate({ after });
      moved.moved += r.moved; moved.flagged += r.flagged; moved.skipped.push(...r.skipped);
      after = r.next;
    } while (after);
    assert(moved.moved >= 2, "moved " + moved.moved);
    assert(moved.flagged >= 1 && moved.flagged < moved.moved, "flagged " + moved.flagged);
    assert(moved.skipped.some((x) => x.id === id3), "broken MCQ was not skipped");
  });
  await check("the moved question keeps its id and has no answer in it", async () => {
    const q = (await root.doc("examQuestions/" + id1).get()).data();
    assert(q && q.statement.startsWith("Which organelle"), "question missing");
    assert(!("correct" in q) && !("explanation" in q) && !("correctAnswer" in q), "answer leaked");
    assert(q.subject === "biology" && q.exams.includes("MDCAT") && q.status === "draft", JSON.stringify(q));
    const k = (await root.doc("examAnswerKeys/" + id1).get()).data();
    assert(k.correct === "B" && k.explanation === "Aerobic respiration.", "key wrong");
  });
  await check("the old copy no longer holds the answer", async () => {
    const m = (await root.doc("mcqs/" + id1).get()).data();
    assert(!("correctAnswer" in m) && !("explanation" in m), "answer still in mcqs");
  });
  await check("an unrecognised subject arrives with a review note", async () => {
    const q = (await root.doc("examQuestions/" + id2).get()).data();
    assert(q.status === "draft" && q.reviewNotes.length === 1, JSON.stringify(q));
  });
  await check("running the move again changes nothing", async () => {
    let r; let after = null; let again = 0;
    do { r = await admin.migrate({ after }); again += r.moved; after = r.next; } while (after);
    assert(again === 0, "moved again: " + again);
  });

  console.log("\nMCQ practice");
  await root.doc("examQuestions/examonly-" + run).set({
    statement: "Exam-only " + run, options: [{ id: "A", text: "x" }, { id: "B", text: "y" }],
    subject: "biology", topic: "Cells", difficulty: "easy", exams: ["MDCAT"], status: "published", usage: "exam",
  });
  await root.doc("examAnswerKeys/examonly-" + run).set({ correct: "A", explanation: "" });
  await check("a moved question is hidden from practice until it is published", async () => {
    const before = (await alice.practiceList({ tag: "MDCAT" })).questions;
    assert(!before.some((x) => x.id === id1), "unreviewed question listed");
  });
  await rejects("a moved question's answer cannot be revealed before review", "not-found", () => alice.practiceCheck({ id: id1, answer: "A" }));
  await check("an admin verifies and publishes a moved question", async () => {
    await updateDoc(doc(admin.db, "examQuestions", id1), { status: "verified" });
    await updateDoc(doc(admin.db, "examQuestions", id1), { status: "published" });
  });
  let list;
  await check("practice lists published questions without answers", async () => {
    list = (await alice.practiceList({ tag: "MDCAT" })).questions;
    const q = list.find((x) => x.id === id1);
    assert(q, "moved question not listed");
    assert(!("correct" in q) && !("explanation" in q) && !("correctAnswer" in q), "answer in practice list");
    assert(q.options.length === 4 && q.options[1].id === "B", "options wrong");
  });
  await check("drafts and exam-only questions stay out of practice", async () => {
    assert(!list.some((x) => x.id === "examonly-" + run), "exam-only question listed");
    const all = (await alice.practiceList({})).questions;
    assert(!all.some((x) => x.id === id2), "draft listed");
  });
  await check("the exam filter works (an MDCAT question is not in CSS)", async () => {
    const css = (await alice.practiceList({ tag: "CSS" })).questions;
    assert(!css.some((x) => x.id === id1), "MDCAT question in CSS list");
  });
  await check("a wrong answer is marked wrong, with the right option and explanation", async () => {
    const r = await alice.practiceCheck({ id: id1, answer: "A" });
    assert(r.correct === false && r.correctOption === "B" && r.explanation === "Aerobic respiration.", JSON.stringify(r));
  });
  await check("a right answer is marked right and both count in today's activity", async () => {
    const xpBefore = (await root.doc("users/" + aliceUid).get()).get("xp") || 0;
    const r = await alice.practiceCheck({ id: id1, answer: "B" });
    assert(r.correct === true, "not correct");
    const xpAfter = (await root.doc("users/" + aliceUid).get()).get("xp") || 0;
    assert(xpAfter === xpBefore + 1, `xp ${xpBefore} -> ${xpAfter}`);
    const act = (await root.doc("users/" + aliceUid).get()).data().activity || {};
    const today = act[new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10)] || {};
    assert(today.questions >= 2 && today.correct >= 1 && today.subjects && today.subjects.Biology, JSON.stringify(today));
  });
  await rejects("an exam-only answer cannot be revealed through practice", "not-found", () =>
    alice.practiceCheck({ id: "examonly-" + run, answer: "A" }));
  await rejects("a draft's answer cannot be revealed", "not-found", () => alice.practiceCheck({ id: id2, answer: "A" }));
  await rejects("an invalid option is refused", "invalid-argument", () => alice.practiceCheck({ id: id1, answer: "Z" }));
  await rejects("signed-out users cannot list practice questions", "unauthenticated", () => anon.practiceList({}));

  console.log("\nNotes, past papers and premium content");
  const [freeId, paidId, paperId, draftQ] = ["free-", "paid-", "paper-", "draftq-"].map((x) => x + run);
  await check("an admin adds notes and a paper", async () => {
    await setDoc(doc(admin.db, "notes", freeId), { title: "Free note", subject: "Physics", content: "FREE-TEXT", fileURL: "https://drive.google.com/secret", createdAt: serverTimestamp() });
    await setDoc(doc(admin.db, "notes", paidId), { title: "Paid note", subject: "Physics", content: "PAID-TEXT", access: "premium", createdAt: serverTimestamp() });
    await setDoc(doc(admin.db, "examQuestions", draftQ), { status: "draft", statement: "DRAFT-TEXT", subject: "biology", topic: "T", options: [{ id: "A", text: "1" }, { id: "B", text: "2" }], exams: ["SERIES"] });
    await setDoc(doc(admin.db, "pastPapers", paperId), { title: "Paid paper", category: "NET", access: "premium", fileURL: "https://drive.google.com/secret", createdAt: serverTimestamp(), online: { profileId: "test-" + run, variantId: "v", sections: [{ id: "s", ids: [draftQ, id1] }] } });
    await setDoc(doc(admin.db, "examProfiles", "test-" + run), { enabled: true, name: "T", exam: "T", navigation: { mode: "free" }, marksPerQuestion: 1, variants: [{ id: "v", name: "V", durationMinutes: 10, sections: [{ id: "s", name: "S", subjects: ["biology"], count: 2 }] }] });
  });
  await denied("a student cannot read a note straight from the database", () => getDoc(doc(bob.db, "notes", freeId)));
  await denied("a student cannot list the notes collection", () => getDocs(collection(bob.db, "notes")));
  await denied("a student cannot read a paper straight from the database", () => getDoc(doc(bob.db, "pastPapers", paperId)));
  await denied("a student cannot read a question or its answer", async () => {
    await getDoc(doc(bob.db, "examQuestions", id1)).then(() => { throw new Error("question was readable"); }, (e) => { if (!/permission/i.test(e.code)) throw e; });
    await getDoc(doc(bob.db, "examAnswerKeys", id1));
  });
  await denied("a student cannot add themself to a paid batch", () => updateDoc(doc(bob.db, "users", bobUid), { batches: ["net-2027"] }));
  await denied("a student cannot read the security log", () => getDocs(collection(bob.db, "securityLog")));
  await check("the lists carry no text and no file link", async () => {
    const text = JSON.stringify([await bob.notesList({}), await bob.papersList({})]);
    assert(text.includes("Free note") && !/FREE-TEXT|PAID-TEXT|drive\.google|sections/.test(text), "something leaked");
  });
  await check("a free student opens a free note", async () => {
    const r = await bob.noteOpen({ id: freeId });
    assert(r.note.content === "FREE-TEXT" && !JSON.stringify(r).includes("drive.google"), JSON.stringify(r));
  });
  await rejects("a free student cannot open a premium note by its id", "permission-denied", () => bob.noteOpen({ id: paidId }));
  await rejects("a free student cannot prepare a premium paper", "permission-denied", () => bob.examPrepare({ paperId }));
  await rejects("a free student cannot start a premium paper", "permission-denied", () => bob.examStart({ paperId }));
  await check("a premium student opens the premium note", async () => {
    assert((await alice.noteOpen({ id: paidId })).note.content === "PAID-TEXT", "no text");
  });
  await check("preparing a paper sends no questions; starting it sends no answers and no drafts", async () => {
    assert(!/statement|questions"/.test(JSON.stringify((await alice.examPrepare({ paperId })).paper)), "questions sent early");
    const r = await alice.examStart({ paperId });
    const text = JSON.stringify(r);
    assert(r.session.questions.length === 1 && !/DRAFT-TEXT|"correct|explanation/.test(text), text.slice(0, 300));
  });
  await rejects("practice does not give the answer to a question in the running test", "failed-precondition", () =>
    alice.practiceCheck({ id: id1, answer: "A" }));
  await check("the test is handed in", async () => {
    const [open] = (await root.collection("examSessions").where("userId", "==", aliceUid).where("status", "==", "active").get()).docs;
    await alice.examSubmit({ sessionId: open.id });
  });
  await rejects("signed-out visitors cannot list notes", "unauthenticated", () => anon.notesList({}));
  await rejects("signed-out visitors cannot open a note", "unauthenticated", () => anon.noteOpen({ id: freeId }));

  console.log("\nMistake notebook and topic progress");
  await check("the wrong answer went into the notebook and the right one cleared it", async () => {
    const m = (await root.doc(`users/${aliceUid}/mistakes/${id1}`).get()).data();
    assert(m && m.chosen === "A" && m.correct === "B" && m.resolved === true && m.wrongCount === 1, JSON.stringify(m));
  });
  await check("topic progress counts both answers", async () => {
    const t = Object.values((await root.doc(`users/${aliceUid}/progress/topics`).get()).get("topics") || {});
    assert(t.some((x) => x.attempts >= 2 && x.correct >= 1), JSON.stringify(t));
  });
  await check("a student reads their own notebook", () => getDoc(doc(alice.db, "users", aliceUid, "mistakes", id1)));
  await denied("another student cannot read it", () => getDoc(doc(bob.db, "users", aliceUid, "mistakes", id1)));
  await denied("a student cannot write their own notebook", () =>
    setDoc(doc(alice.db, "users", aliceUid, "mistakes", "fake-" + run), { questionId: "x", correct: "A" }));
  await denied("a student cannot write topic progress", () =>
    setDoc(doc(alice.db, "users", aliceUid, "progress", "topics"), { topics: {} }));
  await check("re-trying a notebook question is checked on the server", async () => {
    await alice.practiceCheck({ id: id1, answer: "C" });
    const wrong = await alice.reviewMistake({ id: id1, answer: "A" });
    assert(wrong.correct === false && wrong.correctOption === "B", JSON.stringify(wrong));
    const right = await alice.reviewMistake({ id: id1, answer: "B" });
    assert(right.correct === true, JSON.stringify(right));
    const m = (await root.doc(`users/${aliceUid}/mistakes/${id1}`).get()).data();
    assert(m.resolved === true && m.reviews === 2 && m.wrongCount === 2, JSON.stringify(m));
  });
  await rejects("re-trying a question that is not in your notebook is refused", "not-found", () =>
    bob.reviewMistake({ id: id1, answer: "B" }));
  await check("a student removes a question from their notebook", () =>
    deleteDoc(doc(alice.db, "users", aliceUid, "mistakes", id1)));

  console.log("\nQuestion review and statistics");
  await check("answers are counted per question for the quality review", async () => {
    const st = (await root.doc("examQuestionStats/" + id1).get()).data();
    assert(st && st.attempts === 3 && st.correct === 1 && st.picks.A === 1 && st.picks.B === 1 && st.picks.C === 1, JSON.stringify(st));
  });
  await denied("a student cannot read question statistics", () => getDoc(doc(alice.db, "examQuestionStats", id1)));
  await denied("an admin cannot write question statistics", () => setDoc(doc(admin.db, "examQuestionStats", id1), { attempts: 0 }));
  await check("an admin can read question statistics", async () => {
    assert((await getDoc(doc(admin.db, "examQuestionStats", id1))).exists(), "missing");
  });
  await denied("a question status must be draft, review, verified or published", () =>
    updateDoc(doc(admin.db, "examQuestions", id1), { status: "live" }));
  await check("an admin moves a question through review", async () => {
    for (const st of ["review", "verified", "published"]) await updateDoc(doc(admin.db, "examQuestions", id2), { status: st });
  });

  console.log("\nProfile revisions");
  const rev = { id: "rev-" + run, name: "Test revision", workflow: { status: "draft" } };
  await denied("a student cannot create a profile revision", () => setDoc(doc(alice.db, "examProfileDrafts", rev.id), rev));
  await check("an admin creates a profile revision", () => setDoc(doc(admin.db, "examProfileDrafts", rev.id), rev));
  await denied("a student cannot read profile revisions", () => getDoc(doc(alice.db, "examProfileDrafts", rev.id)));
  await denied("a revision cannot claim to be published", () =>
    updateDoc(doc(admin.db, "examProfileDrafts", rev.id), { "workflow.status": "published" }));
  await check("an admin verifies and discards a revision", async () => {
    await updateDoc(doc(admin.db, "examProfileDrafts", rev.id), { "workflow.status": "verified" });
    await deleteDoc(doc(admin.db, "examProfileDrafts", rev.id));
  });

  console.log("\nAnnouncements");
  const notice = { title: "Test notice", description: "Text", link: "", priority: "Normal", category: "General" };
  const noticeRef = (c) => doc(c.db, "notifications", "sec-" + run);
  await check("an admin publishes and edits an announcement", async () => {
    await setDoc(noticeRef(admin), { ...notice, createdAt: serverTimestamp() });
    await updateDoc(noticeRef(admin), { title: "Edited", updatedAt: serverTimestamp() });
  });
  await check("a student reads it", async () => assert((await getDoc(noticeRef(alice))).data().title === "Edited", "old title"));
  await denied("a student cannot publish an announcement", () => addDoc(collection(alice.db, "notifications"), { ...notice, createdAt: serverTimestamp() }));
  await denied("a student cannot change an announcement", () => updateDoc(noticeRef(alice), { title: "spam" }));
  await denied("a student cannot delete an announcement", () => deleteDoc(noticeRef(alice)));
  await denied("a signed-out visitor cannot read announcements", () => getDoc(noticeRef(anon)));
  await check("an admin deletes the announcement", () => deleteDoc(noticeRef(admin)));

  await Promise.all([alice, bob, admin, eve, anon].map((c) => signOut(c.auth)));
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
