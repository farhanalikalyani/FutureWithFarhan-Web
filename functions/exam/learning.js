// Per-student learning records, written only by Cloud Functions.
//
// users/{uid}/mistakes/{questionId}
//   A question the student got wrong in practice or in a submitted exam, with
//   the right answer and explanation (the student has already been shown both).
//   resolved turns true when they later answer it correctly.
//
// users/{uid}/progress/topics
//   {topics: {key: {subject, topic, attempts, correct, lastAt}}} across practice
//   and exams. Powers weak-topic detection, recommendations and the planner.

const {FieldValue, Timestamp} = require("firebase-admin/firestore");

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function fail(code, message) {
  const e = new Error(message);
  e.code = code;
  return e;
}

// Map keys must not contain . ~ * / [ ] (Firestore field path rules).
function clean(s, max) {
  return String(s || "").replace(/[.~*/[\]`]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function topicKey(subject, topic) {
  return (clean(subject, 40) || "other") + "__" + (clean(topic, 60) || "General");
}

// rows: [{subject, topic, attempts, correct}]
function progressPatch(rows, nowMs) {
  const topics = {};
  rows.forEach((r) => {
    if (!r || !r.attempts) return;
    const k = topicKey(r.subject, r.topic);
    const t = topics[k] || (topics[k] = {
      subject: clean(r.subject, 40) || "other",
      topic: clean(r.topic, 60) || "General",
      attempts: 0,
      correct: 0,
    });
    t.attempts += r.attempts;
    t.correct += r.correct || 0;
  });
  const out = {};
  Object.entries(topics).forEach(([k, t]) => {
    out[k] = {
      subject: t.subject,
      topic: t.topic,
      attempts: FieldValue.increment(t.attempts),
      correct: FieldValue.increment(t.correct),
      lastAt: Timestamp.fromMillis(nowMs),
    };
  });
  return Object.keys(out).length ? {topics: out, updatedAt: FieldValue.serverTimestamp()} : null;
}

async function recordProgress(db, uid, rows, nowMs) {
  const patch = progressPatch(rows, nowMs);
  if (!patch) return;
  try {
    await db.doc(`users/${uid}/progress/topics`).set(patch, {merge: true});
  } catch (e) {
    console.warn("Topic progress not saved", e.message);
  }
}

// items: [{id, statement, options, image, subject, topic, selected, correct, explanation}]
// Wrong answers are added to the notebook; right answers resolve an existing entry.
async function recordMistakes(db, uid, items, source, nowMs, resultId) {
  const valid = items.filter((q) => q && q.id && LETTERS.includes(q.selected) && q.correct);
  if (!valid.length) return;
  const col = db.collection(`users/${uid}/mistakes`);
  try {
    const right = valid.filter((q) => q.selected === q.correct);
    const wrong = valid.filter((q) => q.selected !== q.correct);
    const existing = right.length ? await db.getAll(...right.map((q) => col.doc(q.id))) : [];
    const writes = [];
    existing.forEach((snap) => {
      if (snap.exists && !snap.get("resolved")) {
        writes.push((b) => b.update(snap.ref, {resolved: true, resolvedAt: Timestamp.fromMillis(nowMs)}));
      }
    });
    wrong.forEach((q) => {
      writes.push((b) => b.set(col.doc(q.id), {
        questionId: q.id,
        statement: String(q.statement || "").slice(0, 4000),
        options: (q.options || []).map((o) => ({id: String(o.id), text: String(o.text || "").slice(0, 1000)})),
        image: q.image || null,
        subject: q.subject || "",
        topic: q.topic || "General",
        chosen: q.selected,
        correct: q.correct,
        explanation: String(q.explanation || "").slice(0, 4000),
        source,
        resultId: resultId || null,
        wrongCount: FieldValue.increment(1),
        lastWrongAt: Timestamp.fromMillis(nowMs),
        resolved: false,
        resolvedAt: null,
      }, {merge: true}));
    });
    for (let i = 0; i < writes.length; i += 400) {
      const batch = db.batch();
      writes.slice(i, i + 400).forEach((w) => w(batch));
      await batch.commit();
    }
  } catch (e) {
    console.warn("Mistakes not saved", e.message);
  }
}

function dayKey(nowMs) {
  return new Date(nowMs + 5 * 3600 * 1000).toISOString().slice(0, 10);
}

// Re-trying a question from the mistake notebook. Checked against the answer
// key; counts as a review in today's activity (for daily missions), not as XP.
async function reviewMistake(db, uid, data, now = Date.now()) {
  const id = data && typeof data.id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(data.id) ? data.id : null;
  const answer = data && typeof data.answer === "string" ? data.answer.toUpperCase() : null;
  if (!id || !LETTERS.includes(answer)) throw fail("invalid-argument", "Choose an option.");
  const ref = db.doc(`users/${uid}/mistakes/${id}`);
  const [mSnap, kSnap] = await db.getAll(ref, db.doc(`examAnswerKeys/${id}`));
  if (!mSnap.exists) throw fail("not-found", "This question is not in your notebook.");
  const correctOption = kSnap.exists ? String(kSnap.get("correct")) : String(mSnap.get("correct"));
  const correct = answer === correctOption;
  const batch = db.batch();
  batch.update(ref, {
    reviews: FieldValue.increment(1),
    lastReviewAt: Timestamp.fromMillis(now),
    lastReviewCorrect: correct,
    correct: correctOption,
    ...(correct ? {resolved: true, resolvedAt: Timestamp.fromMillis(now)} : {}),
  });
  batch.set(db.doc(`users/${uid}`), {activity: {[dayKey(now)]: {reviews: FieldValue.increment(1)}}}, {merge: true});
  await batch.commit();
  return {correct, correctOption, explanation: (kSnap.exists && kSnap.get("explanation")) || mSnap.get("explanation") || ""};
}

module.exports = {topicKey, progressPatch, recordProgress, recordMistakes, reviewMistake};
