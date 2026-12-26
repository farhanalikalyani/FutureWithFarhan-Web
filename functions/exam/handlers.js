// Exam session handlers. Each takes the caller's uid (already authenticated by
// the callable wrapper in ../index.js) and the request data.
//
// Collections:
//   examProfiles/{id}           exam configuration (admins write, signed-in users read)
//   examQuestions/{id}          question text and options, no answers (admins only)
//   examAnswerKeys/{id}         correct option + explanation (admins only)
//   examSessions/{id}           one attempt; the student may only write answers,
//                               marks and visits, and only before the deadline
//   examResults/{sessionId}     score summary, written only here
//   examResults/{id}/detail/review   per-question review, written only here

const crypto = require("crypto");
const {cachedDocs, clearCache} = require("./cache");
const {list} = require("../lists");
const {FieldValue, Timestamp} = require("firebase-admin/firestore");
const engine = require("./engine");
const {activityPatch, dayKey} = require("./practice");
const {checkDay} = require("../limits");
const {subjectLabel} = require("./subjects");
const {recordStats} = require("./stats");
const {requireAccess, checkAccess} = require("../content");
const {recordProgress, recordMistakes} = require("./learning");

const ACTIVE = "active";
const SUBMITTED = "submitted";

const secureRand = () => crypto.randomInt(0, 2 ** 32) / 2 ** 32;

function fail(code, message, details) {
  const e = new Error(message);
  e.code = code;
  e.details = details;
  return e;
}

function str(v, max = 120) {
  return typeof v === "string" && v.length > 0 && v.length <= max ? v : null;
}

function ms(ts) {
  if (!ts) return null;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  return Number(ts) || null;
}

function sessionTiming(data) {
  return {
    sectional: !!data.sectional,
    sections: data.sections,
    currentSection: data.currentSection || 0,
    sectionEndsAtMs: ms(data.sectionEndsAt),
  };
}

// ── start ────────────────────────────────────────────────────────────

// A past paper that can be taken online. Its document holds the question ids of
// each section, never the answers:
//   online: {profileId, variantId, sections: [{id, ids: [questionId, ...]}]}
async function loadPaper(db, paperId) {
  const [snap] = /^[\w-]{1,60}$/.test(paperId) ? await cachedDocs(db, "pastPapers", [paperId]) : [];
  const online = snap && snap.exists ? snap.get("online") : null;
  if (!online || !Array.isArray(online.sections)) throw fail("not-found", "This paper cannot be taken online.");
  const used = new Set();
  const ids = {};
  online.sections.forEach((s) => {
    ids[s.id] = (s.ids || []).filter((id) => str(id) && !used.has(id) && used.add(id)).slice(0, 300);
  });
  const title = str(snap.get("title"), 200) || "Practice paper";
  return {
    id: paperId, title, profileId: online.profileId, variantId: online.variantId, ids,
    access: snap.get("access") || "free", batches: snap.get("batches") || [],
  };
}

const paperQuestionIds = (paper) => Object.values(paper.ids).flat();

// The instructions page calls this. It returns what that page shows, and gets the
// server ready (paper, exam rules and questions in memory) while the student
// reads. Questions are never sent before the test starts: a student could
// otherwise read the paper with no timer running.
async function prepareExam(db, uid, data) {
  const paper = data && data.paperId ? await loadPaper(db, String(data.paperId)) : null;
  const profileId = str(paper ? paper.profileId : data && data.profileId, 60);
  if (!profileId) throw fail("invalid-argument", "Choose an exam.");
  const [[profileSnap]] = await Promise.all([
    cachedDocs(db, "examProfiles", [profileId]),
    paper ? requireAccess(db, uid, paper) : null,
    paper ? cachedDocs(db, "examQuestions", paperQuestionIds(paper)) : null,
  ]);
  if (!profileSnap.exists || !profileSnap.get("enabled")) throw fail("not-found", "This exam is not available.");
  const profile = profileSnap.data();
  if (!paper) {
    const variant = (profile.variants || []).find((v) => v.id === data.variantId);
    const subjects = new Set(((variant && variant.sections) || []).flatMap((s) => s.subjects || []));
    await Promise.all([...subjects].map((s) => loadPool(db, [s], profileTags(profile))));
  }
  return {
    profile: {...profile, id: profileId},
    paper: paper && {id: paper.id, title: paper.title, profileId, variantId: paper.variantId},
  };
}

const profileTags = (profile) => Array.from(new Set([...(profile.questionTags || []), "ALL"])).slice(0, 10);

