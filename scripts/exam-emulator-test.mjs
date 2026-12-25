// End-to-end test of the Exam Simulator against the Firebase Emulator Suite.
// Exercises Cloud Functions, Firestore rules, timing and scoring with real
// client SDK calls as an admin and as students.
//
//   1. Start emulators:  npx firebase-tools emulators:start --project demo-fwf --only auth,firestore,functions
//   2. Run:              node scripts/exam-emulator-test.mjs
//
// Never run against a live project: it only connects to 127.0.0.1.
import { createRequire } from "node:module";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } from "firebase/auth";
import {
  getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, setDoc, updateDoc, collection,
  writeBatch, deleteField, query, limit,
} from "firebase/firestore";
import { getFunctions, connectFunctionsEmulator, httpsCallable, httpsCallableFromURL } from "firebase/functions";
import { DEFAULT_PROFILES } from "../constants/examProfiles.js";
import { SAMPLE_QUESTIONS } from "../constants/sampleExamQuestions.js";

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
const PROJECT = "demo-fwf";
const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp: adminInit } = require("firebase-admin/app");
const { getFirestore: adminDb, Timestamp } = require("firebase-admin/firestore");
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
const assert = (c, msg) => { if (!c) throw new Error(msg); };

function client(name) {
  const app = initializeApp({ apiKey: "demo", projectId: PROJECT, appId: "demo" }, name);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const fns = getFunctions(app);
  connectFunctionsEmulator(fns, "127.0.0.1", 5001);
  // FWF_SERVER=http://127.0.0.1:9999 tests the Netlify host instead of Cloud Functions.
  const target = (n) => (process.env.FWF_SERVER ? httpsCallableFromURL(fns, `${process.env.FWF_SERVER}/api/${n}`) : httpsCallable(fns, n));
  const call = (n) => async (data) => (await target(n)(data)).data;
  return { app, auth, db, start: call("examStart"), sync: call("examSync"), advance: call("examAdvanceSection"), submit: call("examSubmit") };
}

async function signUp(c, email) {
  const cred = await createUserWithEmailAndPassword(c.auth, email, "test-pass-" + Math.random().toString(36).slice(2));
  await setDoc(doc(c.db, "users", cred.user.uid), { email, name: email.split("@")[0], isAdmin: false });
  return cred.user.uid;
}

