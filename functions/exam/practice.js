// MCQ practice and the one-time move of the old "mcqs" bank.
//
// Practice uses the same bank as the Exam Simulator (examQuestions, with the
// answers in examAnswerKeys). Students never read either collection: they get
// questions without answers from practiceList and learn an answer only by
// submitting their choice to practiceCheck.
//
// A question with usage "exam" is kept out of practice, so its answer is never
// revealed before an exam is submitted.

const {list, markChanged} = require("../lists");
const {FieldValue, Timestamp} = require("firebase-admin/firestore");
const {subjectKey, categoryTags, subjectLabel} = require("./subjects");
const {recordStats} = require("./stats");
const {checkDay} = require("../limits");
const {recordProgress, recordMistakes} = require("./learning");

const LETTERS = ["A", "B", "C", "D", "E", "F"];
// Most questions one practice list can hold. Each one costs a database read when
// the list has to be built again (lists.js), so this only guards against a runaway bank.
const PRACTICE_MAX = 2000;
// Questions sent in one reply, so nobody can take the whole bank in one request.
const PAGE = 30;
const PRACTICE_TAGS = ["ALL", "NET", "ECAT", "MDCAT", "NAT", "GAT", "FAST", "COMSATS", "CSS", "PPSC", "FPSC"];

function fail(code, message, details) {
  const e = new Error(message);
  e.code = code;
  e.details = details;
  return e;
}

// Calendar day in Pakistan (UTC+5), matching the app's activity keys.
function dayKey(nowMs) {
  return new Date(nowMs + 5 * 3600 * 1000).toISOString().slice(0, 10);
}

