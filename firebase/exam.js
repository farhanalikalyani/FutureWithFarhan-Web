// Client side of the Exam Simulator.
// Students never read answer keys: sessions, timing and scoring go through the
// exam server (functions/exam). Admin helpers at the bottom write the
// question bank and keys directly; firestore.rules lets only admins do that.
import {
  collection, doc, getDoc, getDocs, query, where, limit, orderBy,
  updateDoc, setDoc, writeBatch, serverTimestamp, deleteField, arrayUnion,
  waitForPendingWrites, documentId, deleteDoc,
} from "firebase/firestore";
import { db, auth } from "./config";
import * as read from "./read";
import { serverCall } from "./server";
import { markInBatch } from "./listChanges";
import { DEFAULT_PROFILES } from "../constants/examProfiles";
import { LIVE_ONLY_FIELDS } from "../utils/examProfileValidate";

const fnPrepare = serverCall("examPrepare");
const fnStart = serverCall("examStart");
const fnSync = serverCall("examSync");
const fnAdvance = serverCall("examAdvanceSection");
const fnSubmit = serverCall("examSubmit");
const fnPracticeList = serverCall("practiceList");
const fnPracticeCheck = serverCall("practiceCheck");
const fnMigrate = serverCall("migrateLegacyMcqs", 120000);

// Turns a Functions error into a message a student can act on.
export function examErrorMessage(e) {
  const code = String(e?.code || "").replace("functions/", "");
  if (code === "unavailable" || code === "deadline-exceeded" || /network/i.test(e?.message || "")) {
    return "You seem to be offline. Your answers are kept on this device; reconnect and try again.";
  }
  // Straight from the database: the free daily limit is used up.
  if (e?.code === "resource-exhausted") return "FWF is very busy right now. Please try again later.";
  if (code === "unauthenticated") return "Please sign in again.";
  if (code === "internal" && !e?.message) return "Something went wrong on our side. Please try again.";
  return e?.message || "Something went wrong. Please try again.";
}

// ── profiles ──

export async function getExamProfiles({ includeDisabled = false } = {}) {
  // The admin screen saves profiles back, so it must use the full client.
  const snap = await (includeDisabled
    ? getDocs(collection(db, "examProfiles"))
    : read.getDocs(read.collection(read.rdb, "examProfiles")));
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return list
    .filter((p) => includeDisabled || p.enabled)
    .sort((a, b) => (a.order || 99) - (b.order || 99));
}

// ── sessions ──

// For the instructions page: { profile, paper }. It also gets the server ready,
// so pressing Start is quick.
export async function prepareExam(params) {
  return (await fnPrepare(params)).data;
}

// The session that was just started, kept in memory for the exam room to pick up
// once. A refresh always goes back to the server.
let started = null;

export async function startExamSession(params) {
  const { sessionId, serverNow, session } = (await fnStart(params)).data;
  started = session ? { sessionId, serverNow, session, at: performance.now() } : null;
  return { sessionId };
}

