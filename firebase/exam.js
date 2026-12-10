// Client side of the Exam Simulator.
// Students never read answer keys: sessions, timing and scoring go through the
// Cloud Functions in functions/exam. Admin helpers at the bottom write the
// question bank and keys directly; firestore.rules lets only admins do that.
import {
  collection, doc, getDoc, getDocs, query, where, limit, orderBy,
  updateDoc, setDoc, writeBatch, serverTimestamp, deleteField, arrayUnion,
  waitForPendingWrites,
} from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import app, { db } from "./config";
import { DEFAULT_PROFILES } from "../constants/examProfiles";

const functions = getFunctions(app);
const call = (name) => httpsCallable(functions, name, { timeout: 30000 });
const fnStart = call("examStart");
const fnSync = call("examSync");
const fnAdvance = call("examAdvanceSection");
const fnSubmit = call("examSubmit");

// Turns a Functions error into a message a student can act on.
export function examErrorMessage(e) {
  const code = String(e?.code || "").replace("functions/", "");
  if (code === "unavailable" || code === "deadline-exceeded" || /network/i.test(e?.message || "")) {
    return "You seem to be offline. Your answers are kept on this device; reconnect and try again.";
  }
  if (code === "unauthenticated") return "Please sign in again.";
  if (code === "internal" && !e?.message) return "Something went wrong on our side. Please try again.";
  return e?.message || "Something went wrong. Please try again.";
}

// ── profiles ──

export async function getExamProfiles({ includeDisabled = false } = {}) {
  const snap = await getDocs(collection(db, "examProfiles"));
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return list
    .filter((p) => includeDisabled || p.enabled)
    .sort((a, b) => (a.order || 99) - (b.order || 99));
}

