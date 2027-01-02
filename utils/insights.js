// Learning insights built only from the student's own, server-written records:
//   activity   users/{uid}.activity[YYYY-MM-DD] = {questions, correct, tests, reviews, opens, subjects}
//   topics     users/{uid}/progress/topics (attempts and correct answers per topic)
//   mistakes   users/{uid}/mistakes (unresolved questions they got wrong)
//   results    examResults (server-scored tests)
// Nothing here invents data: when there is not enough to say something, it says so.
// Pure functions with no imports, so they can be tested with plain Node.

const DAY = 24 * 3600 * 1000;
const pad = (n) => String(n).padStart(2, "0");
// The day the server files activity under: the calendar day in Pakistan (UTC+5),
// whatever the clock of the student's device says (functions/exam/practice.js).
export const activityDay = (d = new Date()) => new Date(d.getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10);

export const ymdOf = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const ms = (t) => (t && t.toMillis ? t.toMillis() : t instanceof Date ? t.getTime() : typeof t === "number" ? t : 0);

// ── topics ──

export function topicList(progressDoc) {
  const t = (progressDoc && progressDoc.topics) || {};
  return Object.entries(t).map(([key, v]) => ({
    key,
    subject: v.subject || "",
    topic: v.topic || "General",
    attempts: Number(v.attempts) || 0,
    correct: Number(v.correct) || 0,
    accuracy: v.attempts ? (Number(v.correct) || 0) / v.attempts : 0,
    lastAt: ms(v.lastAt),
  }));
}

// Topics answered at least minAttempts times with accuracy below the threshold,
// weakest first. Fewer attempts are not enough evidence to call a topic weak.
export function weakTopics(list, { minAttempts = 5, threshold = 0.6, max = 5 } = {}) {
  return list
    .filter((t) => t.attempts >= minAttempts && t.accuracy < threshold)
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts)
    .slice(0, max);
}

export function strongTopics(list, { minAttempts = 5, threshold = 0.8, max = 5 } = {}) {
  return list
    .filter((t) => t.attempts >= minAttempts && t.accuracy >= threshold)
    .sort((a, b) => b.accuracy - a.accuracy || b.attempts - a.attempts)
    .slice(0, max);
}

// ── weekly report ──

function sumDays(activity, endDate, days) {
  const out = { questions: 0, correct: 0, tests: 0, reviews: 0, opens: 0, activeDays: 0, subjects: {} };
  for (let i = 0; i < days; i++) {
    const d = new Date(endDate.getTime() - i * DAY);
    const a = (activity || {})[activityDay(d)];
    if (!a) continue;
    const q = Number(a.questions) || 0;
    out.questions += q;
    out.correct += Number(a.correct) || 0;
    out.tests += Number(a.tests) || 0;
    out.reviews += Number(a.reviews) || 0;
    out.opens += Number(a.opens) || 0;
    if (q || a.tests || a.reviews || a.opens) out.activeDays += 1;
    Object.entries(a.subjects || {}).forEach(([label, s]) => {
      const t = out.subjects[label] || (out.subjects[label] = { answered: 0, correct: 0 });
      t.answered += Number(s.answered) || 0;
      t.correct += Number(s.correct) || 0;
    });
  }
  out.accuracy = out.questions ? out.correct / out.questions : null;
  return out;
}

// This week (the last 7 days including today) against the 7 days before.
export function weeklyReport(activity, now = new Date()) {
  const week = sumDays(activity, now, 7);
  const prev = sumDays(activity, new Date(now.getTime() - 7 * DAY), 7);
  const subjects = Object.entries(week.subjects)
    .filter(([, s]) => s.answered >= 5)
    .map(([label, s]) => ({ label, answered: s.answered, accuracy: s.correct / s.answered }))
    .sort((a, b) => b.accuracy - a.accuracy);
  return {
    week,
    prev,
    best: subjects[0] || null,
    weakest: subjects.length > 1 ? subjects[subjects.length - 1] : null,
    change: prev.questions ? (week.questions - prev.questions) / prev.questions : null,
    empty: !week.questions && !week.tests && !week.reviews && !week.opens,
  };
}