async function startExam(db, uid, data, now = Date.now()) {
  const paper = data && data.paperId ? await loadPaper(db, String(data.paperId)) : null;
  const profileId = str(paper ? paper.profileId : data && data.profileId, 60);
  const variantId = str(paper ? paper.variantId : data && data.variantId, 60);
  const mode = paper ? "full" : str(data && data.mode, 20) || "full";
  if (!profileId || !variantId) throw fail("invalid-argument", "Choose an exam and a paper.");
  if (!["full", "subject", "topic"].includes(mode)) throw fail("invalid-argument", "Unknown test mode.");

  // Each trip to the database takes about a quarter of a second, so everything
  // that does not depend on something else is read at the same time.
  const [[profileSnap], open, user] = await Promise.all([
    cachedDocs(db, "examProfiles", [profileId]),
    db.collection("examSessions").where("userId", "==", uid).where("status", "==", ACTIVE).limit(10).get(),
    db.collection("users").doc(uid).get(),
    paper ? cachedDocs(db, "examQuestions", paperQuestionIds(paper)) : null,
  ]);
  if (paper) checkAccess(user, paper);
  if (!profileSnap.exists) throw fail("not-found", "This exam is not available.");
  const profile = profileSnap.data();
  if (!profile.enabled) throw fail("failed-precondition", "This exam is switched off at the moment.");
  const variant = (profile.variants || []).find((v) => v.id === variantId);
  if (!variant || variant.enabled === false) throw fail("not-found", "This paper is not available.");

  // One attempt at a time. Attempts whose time has run out are closed now.
  for (const doc of open.docs) {
    const t = engine.catchUp(sessionTiming(doc.data()), now);
    if (t.expired) {
      await finalise(db, uid, doc.id, "timeout", now);
    } else {
      throw fail("failed-precondition",
          "You already have an exam in progress. Resume it or submit it first.",
          {activeSessionId: doc.id});
    }
  }

  // A finished or expired test counts as one, so this also covers abandoned ones.
  checkDay(user, dayKey(now), "tests");

  let plan;
  try {
    plan = engine.planSections(profile, variant, {
      mode,
      sectionId: str(data.sectionId, 60),
      topic: str(data.topic, 120),
      count: data.count,
    });
  } catch (e) {
    throw fail(e.code || "invalid-argument", e.message);
  }

  const tags = profileTags(profile);
  const live = (d) => d.exists && d.get("status") === "published";
  const readQuestions = (ids) => cachedDocs(db, "examQuestions", ids);
  // A fixed paper: the same questions in the same order for everyone. A question
  // that has been withdrawn since is left out.
  const pickPaper = async () => {
    const docs = (await readQuestions(plan.sections.flatMap((s) => paper.ids[s.id] || []))).filter(live);
    const ok = new Set(docs.map((d) => d.id));
    const picked = plan.sections.map((s) => {
      const ids = (paper.ids[s.id] || []).filter((id) => ok.has(id));
      return {...s, ids, count: ids.length};
    });
    return {timing: engine.finaliseTiming(picked, now), docs};
  };
  const pick = async () => {
    if (paper) return pickPaper();
    const pools = await Promise.all(plan.sections.map((s) => loadPool(db, s.subjects, tags)));
    const picked = engine.pickQuestions(plan.sections, pools, {
      rand: secureRand,
      difficultyMix: mode === "full" ? profile.difficultyMix || null : null,
    });
    const timing = engine.finaliseTiming(picked, now);
    return {timing, docs: await readQuestions(timing.sections.flatMap((s) => s.ids))};
  };
  let {timing, docs} = await pick();
  if (!docs.every(live)) {
    // The remembered lists are out of date: a question was withdrawn. Read them again.
    clearCache();
    ({timing, docs} = await pick());
  }
  if (timing.total === 0) {
    throw fail("failed-precondition",
        "There are no published questions for this paper yet. Try another subject or check back later.");
  }

  const byId = new Map(docs.filter(live).map((d) => [d.id, d.data()]));

  const questions = [];
  const sectionQuestionIds = {};
  const sectional = profile.navigation && profile.navigation.mode === "sectional";
  timing.sections.forEach((s, si) => {
    let list = s.ids.filter((id) => byId.has(id));
    if (profile.shuffleQuestions === false && !paper) list = list.slice().sort();
    list.forEach((id) => {
      const q = byId.get(id);
      let options = (q.options || []).map((o) => ({id: String(o.id), text: String(o.text || "")}));
      if (profile.shuffleOptions) options = engine.shuffle(options, secureRand);
      questions.push({
        id,
        sectionIndex: si,
        subject: q.subject || "",
        topic: q.topic || "",
        difficulty: q.difficulty || "",
        statement: String(q.statement || ""),
        options,
        image: q.image || null,
        sourceType: q.sourceType || "original",
      });
    });
    const key = sectional ? String(si) : "0";
    sectionQuestionIds[key] = (sectionQuestionIds[key] || []).concat(list);
  });

  const sections = timing.sections.map((s) => ({
    id: s.id, name: s.name, count: s.count, required: s.required,
    minutes: s.minutes, marks: s.marks, negative: s.negative,
  }));
  const firstEnd = now + (sectional ? sections[0].minutes : timing.totalMinutes) * engine.MINUTE;
  const endsAt = sectional ? engine.catchUp({sectional, sections, currentSection: 0, sectionEndsAtMs: firstEnd}, now).endsAtMs : firstEnd;

  const ref = db.collection("examSessions").doc();
  const session = {
    userId: uid,
    status: ACTIVE,
    profileId,
    variantId,
    exam: profile.exam || "",
    profileName: profile.name || "",
    shortName: profile.shortName || profile.name || "",
    variantName: paper ? paper.title : variant.name || "",
    paperId: paper ? paper.id : null,
    layout: profile.layout || "cbt",
    officialFormat: profile.officialFormat || "",
    navigation: profile.navigation || {mode: "free"},
    scoringVerified: !!profile.scoringVerified,
    profileVersion: profile.version || "",
    mode,
    sectionId: plan.sections.length === 1 && mode !== "full" ? plan.sections[0].id : null,
    topic: mode === "topic" ? plan.sections[0].topic : null,
    sectional: !!sectional,
    sections,
    totalQuestions: questions.length,
    requiredQuestions: timing.required,
    shortened: timing.shortened,
    durationMinutes: timing.totalMinutes,
    questions,
    sectionQuestionIds,
    currentSection: 0,
    startedAt: Timestamp.fromMillis(now),
    sectionEndsAt: Timestamp.fromMillis(firstEnd),
    endsAt: Timestamp.fromMillis(endsAt),
    answers: {},
    marked: {},
    visited: {},
    current: 0,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };
  await ref.create(session);
  // The whole session goes back, so the exam opens without a second call.
  return {sessionId: ref.id, serverNow: now, session: {...publicSession(ref.id, session), createdAt: now, updatedAt: now}};
}