// Firestore map keys must not contain . ~ * / [ ] (same rule as utils/activityLog.js).
function cleanLabel(s) {
  const t = String(s || "Other").replace(/[.~*/[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
  return t || "Other";
}

// Adds answered/correct counts to users/{uid}.activity for today, the same
// shape the app's dashboard already reads. bySubject: {label: {answered, correct}}.
// Each correct answer also earns 1 XP.
function activityPatch(bySubject, nowMs, extra = {}) {
  let answered = 0;
  let correct = 0;
  const subjects = {};
  Object.entries(bySubject).forEach(([label, v]) => {
    if (!v.answered) return;
    answered += v.answered;
    correct += v.correct;
    subjects[cleanLabel(label)] = {answered: FieldValue.increment(v.answered), correct: FieldValue.increment(v.correct)};
  });
  const day = {questions: FieldValue.increment(answered), correct: FieldValue.increment(correct), ...extra};
  if (answered > 0) day.subjects = subjects;
  const patch = {activity: {[dayKey(nowMs)]: day}};
  if (correct > 0) patch.xp = FieldValue.increment(correct);
  return patch;
}

function publicQuestion(id, q) {
  return {
    id,
    statement: String(q.statement || ""),
    options: (q.options || []).map((o) => ({id: String(o.id), text: String(o.text || "")})),
    subject: q.subject || "",
    subjectLabel: subjectLabel(q.subject),
    topic: q.topic || "General",
    difficulty: q.difficulty || "",
    exams: q.exams || [],
    image: q.image || null,
    sourceType: q.sourceType || "original",
    source: q.source || "",
    createdAt: q.createdAt && q.createdAt.toMillis ? q.createdAt.toMillis() : 0,
  };
}

// ── practiceList ─────────────────────────────────────────────────────

async function practiceList(db, uid, data) {
  const tag = data && data.tag ? String(data.tag).toUpperCase() : null;
  const subject = data && data.subject ? String(data.subject) : null;
  if (tag && !PRACTICE_TAGS.includes(tag)) throw fail("invalid-argument", "Unknown exam.");
  if (subject && !/^[a-z-]{2,30}$/.test(subject)) throw fail("invalid-argument", "Unknown subject.");

  let q = db.collection("examQuestions").where("status", "==", "published");
  // Always filtered by tag: questions that belong only to the fixed full-length
  // tests carry just the tag "SERIES", and must not be read for practice.
  q = q.where("exams", "array-contains-any", !tag ? PRACTICE_TAGS : tag === "ALL" ? ["ALL"] : [tag, "ALL"]);
  if (subject) q = q.where("subject", "==", subject);
  const questions = await list(db, "questions", `practice|${tag}|${subject}`, async () => (await q.limit(PRACTICE_MAX).get()).docs
      .filter((d) => d.get("usage") !== "exam")
      .map((d) => publicQuestion(d.id, d.data()))
      .sort((a, b) => b.createdAt - a.createdAt));

  const label = data && data.label ? String(data.label).slice(0, 60) : null;
  const search = String((data && data.search) || "").trim().toLowerCase().slice(0, 80);
  const from = Math.max(0, Math.floor(Number(data && data.from)) || 0);
  const match = questions.filter((m) => (!label || m.subjectLabel === label) &&
    (!search || [m.statement, m.subjectLabel, m.topic].some((t) => String(t).toLowerCase().includes(search))));
  return {
    questions: match.slice(from, from + PAGE), total: match.length,
    next: from + PAGE < match.length ? from + PAGE : null,
    subjects: Array.from(new Set(questions.map((m) => m.subjectLabel).filter(Boolean))),
  };
}

// ── practiceCheck ────────────────────────────────────────────────────

async function practiceCheck(db, uid, data, now = Date.now()) {
  const id = data && typeof data.id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(data.id) ? data.id : null;
  const answer = data && typeof data.answer === "string" ? data.answer.toUpperCase() : null;
  if (!id || !answer || !LETTERS.includes(answer)) throw fail("invalid-argument", "Choose an option.");

  const [[qSnap, kSnap, user], open] = await Promise.all([
    db.getAll(
        db.collection("examQuestions").doc(id),
        db.collection("examAnswerKeys").doc(id),
        db.collection("users").doc(uid),
    ),
    db.collection("examSessions").where("userId", "==", uid).where("status", "==", "active")
        .select("endsAt", "sectionQuestionIds").limit(10).get(),
  ]);
  checkDay(user, dayKey(now), "questions");
  if (!qSnap.exists || qSnap.get("status") !== "published" || qSnap.get("usage") === "exam") {
    throw fail("not-found", "This question is not available.");
  }
  // Many questions are used in both practice and tests. Never give the answer to
  // one that is in the student's own running test.
  const inTest = open.docs.some((s) => now < s.get("endsAt").toMillis() &&
    Object.values(s.get("sectionQuestionIds") || {}).some((ids) => ids.includes(id)));
  if (inTest) throw fail("failed-precondition", "This question is in your running test. Submit the test first.");
  if (!kSnap.exists) throw fail("failed-precondition", "This question has no answer key yet.");

  const correctOption = String(kSnap.get("correct"));
  const correct = answer === correctOption;
  const label = subjectLabel(qSnap.get("subject"));
  await db.doc("users/" + uid).set(
      activityPatch({[label]: {answered: 1, correct: correct ? 1 : 0}}, now), {merge: true});
  const explanation = kSnap.get("explanation") || "";
  await Promise.all([
    recordStats(db, [{id, selected: answer, correct: correctOption}], "practice"),
    recordProgress(db, uid, [{subject: qSnap.get("subject"), topic: qSnap.get("topic"), attempts: 1, correct: correct ? 1 : 0}], now),
    recordMistakes(db, uid, [{
      id, statement: qSnap.get("statement"), options: qSnap.get("options"), image: qSnap.get("image"),
      subject: qSnap.get("subject"), topic: qSnap.get("topic"), selected: answer, correct: correctOption, explanation,
    }], "practice", now),
  ]);
  return {correct, correctOption, explanation: kSnap.get("explanation") || ""};
}

// ── migrateLegacyMcqs (admins) ───────────────────────────────────────

async function requireAdmin(db, uid) {
  const u = await db.doc("users/" + uid).get();
  if (!u.exists || u.get("isAdmin") !== true) throw fail("permission-denied", "Only admins can do this.");
}

// Converts one old mcqs document. Returns {question, key, problems} or {skip}.
function convertLegacy(m) {
  if (!("correctAnswer" in m)) return {skip: "already moved"};
  const statement = String(m.question || "").trim();
  const options = (Array.isArray(m.options) ? m.options : [])
      .map((t) => String(t == null ? "" : t).trim())
      .slice(0, LETTERS.length)
      .map((text, i) => ({id: LETTERS[i], text}));
  const idx = Number(m.correctAnswer);
  if (!statement) return {skip: "no question text"};
  if (options.length < 2 || options.some((o) => !o.text)) return {skip: "fewer than 2 options or a blank option"};
  if (!Number.isInteger(idx) || idx < 0 || idx >= options.length) return {skip: "correct answer is not one of the options"};

  const problems = [];
  let subject = subjectKey(m.subject);
  if (!subject) {
    problems.push("Subject \"" + String(m.subject || "") + "\" was not recognised; check it.");
    subject = "general-knowledge";
  }
  const difficulty = ["easy", "medium", "hard"].includes(String(m.difficulty || "").toLowerCase()) ?
    String(m.difficulty).toLowerCase() : "medium";
  return {
    question: {
      statement,
      options,
      subject,
      topic: String(m.topic || "").trim() || "General",
      difficulty,
      exams: categoryTags(m.category),
      image: typeof m.image === "string" && /^https:\/\//.test(m.image) ? m.image : null,
      source: "FWF question bank",
      sourceType: "original",
      // Always a draft: nothing goes live until a reviewer verifies it.
      status: "draft",
      reviewNotes: problems,
      legacy: {category: m.category || "", subject: m.subject || ""},
    },
    key: {correct: LETTERS[idx], explanation: String(m.explanation || "")},
  };
}

// Moves up to 200 old MCQs per call. Each one keeps its id, so existing
// bookmarks still point at it. The old document loses its answer and
// explanation, so nothing readable holds the key afterwards.
async function migrateLegacyMcqs(db, uid, data, now = Date.now()) {
  await requireAdmin(db, uid);
  const after = data && typeof data.after === "string" ? data.after : null;
  let q = db.collection("mcqs").orderBy("__name__").limit(200);
  if (after) q = q.startAfter(after);
  const snap = await q.get();

  const out = {checked: snap.size, moved: 0, flagged: 0, alreadyMoved: 0, skipped: [], next: null};
  const topics = {};
  let batch = db.batch();
  let writes = 0;
  for (const doc of snap.docs) {
    const r = convertLegacy(doc.data());
    if (r.skip === "already moved") {
      out.alreadyMoved += 1;
      continue;
    }
    if (r.skip) {
      out.skipped.push({id: doc.id, reason: r.skip, preview: String(doc.get("question") || "").slice(0, 80)});
      continue;
    }
    const created = doc.get("createdAt") instanceof Timestamp ? doc.get("createdAt") : FieldValue.serverTimestamp();
    batch.set(db.collection("examQuestions").doc(doc.id), {
      ...r.question, createdAt: created, updatedAt: FieldValue.serverTimestamp(), migratedAt: Timestamp.fromMillis(now),
    });
    batch.set(db.collection("examAnswerKeys").doc(doc.id), r.key);
    batch.update(doc.ref, {
      correctAnswer: FieldValue.delete(),
      explanation: FieldValue.delete(),
      migratedTo: "examQuestions/" + doc.id,
      migratedAt: Timestamp.fromMillis(now),
    });
    writes += 3;
    out.moved += 1;
    if (r.question.reviewNotes.length) out.flagged += 1;
    (topics[r.question.subject] = topics[r.question.subject] || new Set()).add(r.question.topic);
    if (writes >= 450) {
      await batch.commit();
      batch = db.batch();
      writes = 0;
    }
  }
  if (writes) await batch.commit();
  if (out.moved) await markChanged(db, "questions");
  const topicData = {};
  Object.entries(topics).forEach(([s, set]) => {
    topicData[s] = FieldValue.arrayUnion(...set);
  });
  if (Object.keys(topicData).length) await db.doc("examMeta/topics").set(topicData, {merge: true});
  if (snap.size === 200) out.next = snap.docs[snap.size - 1].id;
  return out;
}

module.exports = {
  practiceList, practiceCheck, migrateLegacyMcqs, convertLegacy, activityPatch, dayKey, PRACTICE_TAGS,
};