// Accuracy in each of the last `count` weeks, oldest first. The last one is the
// same seven days as "This week".
export function weeklyAccuracy(activity, now = new Date(), count = 4) {
  return Array.from({ length: count }, (_, i) => {
    const ago = count - 1 - i;
    const { questions, accuracy } = sumDays(activity, new Date(now.getTime() - ago * 7 * DAY), 7);
    return { label: ago === 0 ? "This week" : ago === 1 ? "Last week" : `${ago} weeks ago`, questions, accuracy };
  });
}

// The one thing Home suggests. subjects: the ones in the student's exam, so a
// weak topic from another exam is not suggested (empty: every subject counts).
export function nextStep(topics, { subjects = [], subjectLabel = (x) => x } = {}) {
  const mine = subjects.length ? topics.filter((t) => subjects.includes(t.subject)) : topics;
  if (!topics.some((t) => t.attempts > 0)) {
    return { title: "Answer your first 10 questions", reason: "Your weak topics will show up here as you practise.", action: "Start practising", route: "/mcqs", first: true };
  }
  const w = weakTopics(mine, { max: 1 })[0];
  if (!w) return null;
  const label = subjectLabel(w.subject);
  return {
    title: `Practise ${label}`, reason: `Your weakest topic so far is ${w.topic}: ${w.correct} of ${w.attempts} correct.`,
    action: `Practise ${label}`, route: `/mcqs?subject=${encodeURIComponent(label)}`,
  };
}

// ── mocks ──

export function daysSinceLastMock(results, now = new Date()) {
  const last = (results || []).filter((r) => r.verified !== false && (r.mode || "full") === "full").map((r) => ms(r.createdAt || r.submittedAt)).filter(Boolean);
  if (!last.length) return null;
  return Math.floor((now.getTime() - Math.max(...last)) / DAY);
}

// Trends per paper from server-scored results (newest first in, oldest first out).
export function mockAnalytics(examResults) {
  const groups = {};
  (examResults || []).forEach((r) => {
    if (!r.totalQuestions) return;
    const key = (r.profileId || "") + "|" + (r.variantId || "") + "|" + (r.mode || "full");
    const g = groups[key] || (groups[key] = {
      key,
      name: (r.shortName || r.profileName || "Exam") + (r.variantName ? ": " + r.variantName : "") + (r.mode && r.mode !== "full" ? " (" + r.mode + " test)" : ""),
      scoringVerified: !!r.scoringVerified,
      points: [],
    });
    const score = r.scoringVerified ? r.percentage : (100 * (r.correct || 0)) / r.totalQuestions;
    g.points.push({
      id: r.id,
      at: ms(r.submittedAt),
      score: Math.round(score * 10) / 10,
      accuracy: r.accuracy || 0,
      attempted: r.attempted || 0,
      total: r.totalQuestions,
      secPerQuestion: r.attempted ? Math.round((r.timeUsedSec || 0) / r.attempted) : null,
    });
  });
  return Object.values(groups).map((g) => {
    const pts = g.points.sort((a, b) => a.at - b.at);
    const scores = pts.map((p) => p.score);
    return {
      ...g,
      points: pts,
      attempts: pts.length,
      best: Math.max(...scores),
      latest: scores[scores.length - 1],
      average: Math.round((scores.reduce((n, s) => n + s, 0) / scores.length) * 10) / 10,
      trend: pts.length >= 2 ? Math.round((scores[scores.length - 1] - scores[0]) * 10) / 10 : null,
      completion: Math.round((100 * pts.reduce((n, p) => n + p.attempted, 0)) / pts.reduce((n, p) => n + p.total, 0)),
    };
  }).sort((a, b) => b.points[b.points.length - 1].at - a.points[a.points.length - 1].at);
}

// ── missions and recommendations ──