async function loadPool(db, subjects, tags) {
  const seen = new Map();
  for (const subject of subjects || []) {
    const found = await list(db, "questions", `pool|${subject}|${tags.join()}`, async () => (await db.collection("examQuestions")
        .where("subject", "==", subject)
        .where("status", "==", "published")
        .where("exams", "array-contains-any", tags)
        .select("topic", "difficulty")
        .get()).docs.map((d) => ({id: d.id, topic: d.get("topic"), difficulty: d.get("difficulty")})));
    found.forEach((q) => seen.set(q.id, q));
  }
  return Array.from(seen.values());
}

// ── sync (load / resume) ─────────────────────────────────────────────

async function syncExam(db, uid, data, now = Date.now()) {
  const sessionId = str(data && data.sessionId, 60);
  if (!sessionId) throw fail("invalid-argument", "Missing exam id.");
  const ref = db.collection("examSessions").doc(sessionId);

  const outcome = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.get("userId") !== uid) throw fail("not-found", "Exam not found.");
    const s = snap.data();
    if (s.status !== ACTIVE) return {finalise: false, data: s};
    const t = engine.catchUp(sessionTiming(s), now);
    if (t.finalisable) return {finalise: true};
    if (t.currentSection !== (s.currentSection || 0)) {
      const patch = {
        currentSection: t.currentSection,
        sectionEndsAt: Timestamp.fromMillis(t.sectionEndsAtMs),
        endsAt: Timestamp.fromMillis(t.endsAtMs),
      };
      tx.update(ref, patch);
      return {finalise: false, data: {...s, ...patch}};
    }
    return {finalise: false, data: s};
  });

  if (outcome.finalise) {
    await finalise(db, uid, sessionId, "timeout", now);
    const fresh = await ref.get();
    return {serverNow: now, session: publicSession(sessionId, fresh.data())};
  }
  return {serverNow: now, session: publicSession(sessionId, outcome.data)};
}

function publicSession(id, s) {
  return {
    id,
    ...s,
    startedAt: ms(s.startedAt),
    endsAt: ms(s.endsAt),
    sectionEndsAt: ms(s.sectionEndsAt),
    submittedAt: ms(s.submittedAt),
    createdAt: ms(s.createdAt),
    updatedAt: ms(s.updatedAt),
  };
}

// ── leave a section (sectional papers) ───────────────────────────────