export async function syncExamSession(sessionId) {
  const s = started;
  started = null;
  if (s && s.sessionId === sessionId) {
    const waited = performance.now() - s.at;
    if (waited < 10000) return { serverNow: s.serverNow + waited, session: s.session };
  }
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
  const snap = await read.getDocs(read.query(
    read.collection(read.rdb, "examSessions"),
    read.where("userId", "==", uid),
    read.where("status", "==", "active"),
    read.limit(5)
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

// ── MCQ practice (same bank; answers are checked on the server) ──

// One page of questions. tag: an exam tag such as "MDCAT" (null for all); label: a
// subject name or null. Returns { questions, total, next, subjects }.
export async function getPracticeQuestions({ tag = null, label = null, search = "", from = 0 } = {}) {
  return (await fnPracticeList({ tag, label, search, from })).data;
}

// Returns { correct, correctOption, explanation }.
export async function checkPracticeAnswer(id, answer) {
  return (await fnPracticeCheck({ id, answer })).data;
}

// Admin: moves the old "mcqs" bank, 200 at a time. onProgress gets running totals.
export async function migrateLegacyMcqs(onProgress) {
  const total = { checked: 0, moved: 0, flagged: 0, alreadyMoved: 0, skipped: [] };
  let after = null;
  do {
    const r = (await fnMigrate({ after })).data;
    total.checked += r.checked;
    total.moved += r.moved;
    total.flagged += r.flagged;
    total.alreadyMoved += r.alreadyMoved;
    total.skipped.push(...r.skipped);
    if (onProgress) onProgress({ ...total });
    after = r.next;
  } while (after);
  return total;
}

// Admin: how many old MCQs still hold their answer in the readable bank.
export async function countLegacyMcqs() {
  const snap = await getDocs(query(collection(db, "mcqs"), limit(2000)));
  const waiting = snap.docs.filter((d) => d.get("correctAnswer") !== undefined).length;
  return { total: snap.size, waiting };
}

// ── results ──

// One history for Results and Home: server-scored Exam Simulator results,
// then older tests from the previous Tests screen. Those were scored in the
// browser, so they are marked unverified.
export async function loadTestHistory(uid) {
  const [verified, legacy] = await Promise.all([
    getMyExamResults(uid).catch(() => []),
    read.getDocs(read.query(read.collection(read.rdb, "testResults"), read.where("userId", "==", uid), read.limit(300)))
      .then((snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      .catch(() => []),
  ]);
  const fromExam = verified.map((r) => ({
    id: r.id,
    verified: true,
    examName: r.shortName && r.variantName ? `${r.shortName}: ${r.variantName}` : (r.profileName || "Exam"),
    mode: r.mode,
    // Percentage of marks when the official scheme is known. Otherwise the share
    // of all questions answered correctly (accuracy would flatter skipped papers).
    score: Math.max(0, Math.round(r.scoringVerified
      ? r.percentage
      : (r.totalQuestions ? (100 * (r.correct || 0)) / r.totalQuestions : 0)) || 0),
    scoreLabel: r.scoringVerified ? "Score" : "Questions correct (official marking not verified)",
    total: r.totalQuestions || 0,
    correct: r.correct || 0,
    wrong: r.incorrect || 0,
    skipped: r.unattempted || 0,
    createdAt: r.submittedAt,
    route: `/exam-result?id=${r.id}`,
  }));
  const fromLegacy = legacy.map((r) => ({
    ...r,
    verified: false,
    score: Number(r.score) || 0,
    scoreLabel: "Score",
    route: null,
  }));
  const ms = (t) => (t?.toMillis ? t.toMillis() : 0);
  return [...fromExam, ...fromLegacy].sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
}

export async function getMyExamResults(uid) {
  const snap = await read.getDocs(read.query(read.collection(read.rdb, "examResults"), read.where("userId", "==", uid), read.limit(200)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.submittedAt?.toMillis?.() || 0) - (a.submittedAt?.toMillis?.() || 0));
}

export async function getExamResult(id) {
  const snap = await read.getDoc(read.doc(read.rdb, "examResults", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function getExamReview(id) {
  const snap = await read.getDoc(read.doc(read.rdb, "examResults", id, "detail", "review"));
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

// Switching a live profile on or off is an operational switch, not a content
// change, so it does not go through review.
export async function setExamProfileEnabled(id, enabled) {
  await updateDoc(doc(db, "examProfiles", id), { enabled: !!enabled, updatedAt: serverTimestamp() });
}

// ── admin: profile revisions (examProfileDrafts) ──

function profileContent(p) {
  const out = { ...p };
  LIVE_ONLY_FIELDS.forEach((k) => { delete out[k]; });
  delete out.id;
  return out;
}

export async function getProfileDrafts() {
  const snap = await getDocs(collection(db, "examProfileDrafts"));
  const out = {};
  snap.docs.forEach((d) => { out[d.id] = { id: d.id, ...d.data() }; });
  return out;
}

// Saves a revision. Any edit of a verified revision sends it back to review.
export async function saveProfileDraft(profile, previous) {
  const prev = (previous && previous.workflow) || {};
  const status = prev.status === "verified" || prev.status === "review" ? "review" : "draft";
  await setDoc(doc(db, "examProfileDrafts", profile.id), {
    ...profileContent(profile),
    workflow: {
      status,
      baseRevision: prev.baseRevision ?? (previous && previous.revision) ?? null,
      history: [...(prev.history || []), historyEntry(previous && previous.workflow ? "edited" : "created", status)].slice(-30),
      updatedBy: actor(),
    },
    updatedAt: serverTimestamp(),
  });
}

export async function setProfileDraftStatus(id, status, note) {
  const ref = doc(db, "examProfileDrafts", id);
  const patch = {
    "workflow.status": status,
    "workflow.history": arrayUnion(historyEntry("status", status, note)),
    updatedAt: serverTimestamp(),
  };
  if (status === "verified") {
    patch["workflow.verifiedBy"] = actor();
    patch["workflow.verifiedAt"] = new Date().toISOString();
    patch["workflow.verifyNote"] = String(note || "").slice(0, 300);
  } else {
    patch["workflow.verifiedBy"] = deleteField();
    patch["workflow.verifiedAt"] = deleteField();
    patch["workflow.verifyNote"] = deleteField();
  }
  await updateDoc(ref, patch);
}

export async function discardProfileDraft(id) {
  await deleteDoc(doc(db, "examProfileDrafts", id));
}

// Replaces the live profile with a verified revision. Attempts already running
// keep the rules they started with. A new profile starts switched off.
export async function publishProfileDraft(id) {
  const [dSnap, lSnap] = await Promise.all([getDoc(doc(db, "examProfileDrafts", id)), getDoc(doc(db, "examProfiles", id))]);
  if (!dSnap.exists()) throw new Error("This revision no longer exists.");
  const d = dSnap.data();
  if (d.workflow?.status !== "verified") throw new Error("Only a verified revision can be published.");
  const live = lSnap.exists() ? lSnap.data() : null;
  const batch = writeBatch(db);
  batch.set(doc(db, "examProfiles", id), {
    ...profileContent(d),
    enabled: live ? !!live.enabled : false,
    revision: ((live && live.revision) || 0) + 1,
    publishedAt: serverTimestamp(),
    publishedBy: actor(),
    verifiedBy: d.workflow.verifiedBy || null,
    verifiedAt: d.workflow.verifiedAt || null,
    verifyNote: d.workflow.verifyNote || "",
    workflow: { history: [...(d.workflow.history || []), historyEntry("status", "published")].slice(-30) },
    updatedAt: serverTimestamp(),
  });
  batch.delete(doc(db, "examProfileDrafts", id));
  await batch.commit();
}

// ── admin: question bank ──

export async function listExamQuestions({ subject, exam, status, max = 500 } = {}) {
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
// Who did it, for the review history.
function actor() {
  const u = auth.currentUser;
  return { uid: u ? u.uid : "", name: (u && (u.displayName || u.email)) || "admin" };
}

function historyEntry(action, status, note) {
  const a = actor();
  return { action, status, by: a.uid, byName: a.name, at: new Date().toISOString(), ...(note ? { note: String(note).slice(0, 300) } : {}) };
}

// Saving an edit sends the question back for review: an earlier verification
// was of the old text, so it no longer counts.
export async function saveExamQuestion(q, id) {
  const ref = id ? doc(db, "examQuestions", id) : doc(collection(db, "examQuestions"));
  const batch = writeBatch(db);
  const { correct, explanation, ...pub } = q;
  batch.set(ref, {
    ...pub,
    updatedAt: serverTimestamp(),
    updatedBy: actor(),
    verifiedAt: deleteField(),
    verifiedBy: deleteField(),
    history: arrayUnion(historyEntry(id ? "edited" : "created", pub.status)),
    ...(id ? {} : { createdAt: serverTimestamp(), createdBy: actor() }),
  }, { merge: true });
  batch.set(doc(db, "examAnswerKeys", ref.id), { correct, explanation: explanation || "", updatedAt: serverTimestamp() });
  markInBatch(batch, "questions");
  await batch.commit();
  return ref.id;
}

// Topic list per subject, so students can choose a topic test without being
// able to read the question bank. Kept in examMeta/topics. Filled in when
// questions are published, so a topic never appears before it has any.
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
  const snap = await read.getDoc(read.doc(read.rdb, "examMeta", "topics"));
  return snap.exists() ? snap.data() : {};
}

export async function deleteExamQuestion(id) {
  const batch = writeBatch(db);
  batch.delete(doc(db, "examQuestions", id));
  batch.delete(doc(db, "examAnswerKeys", id));
  markInBatch(batch, "questions");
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
      batch.set(ref, {
        ...pub,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: actor(),
        verifiedAt: deleteField(),
        verifiedBy: deleteField(),
        history: arrayUnion(historyEntry("imported", pub.status)),
      }, { merge: true });
      batch.set(doc(db, "examAnswerKeys", ref.id), { correct, explanation: explanation || "", updatedAt: serverTimestamp() });
    });
    markInBatch(batch, "questions");
    await batch.commit();
    done = Math.min(questions.length, i + 200);
    onProgress?.(done);
  }
  return done;
}

// One step of the review workflow: draft -> review -> verified -> published.
// Verifying records who checked it; going back before "verified" removes that.
function statusPatch(status, note) {
  const patch = { status, updatedAt: serverTimestamp(), history: arrayUnion(historyEntry("status", status, note)) };
  if (status === "verified") {
    patch.verifiedAt = serverTimestamp();
    patch.verifiedBy = actor();
  }
  if (status === "draft" || status === "review") {
    patch.verifiedAt = deleteField();
    patch.verifiedBy = deleteField();
  }
  if (status === "published") {
    patch.publishedAt = serverTimestamp();
    patch.publishedBy = actor();
  }
  return patch;
}

export async function setExamQuestionsStatus(questions, status, note) {
  for (let i = 0; i < questions.length; i += 400) {
    const batch = writeBatch(db);
    questions.slice(i, i + 400).forEach((q) => batch.update(doc(db, "examQuestions", q.id), statusPatch(status, note)));
    markInBatch(batch, "questions");
    await batch.commit();
  }
  if (status === "published") await addTopics(questions);
}

// Sends a question back to draft with the reason. The reason blocks
// verification until someone edits the question.
export async function rejectExamQuestion(id, reason) {
  const batch = writeBatch(db);
  batch.update(doc(db, "examQuestions", id), { ...statusPatch("draft", "Rejected: " + reason), reviewNotes: [reason] });
  markInBatch(batch, "questions");
  await batch.commit();
}

// One question as stored now, to refresh a list without reading all of it.
export async function getExamQuestion(id) {
  const snap = await getDoc(doc(db, "examQuestions", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// Reads documents by id, 30 at a time (the limit for an "in" query).
async function getByIds(col, ids) {
  const out = {};
  const list = Array.from(new Set(ids));
  for (let i = 0; i < list.length; i += 30) {
    const snap = await getDocs(query(collection(db, col), where(documentId(), "in", list.slice(i, i + 30))));
    snap.docs.forEach((d) => { out[d.id] = d.data(); });
  }
  return out;
}

export const getAnswerKeys = (ids) => getByIds("examAnswerKeys", ids);
export const getQuestionStats = (ids) => getByIds("examQuestionStats", ids);

// ── admin: statistics ──

export async function getAllExamResults(max = 1000) {
  const snap = await getDocs(query(collection(db, "examResults"), orderBy("submittedAt", "desc"), limit(max)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