async function main() {
  // Clean slate.
  await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
  await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PROJECT}/accounts`, { method: "DELETE" });

  const admin = client("admin");
  const alice = client("alice");
  const bob = client("bob");
  const adminUid = await signUp(admin, "admin@fwf.test");
  const aliceUid = await signUp(alice, "alice@fwf.test");
  await signUp(bob, "bob@fwf.test");
  await root.doc("users/" + adminUid).update({ isAdmin: true });
  await require("firebase-admin/auth").getAuth().updateUser(adminUid, { emailVerified: true });
  await admin.auth.currentUser.getIdToken(true);

  console.log("\nAdmin setup (through security rules)");
  await denied("a student cannot make themself admin", () => updateDoc(doc(alice.db, "users", aliceUid), { isAdmin: true }));
  await check("admin installs default profiles", async () => {
    const b = writeBatch(admin.db);
    DEFAULT_PROFILES.forEach((p) => b.set(doc(admin.db, "examProfiles", p.id), p));
    await b.commit();
  });
  await check("admin imports sample questions with separate answer keys", async () => {
    const b = writeBatch(admin.db);
    SAMPLE_QUESTIONS.forEach((q, i) => {
      const id = "s" + String(i).padStart(3, "0");
      const { correct, explanation, options, ...pub } = q;
      b.set(doc(admin.db, "examQuestions", id), { ...pub, options: options.map((t, j) => ({ id: "ABCDEF"[j], text: t })) });
      b.set(doc(admin.db, "examAnswerKeys", id), { correct, explanation });
    });
    await b.commit();
  });

  console.log("\nWhat students may not do");
  await denied("student cannot read the question bank", () => getDocs(query(collection(alice.db, "examQuestions"), limit(1))));
  await denied("student cannot read an answer key", () => getDoc(doc(alice.db, "examAnswerKeys", "s000")));
  await denied("student cannot change an exam profile", () => updateDoc(doc(alice.db, "examProfiles", "nust-net"), { negativeMarks: 0 }));
  await denied("student cannot create a session directly", () => setDoc(doc(alice.db, "examSessions", "fake"), { userId: aliceUid, status: "active" }));
  await denied("student cannot write a result", () => setDoc(doc(alice.db, "examResults", "fake"), { userId: aliceUid, percentage: 100 }));
  await check("student can read enabled profiles", async () => {
    const s = await getDoc(doc(alice.db, "examProfiles", "nust-net"));
    assert(s.exists(), "profile missing");
  });

  console.log("\nNET full paper (free navigation)");
  let net;
  await check("examStart creates a session with server timing", async () => {
    net = await alice.start({ profileId: "nust-net", variantId: "engineering", mode: "full" });
    assert(net.sessionId, "no session id");
  });
  let session;
  await check("session has no answers or explanations in it", async () => {
    const s = (await getDoc(doc(alice.db, "examSessions", net.sessionId))).data();
    session = s;
    const json = JSON.stringify(s.questions);
    assert(!/"correct"|explanation/.test(json), "answer data leaked into session");
    assert(s.questions.length > 0 && s.shortened === true, "expected a shortened paper from the small sample bank");
    assert(s.requiredQuestions === 200, "required should be 200, got " + s.requiredQuestions);
    const mins = (s.endsAt.toMillis() - s.startedAt.toMillis()) / 60000;
    assert(Math.abs(mins - s.durationMinutes) < 0.01, "duration mismatch");
    assert(Math.abs(s.durationMinutes - 0.9 * s.questions.length) < 1.5, `NET pace should be ~0.9 min/question, got ${s.durationMinutes} for ${s.questions.length}`);
  });
  await check("only one exam at a time (second start is refused with the active id)", async () => {
    try {
      await alice.start({ profileId: "uet-ecat", variantId: "mpc", mode: "full" });
      throw new Error("second start was allowed");
    } catch (e) {
      assert(/failed-precondition/.test(e.code), "wrong error: " + e.code);
      assert(e.details?.activeSessionId === net.sessionId, "active id not returned");
    }
  });
  await denied("another student cannot read this session", () => getDoc(doc(bob.db, "examSessions", net.sessionId)));

  // Answer: first half correctly, a few wrong, rest blank.
  const keys = {};
  for (const q of session.questions) keys[q.id] = (await root.doc("examAnswerKeys/" + q.id).get()).data().correct;
  const qs = session.questions;
  const answers = {};
  qs.forEach((q, i) => {
    if (i < Math.floor(qs.length / 2)) answers[q.id] = keys[q.id];
    else if (i < Math.floor(qs.length / 2) + 3) answers[q.id] = q.options.find((o) => o.id !== keys[q.id]).id;
  });
  await check("student saves answers, review marks and visits", async () => {
    const patch = { updatedAt: new Date() };
    Object.entries(answers).forEach(([k, v]) => { patch["answers." + k] = v; });
    patch["marked." + qs[0].id] = true;
    patch["visited." + qs[0].id] = true;
    patch.current = 3;
    await updateDoc(doc(alice.db, "examSessions", net.sessionId), patch);
  });
  await check("clearing a response works", async () => {
    const id = qs[qs.length - 1].id;
    await updateDoc(doc(alice.db, "examSessions", net.sessionId), { ["answers." + id]: "A" });
    await updateDoc(doc(alice.db, "examSessions", net.sessionId), { ["answers." + id]: deleteField() });
  });
  await denied("student cannot answer a question that is not in the paper", () =>
    updateDoc(doc(alice.db, "examSessions", net.sessionId), { "answers.not-in-paper": "A" }));
  await denied("student cannot extend the deadline", () =>
    updateDoc(doc(alice.db, "examSessions", net.sessionId), { endsAt: new Date(Date.now() + 1e9) }));
  await denied("student cannot mark the session submitted", () =>
    updateDoc(doc(alice.db, "examSessions", net.sessionId), { status: "submitted" }));

  await check("examSync returns server time and the session", async () => {
    const r = await alice.sync({ sessionId: net.sessionId });
    assert(Math.abs(r.serverNow - Date.now()) < 5000, "server time far off");
    assert(r.session.status === "active" && r.session.answers[qs[0].id] === keys[qs[0].id], "answers not saved");
  });

  let resultId;
  await check("submit scores on the server", async () => {
    resultId = (await alice.submit({ sessionId: net.sessionId, reason: "manual" })).resultId;
    const r = (await getDoc(doc(alice.db, "examResults", resultId))).data();
    const nCorrect = Math.floor(qs.length / 2);
    assert(r.correct === nCorrect, `correct ${r.correct} != ${nCorrect}`);
    assert(r.incorrect === 3, "incorrect should be 3, got " + r.incorrect);
    assert(r.marksObtained === nCorrect, "NET has no negative marking");
    assert(r.totalQuestions === qs.length && r.unattempted === qs.length - nCorrect - 3, "counts wrong");
    assert(r.scoringVerified === false, "NET marks are unverified");
    assert(r.sections.length >= 2 && r.topics.length > 0, "breakdowns missing");
  });
  await check("submitting twice returns the same result (no duplicates)", async () => {
    const again = await alice.submit({ sessionId: net.sessionId, reason: "manual" });
    assert(again.resultId === resultId, "different result id");
    const n = (await root.collection("examResults").where("sessionId", "==", net.sessionId).get()).size;
    assert(n === 1, "duplicate results: " + n);
  });
  await check("a submitted exam counts in the student's daily activity", async () => {
    const u = (await root.doc("users/" + aliceUid).get()).data();
    const today = (u.activity || {})[new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10)] || {};
    assert(today.tests === 1 && today.questions >= 1 && u.testsCompleted >= 1, JSON.stringify({ today, t: u.testsCompleted }));
  });
  await check("answered exam questions are counted for the quality review", async () => {
    const d = (await root.doc("examResults/" + resultId + "/detail/review").get()).data();
    const answered = d.questions.filter((q) => q.selected);
    assert(answered.length > 0, "nothing answered");
    const st = (await root.doc("examQuestionStats/" + answered[0].id).get()).data();
    assert(st && st.attempts >= 1 && st.examAttempts >= 1, JSON.stringify(st));
  });
  await check("correct exam answers earn XP", async () => {
    const u = (await root.doc("users/" + aliceUid).get()).data();
    const r = (await root.doc("examResults/" + resultId).get()).data();
    assert((u.xp || 0) === r.correct, `xp ${u.xp} vs correct ${r.correct}`);
  });
  await check("answer review is available after submission and has explanations", async () => {
    const rv = (await getDoc(doc(alice.db, "examResults", resultId, "detail", "review"))).data();
    assert(rv.questions.length === qs.length && rv.questions[0].correct && "explanation" in rv.questions[0], "review incomplete");
  });
  await denied("answers are frozen after submission", () =>
    updateDoc(doc(alice.db, "examSessions", net.sessionId), { ["answers." + qs[qs.length - 1].id]: "A" }));
  await denied("another student cannot read the result", () => getDoc(doc(bob.db, "examResults", resultId)));
  await check("admin can read the result", async () => {
    assert((await getDoc(doc(admin.db, "examResults", resultId))).exists(), "admin cannot read");
  });

  console.log("\nFAST sectional paper with negative marking");
  let fast;
  let fs;
  await check("FAST starts in section 1", async () => {
    fast = await alice.start({ profileId: "fast-nu", variantId: "cs-engg", mode: "full" });
    fs = (await getDoc(doc(alice.db, "examSessions", fast.sessionId))).data();
    assert(fs.sectional === true && fs.currentSection === 0 && fs.sections.length >= 2, "not sectional");
  });
  const inSec = (i) => fs.questions.filter((q) => q.sectionIndex === i);
  await check("can answer in the current section", () =>
    updateDoc(doc(alice.db, "examSessions", fast.sessionId), { ["answers." + inSec(0)[0].id]: "A" }));
  await denied("cannot answer a later section early", () =>
    updateDoc(doc(alice.db, "examSessions", fast.sessionId), { ["answers." + inSec(1)[0].id]: "A" }));
  await check("Next Section moves on and gives the next section its full time", async () => {
    const r = await alice.advance({ sessionId: fast.sessionId, fromSection: 0 });
    assert(r.currentSection === 1, "did not advance");
    const mins = (r.sectionEndsAt - r.serverNow) / 60000;
    assert(Math.abs(mins - fs.sections[1].minutes) < 0.1, `section time ${mins} != ${fs.sections[1].minutes}`);
  });
  await denied("cannot go back and change the previous section", () =>
    updateDoc(doc(alice.db, "examSessions", fast.sessionId), { ["answers." + inSec(0)[1].id]: "B" }));
  await check("a stale 'advance from section 1' twice only moves once", async () => {
    await alice.advance({ sessionId: fast.sessionId, fromSection: 1 });
    const r = await alice.advance({ sessionId: fast.sessionId, fromSection: 1 });
    assert(r.currentSection === 2, "moved twice: " + r.currentSection);
  });
  await check("negative marking is applied on submit", async () => {
    const s = (await getDoc(doc(alice.db, "examSessions", fast.sessionId))).data();
    const q = s.questions.find((x) => x.sectionIndex === 2);
    const key = (await root.doc("examAnswerKeys/" + q.id).get()).data().correct;
    const wrong = q.options.find((o) => o.id !== key).id;
    await updateDoc(doc(alice.db, "examSessions", fast.sessionId), { ["answers." + q.id]: wrong });
    const { resultId: rid } = await alice.submit({ sessionId: fast.sessionId, reason: "manual" });
    const r = (await getDoc(doc(alice.db, "examResults", rid))).data();
    const firstKey = (await root.doc("examAnswerKeys/" + inSec(0)[0].id).get()).data().correct;
    const expected = (firstKey === "A" ? 1 : -0.25) - 0.25;
    assert(Math.abs(r.marksObtained - expected) < 1e-9, `marks ${r.marksObtained}, expected ${expected}`);
  });

  console.log("\nTimer expiry (server-side)");
  let ecat;
  await check("ECAT subject test starts with 4 marks per question", async () => {
    ecat = await alice.start({ profileId: "uet-ecat", variantId: "mpc", mode: "subject", sectionId: "physics", count: 5 });
    const s = (await getDoc(doc(alice.db, "examSessions", ecat.sessionId))).data();
    assert(s.questions.length === 5 && s.sections[0].marks === 4, "wrong set");
    assert(Math.abs(s.durationMinutes - 5) < 0.01, "ECAT pace should be 1 min/question, got " + s.durationMinutes);
  });
  await check("(simulate the deadline passing)", async () => {
    const past = Timestamp.fromMillis(Date.now() - 60000);
    await root.doc("examSessions/" + ecat.sessionId).update({ sectionEndsAt: past, endsAt: past });
  });
  await denied("answers are rejected after the deadline", async () => {
    const s = (await getDoc(doc(alice.db, "examSessions", ecat.sessionId))).data();
    await updateDoc(doc(alice.db, "examSessions", ecat.sessionId), { ["answers." + s.questions[0].id]: "A" });
  });
  await check("returning after the deadline auto-submits as a timeout", async () => {
    const r = await alice.sync({ sessionId: ecat.sessionId });
    assert(r.session.status === "submitted" && r.session.submitReason === "timeout", "not finalised: " + r.session.status);
    const res = (await getDoc(doc(alice.db, "examResults", ecat.sessionId))).data();
    assert(res.submitReason === "timeout" && res.maxMarks === 20, "result wrong");
  });

  console.log("\nOther modes and profiles");
  await check("topic test picks only that topic", async () => {
    const t = await alice.start({ profileId: "nust-net", variantId: "engineering", mode: "topic", sectionId: "math", topic: "Integration", count: 10 });
    const s = (await getDoc(doc(alice.db, "examSessions", t.sessionId))).data();
    assert(s.questions.length === 2 && s.questions.every((q) => q.topic === "Integration"), "topic filter failed");
    await alice.submit({ sessionId: t.sessionId });
  });
  await check("MDCAT full paper uses the five PMDC sections in order", async () => {
    const m = await alice.start({ profileId: "pmdc-mdcat", variantId: "2025", mode: "full" });
    const s = (await getDoc(doc(alice.db, "examSessions", m.sessionId))).data();
    assert(s.layout === "omr" && s.requiredQuestions === 180, "wrong MDCAT shape");
    assert(s.sections.map((x) => x.id).join() === "biology,chemistry,physics,english,lr", "sections: " + s.sections.map((x) => x.id));
    await alice.submit({ sessionId: m.sessionId });
  });
  await check("NAT-ICS and COMSATS papers start", async () => {
    for (const [p, v] of [["nts-nat", "ics"], ["comsats-nat", "im"]]) {
      const r = await bob.start({ profileId: p, variantId: v, mode: "full" });
      await bob.submit({ sessionId: r.sessionId });
    }
  });
  await check("CSS and PPSC practice sets start, with scoring marked unverified", async () => {
    for (const p of ["css-practice", "ppsc-practice"]) {
      const r = await bob.start({ profileId: p, variantId: "set30", mode: "full" });
      const { resultId: rid } = await bob.submit({ sessionId: r.sessionId });
      const res = (await getDoc(doc(bob.db, "examResults", rid))).data();
      assert(res.scoringVerified === false, p + " claims verified scoring");
    }
  });
  await check("a disabled profile (GAT) cannot be started", async () => {
    try {
      await bob.start({ profileId: "nts-gat", variantId: "general", mode: "full" });
      throw new Error("started a disabled profile");
    } catch (e) { assert(/failed-precondition/.test(e.code), e.code); }
  });
  await check("bad input is rejected cleanly", async () => {
    try { await bob.start({ profileId: "nust-net", variantId: "engineering", mode: "subject", sectionId: "nope" }); throw new Error("accepted"); } catch (e) {
      assert(/invalid-argument/.test(e.code), e.code);
    }
  });

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