async function advanceSection(db, uid, data, now = Date.now()) {
  const sessionId = str(data && data.sessionId, 60);
  const from = Number(data && data.fromSection);
  if (!sessionId || !Number.isInteger(from)) throw fail("invalid-argument", "Missing section.");
  const ref = db.collection("examSessions").doc(sessionId);
  const result = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.get("userId") !== uid) throw fail("not-found", "Exam not found.");
    const s = snap.data();
    if (s.status !== ACTIVE) return {status: s.status};
    const t = engine.advance(sessionTiming(s), from, now);
    if (t.finalisable) return {finalise: true};
    tx.update(ref, {
      currentSection: t.currentSection,
      sectionEndsAt: Timestamp.fromMillis(t.sectionEndsAtMs),
      endsAt: Timestamp.fromMillis(t.endsAtMs),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return {
      status: ACTIVE,
      currentSection: t.currentSection,
      sectionEndsAt: t.sectionEndsAtMs,
      endsAt: t.endsAtMs,
      expired: t.expired,
    };
  });
  if (result.finalise) {
    await finalise(db, uid, sessionId, "timeout", now);
    return {serverNow: now, status: SUBMITTED};
  }
  return {serverNow: now, ...result};
}

// ── submit ───────────────────────────────────────────────────────────

async function submitExam(db, uid, data, now = Date.now()) {
  const sessionId = str(data && data.sessionId, 60);
  if (!sessionId) throw fail("invalid-argument", "Missing exam id.");
  const reason = data && data.reason === "timeout" ? "timeout" : "manual";
  const resultId = await finalise(db, uid, sessionId, reason, now);
  return {resultId, serverNow: now};
}

// Scores and closes a session exactly once. Safe to call repeatedly: a second
// call returns the existing result id.
async function finalise(db, uid, sessionId, reason, now) {
  const ref = db.collection("examSessions").doc(sessionId);
  const resultRef = db.collection("examResults").doc(sessionId);
  let scored = null;
  let scoredTopics = null;
  const id = await db.runTransaction(async (tx) => {
    scored = null;
    scoredTopics = null;
    const snap = await tx.get(ref);
    if (!snap.exists || snap.get("userId") !== uid) throw fail("not-found", "Exam not found.");
    const s = snap.data();
    if (s.status === SUBMITTED) return s.resultId || sessionId;

    const keyRefs = s.questions.map((q) => db.collection("examAnswerKeys").doc(q.id));
    const keySnaps = keyRefs.length ? await tx.getAll(...keyRefs) : [];
    const keys = {};
    keySnaps.forEach((k) => {
      if (k.exists) keys[k.id] = {correct: String(k.get("correct")), explanation: k.get("explanation") || ""};
    });

    const {summary, review} = engine.score(s, keys);
    scored = review;
    scoredTopics = summary.topics || [];
    const startedAt = ms(s.startedAt);
    const endsAt = ms(s.endsAt);
    const finishedAt = Math.min(now, endsAt);
    const timeUsedSec = Math.max(0, Math.round((finishedAt - startedAt) / 1000));

    tx.set(resultRef, {
      userId: uid,
      sessionId,
      profileId: s.profileId,
      variantId: s.variantId,
      exam: s.exam,
      profileName: s.profileName,
      shortName: s.shortName,
      variantName: s.variantName,
      paperId: s.paperId || null,
      layout: s.layout,
      mode: s.mode,
      sectionId: s.sectionId || null,
      topic: s.topic || null,
      scoringVerified: !!s.scoringVerified,
      shortened: !!s.shortened,
      requiredQuestions: s.requiredQuestions || summary.totalQuestions,
      durationMinutes: s.durationMinutes,
      timeUsedSec,
      submitReason: reason,
      startedAt: s.startedAt,
      submittedAt: Timestamp.fromMillis(now),
      createdAt: FieldValue.serverTimestamp(),
      ...summary,
    });
    tx.set(resultRef.collection("detail").doc("review"), {userId: uid, questions: review});

    // Count the test in the student's daily activity (dashboard progress).
    const bySubject = {};
    (summary.topics || []).forEach((t) => {
      const label = subjectLabel(t.subject);
      const v = bySubject[label] || (bySubject[label] = {answered: 0, correct: 0});
      v.answered += t.attempted || 0;
      v.correct += t.correct || 0;
    });
    tx.set(db.collection("users").doc(uid), {
      ...activityPatch(bySubject, now, {tests: FieldValue.increment(1)}),
      testsCompleted: FieldValue.increment(1),
    }, {merge: true});
    tx.update(ref, {
      status: SUBMITTED,
      submittedAt: Timestamp.fromMillis(now),
      submitReason: reason,
      resultId: sessionId,
      updatedAt: FieldValue.serverTimestamp(),
    });
    return sessionId;
  });
  // Only the call that actually scored the exam records question statistics.
  if (scored) {
    await Promise.all([
      recordStats(db, scored.map((r) => ({id: r.id, selected: r.selected, correct: r.correct})), "exam"),
      recordProgress(db, uid, scoredTopics.map((t) => ({
        subject: t.subject, topic: t.topic, attempts: t.attempted, correct: t.correct,
      })), now),
      recordMistakes(db, uid, scored, "exam", now, id),
    ]);
  }
  return id;
}

module.exports = {prepareExam, startExam, syncExam, advanceSection, submitExam, finalise, publicSession};
