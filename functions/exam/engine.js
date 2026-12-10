// Exam engine: pure functions with no Firebase dependency, so they can be unit-tested.
// The Cloud Functions in ./handlers.js call these with data read from Firestore.

const MINUTE = 60 * 1000;

// Writes that reach Firestore this long after a deadline are still accepted
// (see firestore.rules), so the server waits the same amount before it
// finalises an expired session on its own.
const GRACE_MS = 5000;

const MAX_TOPIC_QUESTIONS = 100;

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

function totalOf(sections) {
  return sections.reduce((n, s) => n + (Number(s.count) || 0), 0);
}

// Works out which sections an attempt has, before looking at the question bank.
// mode: "full" | "subject" | "topic"
// Returns sections with: id, name, subjects, required (wanted count), minutes,
// marks, negative. Throws an Error with .code on bad input.
function planSections(profile, variant, opts) {
  const mode = opts.mode || "full";
  const sectional = profile.navigation && profile.navigation.mode === "sectional";
  const base = (variant.sections || []).filter((s) => Number(s.count) > 0);
  if (!base.length) throw codeError("failed-precondition", "This paper has no sections.");
  const fullTotal = totalOf(base);
  const duration = Number(variant.durationMinutes) || 0;
  if (duration <= 0) throw codeError("failed-precondition", "This paper has no duration set.");

  const marksOf = (s) => Number(s.marks != null ? s.marks : profile.marksPerQuestion != null ? profile.marksPerQuestion : 1);
  const negOf = (s) => Number(s.negative != null ? s.negative : profile.negativeMarks || 0);
  // Minutes a section gets in the full paper. Sectional papers set it per section;
  // otherwise the paper's time is shared in proportion to question counts.
  const fullMinutes = (s) =>
    sectional && Number(s.minutes) > 0 ? Number(s.minutes) : (duration * Number(s.count)) / fullTotal;

  const shape = (s, required) => ({
    id: s.id,
    name: s.name,
    subjects: s.subjects || [],
    required,
    minutes: (fullMinutes(s) * required) / Number(s.count),
    marks: marksOf(s),
    negative: negOf(s),
  });

  if (mode === "full") {
    return {mode, sections: base.map((s) => shape(s, Number(s.count))), durationMinutes: duration};
  }

  const target = base.find((s) => s.id === opts.sectionId);
  if (!target) throw codeError("invalid-argument", "Choose a subject from this paper.");

  if (mode === "subject") {
    const want = clampCount(opts.count, Number(target.count), Number(target.count));
    const one = shape(target, want);
    return {mode, sections: [one], durationMinutes: one.minutes};
  }

  if (mode === "topic") {
    if (!opts.topic || typeof opts.topic !== "string") {
      throw codeError("invalid-argument", "Choose a topic.");
    }
    const want = clampCount(opts.count, 20, MAX_TOPIC_QUESTIONS);
    const one = {...shape(target, want), topic: opts.topic, name: target.name + ": " + opts.topic};
    return {mode, sections: [one], durationMinutes: one.minutes};
  }

  throw codeError("invalid-argument", "Unknown test mode.");
}

function clampCount(value, fallback, max) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.max(1, Math.min(n, max));
}

// Picks questions for each planned section from candidate pools.
// pools: array (same order as sections) of [{ id, topic, difficulty }]
// A question id is used at most once per attempt.
// Returns sections with `ids` filled and `count` = how many were found.
function pickQuestions(sections, pools, opts) {
  const rand = opts.rand || Math.random;
  const mix = opts.difficultyMix || null;
  const used = new Set();
  return sections.map((section, i) => {
    let pool = (pools[i] || []).filter((q) => !used.has(q.id));
    if (section.topic) {
      const t = section.topic.toLowerCase();
      pool = pool.filter((q) => String(q.topic || "").toLowerCase() === t);
    }
    pool = shuffle(pool, rand);
    const want = section.required;
    let picked = [];
    if (mix) {
      for (const level of Object.keys(mix)) {
        const n = Math.round(want * Number(mix[level]));
        picked = picked.concat(pool.filter((q) => q.difficulty === level).slice(0, n));
      }
      picked = picked.slice(0, want);
      const taken = new Set(picked.map((q) => q.id));
      for (const q of pool) {
        if (picked.length >= want) break;
        if (!taken.has(q.id)) picked.push(q);
      }
      picked = shuffle(picked, rand);
    } else {
      picked = pool.slice(0, want);
    }
    picked.forEach((q) => used.add(q.id));
    return {...section, ids: picked.map((q) => q.id), count: picked.length};
  });
}

// Final timing for an attempt. If the bank had fewer questions than the paper
// needs, the time shrinks in the same proportion, so the pace stays realistic.
function finaliseTiming(picked, nowMs) {
  const sections = picked
      .filter((s) => s.count > 0)
      .map((s) => ({...s, minutes: Math.max(1, round1((s.minutes * s.count) / s.required))}));
  const required = picked.reduce((n, s) => n + s.required, 0);
  const total = sections.reduce((n, s) => n + s.count, 0);
  const totalMinutes = round1(sections.reduce((n, s) => n + s.minutes, 0));
  return {
    sections,
    required,
    total,
    shortened: total < required,
    totalMinutes,
    startedAtMs: nowMs,
  };
}