// Up to four missions for today, each measured from today's server-written activity.
// subjectLabel turns a subject key into the label used in activity.subjects.
export function dailyMissions({ today, dailyGoal = 20, weak = [], unresolved = 0, lastMockDays = null, subjectLabel = (s) => s }) {
  const t = today || {};
  const out = [];
  out.push({
    id: "goal", title: `Answer ${dailyGoal} questions`, value: Number(t.questions) || 0, target: dailyGoal, route: "/mcqs",
  });
  if (unresolved > 0) {
    const target = Math.min(5, unresolved);
    out.push({
      id: "mistakes", title: `Re-try ${target} question${target > 1 ? "s" : ""} from your mistake notebook`,
      value: Number(t.reviews) || 0, target, route: "/mistakes",
    });
  }
  if (weak.length) {
    const w = weak[0];
    const label = subjectLabel(w.subject);
    out.push({
      id: "weak", title: `Answer 10 ${label} questions`,
      detail: `Your weakest topic is ${w.topic}: ${w.correct} of ${w.attempts} correct.`,
      value: Number(t.subjects && t.subjects[label] && t.subjects[label].answered) || 0, target: 10,
      route: `/mcqs?subject=${encodeURIComponent(label)}`,
    });
  }
  if (lastMockDays == null || lastMockDays >= 7) {
    out.push({
      id: "mock", title: "Take a mock test",
      detail: lastMockDays == null ? "You have not taken a mock test yet." : `Your last one was ${lastMockDays} days ago.`,
      value: Number(t.tests) || 0, target: 1, route: "/mocktests",
    });
  }
  return out.map((m) => ({ ...m, done: m.value >= m.target }));
}

export function recommendations({ weak = [], unresolved = 0, lastMockDays = null, report = null, subjectLabel = (s) => s }) {
  const out = [];
  weak.slice(0, 3).forEach((w) => out.push({
    id: "weak-" + w.key,
    title: `Revise ${w.topic} (${subjectLabel(w.subject)})`,
    reason: `${w.correct} of ${w.attempts} answers correct (${Math.round(w.accuracy * 100)}%).`,
    action: `Practise ${subjectLabel(w.subject)}`,
    route: `/mcqs?subject=${encodeURIComponent(subjectLabel(w.subject))}`,
  }));
  if (unresolved > 0) out.push({
    id: "mistakes", title: "Clear your mistake notebook",
    reason: `${unresolved} question${unresolved > 1 ? "s" : ""} you got wrong ${unresolved > 1 ? "are" : "is"} waiting for a second try.`,
    action: "Open notebook", route: "/mistakes",
  });
  if (lastMockDays == null) out.push({
    id: "mock", title: "Take your first mock test", reason: "A full paper shows your timing and which sections need work.",
    action: "Choose a test", route: "/mocktests",
  });
  else if (lastMockDays >= 7) out.push({
    id: "mock", title: "Take a mock test", reason: `Your last mock was ${lastMockDays} days ago.`,
    action: "Choose a test", route: "/mocktests",
  });
  if (report && !report.empty && report.week.activeDays < 4) out.push({
    id: "consistency", title: "Study a little every day",
    reason: `You studied on ${report.week.activeDays} of the last 7 days. Short daily practice beats long gaps.`,
    action: "Practise now", route: "/mcqs",
  });
  return out;
}

// ── study plan ──