export async function getExamProfile(id) {
  const snap = await getDoc(doc(db, "examProfiles", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// ── sessions ──

export async function startExamSession(params) {
  const res = await fnStart(params);
  return res.data; // { sessionId, serverNow }
}

export async function syncExamSession(sessionId) {
  const res = await fnSync({ sessionId });
  return res.data; // { serverNow, session }
}

export async function advanceExamSection(sessionId, fromSection) {
  const res = await fnAdvance({ sessionId, fromSection });
  return res.data;
}

export async function submitExamSession(sessionId, reason) {
  // Make sure every answer the student gave has reached the server first.
  await Promise.race([waitForPendingWrites(db), new Promise((r) => setTimeout(r, 8000))]);
  const res = await fnSubmit({ sessionId, reason });
  return res.data; // { resultId }
}

// patch: { answers: {qid: "A" | null}, marked: {qid: bool}, visited: {qid: true}, current }
export async function saveExamProgress(sessionId, patch) {
  const data = { updatedAt: serverTimestamp() };
  Object.entries(patch.answers || {}).forEach(([q, v]) => { data["answers." + q] = v == null ? deleteField() : v; });
  Object.entries(patch.marked || {}).forEach(([q, v]) => { data["marked." + q] = v ? true : deleteField(); });
  Object.entries(patch.visited || {}).forEach(([q]) => { data["visited." + q] = true; });
  if (typeof patch.current === "number") data.current = patch.current;
  await updateDoc(doc(db, "examSessions", sessionId), data);
}

export async function getActiveSessions(uid) {
  const snap = await getDocs(query(
    collection(db, "examSessions"),
    where("userId", "==", uid),
    where("status", "==", "active"),
    limit(5)
  ));
  return snap.docs.map((d) => {
    const s = d.data();
    return {
      id: d.id, shortName: s.shortName, variantName: s.variantName, mode: s.mode,
      topic: s.topic, totalQuestions: s.totalQuestions,
      endsAt: s.endsAt?.toMillis?.() || null,
    };
  });
}

// ── results ──

export async function getMyExamResults(uid) {
  const snap = await getDocs(query(collection(db, "examResults"), where("userId", "==", uid), limit(200)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.submittedAt?.toMillis?.() || 0) - (a.submittedAt?.toMillis?.() || 0));
}

export async function getExamResult(id) {
  const snap = await getDoc(doc(db, "examResults", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function getExamReview(id) {
  const snap = await getDoc(doc(db, "examResults", id, "detail", "review"));
  return snap.exists() ? snap.data().questions || [] : [];
}

// ── local backup of answers (survives refresh while offline) ──

const LOCAL_KEY = (id) => "fwf_exam_" + id;

export function readLocalProgress(sessionId) {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LOCAL_KEY(sessionId));
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function writeLocalProgress(sessionId, value) {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.setItem(LOCAL_KEY(sessionId), JSON.stringify(value));
  } catch (e) {
    // storage full or blocked: the server copy is still the source of truth
  }
}

export function clearLocalProgress(sessionId) {
  try {
    if (typeof window !== "undefined" && window.localStorage) window.localStorage.removeItem(LOCAL_KEY(sessionId));
  } catch (e) {
    // ignore
  }
}

// ── admin: profiles ──

// Installs default profiles that are missing. With overwrite, replaces the
// given profile ids with the defaults (admin edits to them are lost).
export async function installDefaultProfiles({ overwriteIds = [] } = {}) {
  const existing = new Set((await getDocs(collection(db, "examProfiles"))).docs.map((d) => d.id));
  const batch = writeBatch(db);
  let n = 0;
  DEFAULT_PROFILES.forEach((p) => {
    if (!existing.has(p.id) || overwriteIds.includes(p.id)) {
      batch.set(doc(db, "examProfiles", p.id), { ...p, updatedAt: serverTimestamp() });
      n += 1;
    }
  });
  if (n) await batch.commit();
  return n;
}

export async function saveExamProfile(profile) {
  const { id, ...rest } = profile;
  await setDoc(doc(db, "examProfiles", id), { ...rest, updatedAt: serverTimestamp() });
}

// ── admin: question bank ──

export async function listExamQuestions({ subject, exam, status, max = 300 } = {}) {
  const parts = [collection(db, "examQuestions")];
  if (subject) parts.push(where("subject", "==", subject));
  if (exam) parts.push(where("exams", "array-contains", exam));
  if (status) parts.push(where("status", "==", status));
  parts.push(limit(max));
  const snap = await getDocs(query(...parts));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
}

export async function getAnswerKey(id) {
  const snap = await getDoc(doc(db, "examAnswerKeys", id));
  return snap.exists() ? snap.data() : null;
}

// Saves a question and its key together. `q` is a validated question
// (see utils/examQuestions.js). Returns the id.
export async function saveExamQuestion(q, id) {
  const ref = id ? doc(db, "examQuestions", id) : doc(collection(db, "examQuestions"));
  const batch = writeBatch(db);
  const { correct, explanation, ...pub } = q;
  batch.set(ref, { ...pub, updatedAt: serverTimestamp(), ...(id ? {} : { createdAt: serverTimestamp() }) }, { merge: true });
  batch.set(doc(db, "examAnswerKeys", ref.id), { correct, explanation: explanation || "", updatedAt: serverTimestamp() });
  await batch.commit();
  await addTopics([q]);
  return ref.id;
}

// Topic list per subject, so students can choose a topic test without being
// able to read the question bank. Kept in examMeta/topics.
export async function addTopics(questions) {
  const bySubject = {};
  questions.forEach((q) => {
    if (q.subject && q.topic) (bySubject[q.subject] = bySubject[q.subject] || new Set()).add(q.topic);
  });
  const data = {};
  Object.entries(bySubject).forEach(([s, set]) => { data[s] = arrayUnion(...Array.from(set)); });
  if (Object.keys(data).length) await setDoc(doc(db, "examMeta", "topics"), data, { merge: true });
}

export async function getTopics() {
  const snap = await getDoc(doc(db, "examMeta", "topics"));
  return snap.exists() ? snap.data() : {};
}

export async function deleteExamQuestion(id) {
  const batch = writeBatch(db);
  batch.delete(doc(db, "examQuestions", id));
  batch.delete(doc(db, "examAnswerKeys", id));
  await batch.commit();
}

// Imports many validated questions. Each question uses two writes; a batch
// holds 500, so 200 questions per batch.
export async function importExamQuestions(questions, onProgress) {
  let done = 0;
  for (let i = 0; i < questions.length; i += 200) {
    const batch = writeBatch(db);
    questions.slice(i, i + 200).forEach((q) => {
      const ref = q.id ? doc(db, "examQuestions", q.id) : doc(collection(db, "examQuestions"));
      const { correct, explanation, id, ...pub } = q;
      batch.set(ref, { ...pub, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
      batch.set(doc(db, "examAnswerKeys", ref.id), { correct, explanation: explanation || "", updatedAt: serverTimestamp() });
    });
    await batch.commit();
    done = Math.min(questions.length, i + 200);
    onProgress?.(done);
  }
  await addTopics(questions);
  return done;
}

export async function setExamQuestionStatus(id, status) {
  await updateDoc(doc(db, "examQuestions", id), { status, updatedAt: serverTimestamp() });
}

// ── admin: statistics ──

export async function getAllExamResults(max = 1000) {
  const snap = await getDocs(query(collection(db, "examResults"), orderBy("submittedAt", "desc"), limit(max)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