// Moves a sectional session forward through any sections whose time has run
// out. Pure: returns the new values, does not mutate.
// session: { sectional, sections: [{minutes}], currentSection, sectionEndsAtMs }
// Papers with free navigation have one timing window for the whole paper
// (currentSection stays 0 and sectionEndsAtMs is the paper's end).
function catchUp(session, nowMs) {
  if (!session.sectional) {
    const end = session.sectionEndsAtMs;
    return {
      currentSection: 0,
      sectionEndsAtMs: end,
      endsAtMs: end,
      expired: nowMs >= end,
      finalisable: nowMs >= end + GRACE_MS,
    };
  }
  let current = session.currentSection;
  let endsAt = session.sectionEndsAtMs;
  const last = session.sections.length - 1;
  while (current < last && nowMs >= endsAt) {
    current += 1;
    endsAt += session.sections[current].minutes * MINUTE;
  }
  return {
    currentSection: current,
    sectionEndsAtMs: endsAt,
    endsAtMs: overallEnd(session.sections, current, endsAt),
    expired: current === last && nowMs >= endsAt,
    finalisable: current === last && nowMs >= endsAt + GRACE_MS,
  };
}

// Leaves the current section early (sectional papers only). The next section
// gets its full time from now, as in the FAST guide.
function advance(session, fromSection, nowMs) {
  const caught = catchUp(session, nowMs);
  const last = session.sections.length - 1;
  if (!session.sectional || caught.currentSection !== fromSection || fromSection >= last) {
    return caught;
  }
  const current = fromSection + 1;
  const endsAt = nowMs + session.sections[current].minutes * MINUTE;
  return {
    currentSection: current,
    sectionEndsAtMs: endsAt,
    endsAtMs: overallEnd(session.sections, current, endsAt),
    expired: false,
    finalisable: false,
  };
}

function overallEnd(sections, current, sectionEndsAtMs) {
  let end = sectionEndsAtMs;
  for (let i = current + 1; i < sections.length; i++) end += sections[i].minutes * MINUTE;
  return end;
}

// Scores a session against answer keys. Never trusts anything but the stored
// answers and the keys.
// session: { sections, questions: [{id, sectionIndex, subject, topic, difficulty}], answers }
// keys: { [questionId]: { correct, explanation } }
function score(session, keys) {
  const answers = session.answers || {};
  const sectionStats = session.sections.map((s) => ({
    id: s.id, name: s.name, total: 0, attempted: 0, correct: 0, incorrect: 0,
    marks: 0, max: 0, marksPerQuestion: s.marks, negative: s.negative,
  }));
  const topics = {};
  const difficulty = {};
  const review = [];
  let unscorable = 0;

  for (const q of session.questions) {
    const s = sectionStats[q.sectionIndex];
    const sec = session.sections[q.sectionIndex];
    const key = keys[q.id];
    const validIds = new Set((q.options || []).map((o) => o.id));
    const raw = answers[q.id];
    const selected = typeof raw === "string" && validIds.has(raw) ? raw : null;

    if (!key || !validIds.has(key.correct)) {
      unscorable += 1;
      review.push(reviewRow(q, selected, null, key, "unscorable"));
      continue;
    }

    s.total += 1;
    s.max += sec.marks;
    const tKey = (q.subject || "") + "|" + (q.topic || "General");
    const t = topics[tKey] || (topics[tKey] = {subject: q.subject || "", topic: q.topic || "General", total: 0, attempted: 0, correct: 0});
    const d = difficulty[q.difficulty || "unknown"] || (difficulty[q.difficulty || "unknown"] = {total: 0, attempted: 0, correct: 0});
    t.total += 1;
    d.total += 1;

    let outcome = "unattempted";
    if (selected) {
      s.attempted += 1;
      t.attempted += 1;
      d.attempted += 1;
      if (selected === key.correct) {
        outcome = "correct";
        s.correct += 1;
        t.correct += 1;
        d.correct += 1;
        s.marks += sec.marks;
      } else {
        outcome = "incorrect";
        s.incorrect += 1;
        s.marks -= sec.negative * sec.marks;
      }
    }
    review.push(reviewRow(q, selected, key.correct, key, outcome));
  }

  const sum = (f) => sectionStats.reduce((n, s) => n + s[f], 0);
  const total = sum("total");
  const attempted = sum("attempted");
  const correct = sum("correct");
  const marks = round2(sum("marks"));
  const max = round2(sum("max"));
  sectionStats.forEach((s) => {
    s.marks = round2(s.marks);
    s.max = round2(s.max);
  });

  const topicList = Object.values(topics);
  const areas = topicList
      .filter((t) => t.total >= 2)
      .map((t) => ({...t, accuracy: t.correct / t.total}));
  const weakAreas = areas.filter((t) => t.accuracy < 0.5).sort((a, b) => a.accuracy - b.accuracy).slice(0, 6);
  const strongAreas = areas.filter((t) => t.accuracy >= 0.75).sort((a, b) => b.accuracy - a.accuracy).slice(0, 6);

  return {
    summary: {
      totalQuestions: total,
      attempted,
      unattempted: total - attempted,
      correct,
      incorrect: attempted - correct,
      marksObtained: marks,
      maxMarks: max,
      percentage: max > 0 ? round1((Math.max(marks, -max) / max) * 100) : 0,
      accuracy: attempted > 0 ? round1((correct / attempted) * 100) : 0,
      unscorable,
      sections: sectionStats,
      topics: topicList,
      difficulty,
      weakAreas,
      strongAreas,
    },
    review,
  };
}

function reviewRow(q, selected, correct, key, outcome) {
  return {
    id: q.id,
    sectionIndex: q.sectionIndex,
    subject: q.subject || "",
    topic: q.topic || "",
    difficulty: q.difficulty || "",
    statement: q.statement,
    image: q.image || null,
    options: q.options,
    selected,
    correct,
    explanation: (key && key.explanation) || "",
    outcome,
  };
}

function codeError(code, message) {
  const e = new Error(message);
  e.code = code;
  return e;
}

module.exports = {
  MINUTE,
  GRACE_MS,
  planSections,
  pickQuestions,
  finaliseTiming,
  catchUp,
  advance,
  score,
  shuffle,
  codeError,
};