// A 7-day plan from the student's own goal, exam date, weak topics, notebook and
// last mock. Rules: more mocks as the exam gets close; most practice time goes to
// weak topics; a few notebook re-tries every day; the day before the exam is light.
export function weeklyPlan({ now = new Date(), examDate = null, examName = "", dailyGoal = 20, weak = [], unresolved = 0, lastMockDays = null, subjectLabel = (s) => s }) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const exam = examDate ? new Date(examDate + "T00:00:00") : null;
  const daysToExam = exam && !Number.isNaN(exam.getTime()) ? Math.round((exam - start) / DAY) : null;
  let mockDays;
  if (daysToExam != null && daysToExam <= 14) mockDays = [0, 2, 4, 6];
  else if (daysToExam != null && daysToExam <= 45) mockDays = [2, 5];
  else mockDays = [5];
  if (lastMockDays == null || lastMockDays >= 7) mockDays = [0, ...mockDays.filter((d) => d > 1)];

  const days = [];
  let unresolvedLeft = unresolved;
  let practiceDay = 0; // weak topics rotate over practice days, so mock days never skip one
  for (let i = 0; i < 7; i++) {
    const date = new Date(start.getTime() + i * DAY);
    const items = [];
    if (daysToExam != null && i === daysToExam) {
      items.push({ type: "exam", text: `${examName || "Your exam"} today. Good luck!` });
      days.push({ date: ymdOf(date), items });
      continue;
    }
    if (daysToExam != null && i > daysToExam) break;
    const dayBefore = daysToExam != null && i === daysToExam - 1;
    const mock = !dayBefore && mockDays.includes(i);
    if (dayBefore) {
      items.push({ type: "rest", text: "Light revision only: go over your notes and notebook, and sleep early." });
    } else if (mock) {
      items.push({ type: "mock", text: "Take a full mock test, then read the answer review.", route: "/mocktests" });
    } else {
      const focus = weak.length ? weak[practiceDay++ % weak.length] : null;
      const focusN = focus ? Math.round(dailyGoal * 0.6) : 0;
      if (focus) {
        items.push({
          type: "weak",
          text: `${focusN} ${subjectLabel(focus.subject)} questions, focusing on ${focus.topic}.`,
          route: `/mcqs?subject=${encodeURIComponent(subjectLabel(focus.subject))}`,
        });
      }
      items.push({ type: "mixed", text: `${dailyGoal - focusN} mixed practice questions.`, route: "/mcqs" });
    }
    if (unresolvedLeft > 0 && !dayBefore) {
      const n = Math.min(5, unresolvedLeft);
      unresolvedLeft -= n;
      items.push({ type: "mistakes", text: `Re-try ${n} question${n > 1 ? "s" : ""} from your mistake notebook.`, route: "/mistakes" });
    }
    days.push({ date: ymdOf(date), items });
  }
  const basis = [
    daysToExam != null ? `${examName || "Your exam"} is in ${daysToExam} day${daysToExam === 1 ? "" : "s"}.` : "No exam date set: add one in Exam dates to plan around it.",
    `Daily goal: ${dailyGoal} questions.`,
    weak.length ? `Weak topics: ${weak.map((w) => w.topic).join(", ")}.` : "No weak topics yet: answer at least 5 questions in a topic to find out.",
    unresolved ? `${unresolved} question(s) in your mistake notebook.` : "Mistake notebook is clear.",
  ];
  return { days, basis, daysToExam };
}

// ── scholarships ──

// eligibility: {level, marks, province, field, needBased}
// s: scholarship with optional structured criteria levels[], minMarks, provinces[],
// fields[], needBased, deadline (YYYY-MM-DD for automatic closing).
export function matchScholarship(s, e, now = new Date()) {
  const reasons = [];
  let hardFail = false;
  let known = 0;
  let unknown = 0;
  const check = (applies, ok, yes, no, missing) => {
    if (!applies) return;
    known += 1;
    if (ok === null) { unknown += 1; reasons.push({ ok: null, text: missing }); return; }
    if (ok) reasons.push({ ok: true, text: yes });
    else { hardFail = true; reasons.push({ ok: false, text: no }); }
  };
  const ee = e || {};
  const has = (v) => v !== undefined && v !== null && v !== "";
  const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);

  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(s.deadline || "") ? new Date(s.deadline + "T23:59:59") : null;
  if (deadline && deadline < now) return { status: "closed", reasons: [{ ok: false, text: `The deadline (${s.deadline}) has passed.` }] };

  const levels = list(s.levels);
  check(levels.length > 0, has(ee.level) ? levels.includes(ee.level) : null,
    `Open to your level (${ee.level}).`, `For ${levels.join(", ")} students only.`, `For ${levels.join(", ")}: add your level to check.`);
  const minMarks = Number(s.minMarks);
  check(minMarks > 0, has(ee.marks) ? Number(ee.marks) >= minMarks : null,
    `Your marks (${ee.marks}%) meet the ${minMarks}% minimum.`, `Needs at least ${minMarks}%; you have ${ee.marks}%.`, `Needs at least ${minMarks}%: add your marks to check.`);
  const provinces = list(s.provinces);
  check(provinces.length > 0, has(ee.province) ? provinces.includes(ee.province) : null,
    `Open to students from ${ee.province}.`, `Only for ${provinces.join(", ")}.`, `Only for ${provinces.join(", ")}: add your province to check.`);
  const fields = list(s.fields);
  check(fields.length > 0, has(ee.field) ? fields.includes(ee.field) : null,
    `Covers your field (${ee.field}).`, `Only for ${fields.join(", ")}.`, `Only for ${fields.join(", ")}: add your field to check.`);
  check(s.needBased === true, has(ee.needBased) ? ee.needBased === true : null,
    "Need-based, and you said you need financial support.", "Need-based: for students who need financial support.", "Need-based: tell us if you need financial support.");

  let status;
  if (hardFail) status = "no";
  else if (known === 0) status = "check";
  else if (unknown > 0) status = "partial";
  else status = "match";
  if (status === "check") reasons.push({ ok: null, text: "Eligibility is not broken down for matching yet: read the criteria." });
  if (!deadline && s.deadline) reasons.push({ ok: null, text: `Deadline: ${s.deadline}. Confirm it on the official page.` });
  return { status, reasons };
}

// ── verified information (universities, scholarships) ──

// An item counts as verified when an admin recorded an official source and the
// date it was checked. Older than a year is shown as needing a re-check.
export function verification(item, now = new Date()) {
  const checked = /^\d{4}-\d{2}-\d{2}$/.test((item && item.checkedOn) || "") ? new Date(item.checkedOn + "T00:00:00") : null;
  const source = item && /^https:\/\//.test(item.sourceUrl || "") ? item.sourceUrl : null;
  if (!checked || !source || item.verified !== true) return { state: "unverified", text: "Not verified yet: confirm on the official website.", source };
  const stale = now - checked > 365 * DAY;
  return {
    state: stale ? "stale" : "verified",
    text: stale ? `Last checked ${item.checkedOn} (over a year ago): confirm on the official website.` : `Checked on ${item.checkedOn} against the official source.`,
    source,
  };
}

// ── overall and subject progress ──
// Counted from every question the student has answered (users/{uid}/progress/topics):
//   accuracy          correct answers / answers
//   covered topic     at least COVERED_AT answers in it
//   available topics  the topics of that subject in the question bank
// A subject the student has not started is left out, so nothing looks unfinished
// that may not belong to their exam.
export const COVERED_AT = 5;

export function subjectProgress(list, available = {}) {
  const by = {};
  list.filter((t) => t.attempts > 0).forEach((t) => {
    const s = by[t.subject] || (by[t.subject] = { subject: t.subject, attempts: 0, correct: 0, covered: 0, started: 0 });
    s.attempts += t.attempts;
    s.correct += t.correct;
    s.started += 1;
    if (t.attempts >= COVERED_AT) s.covered += 1;
  });
  return Object.values(by)
    .map((s) => ({ ...s, accuracy: s.correct / s.attempts, topics: Math.max((available[s.subject] || []).length, s.started) }))
    .sort((a, b) => b.attempts - a.attempts);
}

export function overallProgress(subjects) {
  const sum = (k) => subjects.reduce((n, s) => n + s[k], 0);
  const attempts = sum("attempts");
  return { attempts, correct: sum("correct"), accuracy: attempts ? sum("correct") / attempts : null, covered: sum("covered"), topics: sum("topics") };
}
