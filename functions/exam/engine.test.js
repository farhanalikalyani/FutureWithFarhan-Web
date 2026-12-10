// Run with: npm --prefix functions test
const test = require("node:test");
const assert = require("node:assert/strict");
const engine = require("./engine");

const MIN = engine.MINUTE;

const netProfile = {
  marksPerQuestion: 1, negativeMarks: 0, navigation: {mode: "free"},
};
const netVariant = {
  durationMinutes: 180,
  sections: [
    {id: "math", name: "Mathematics", subjects: ["math"], count: 100},
    {id: "physics", name: "Physics", subjects: ["physics"], count: 60},
    {id: "english", name: "English", subjects: ["english"], count: 40},
  ],
};
const fastProfile = {
  marksPerQuestion: 1, negativeMarks: 0.25, navigation: {mode: "sectional"},
};
const fastVariant = {
  durationMinutes: 120,
  sections: [
    {id: "adv", name: "Adv Math", subjects: ["math"], count: 50, minutes: 60},
    {id: "basic", name: "Basic Math", subjects: ["basic-math"], count: 20, minutes: 24},
    {id: "iq", name: "IQ", subjects: ["analytical"], count: 20, minutes: 24},
    {id: "eng", name: "English", subjects: ["english"], count: 10, minutes: 12},
  ],
};

const pool = (prefix, n, topic = "T", difficulty = "medium") =>
  Array.from({length: n}, (_, i) => ({id: `${prefix}${i}`, topic, difficulty}));

test("full paper keeps official counts and splits time by questions", () => {
  const plan = engine.planSections(netProfile, netVariant, {mode: "full"});
  assert.deepEqual(plan.sections.map((s) => s.required), [100, 60, 40]);
  assert.equal(plan.sections[0].minutes, 90);
  assert.equal(plan.durationMinutes, 180);
});

test("sectional paper uses each section's own minutes", () => {
  const plan = engine.planSections(fastProfile, fastVariant, {mode: "full"});
  assert.deepEqual(plan.sections.map((s) => s.minutes), [60, 24, 24, 12]);
  assert.equal(plan.sections[0].negative, 0.25);
});

test("subject and topic modes", () => {
  const sub = engine.planSections(netProfile, netVariant, {mode: "subject", sectionId: "physics", count: 30});
  assert.equal(sub.sections.length, 1);
  assert.equal(sub.sections[0].required, 30);
  assert.equal(sub.sections[0].minutes, 27); // 0.9 min per question, as in the full paper
  const top = engine.planSections(netProfile, netVariant, {mode: "topic", sectionId: "math", topic: "Calculus"});
  assert.equal(top.sections[0].required, 20);
  assert.equal(top.sections[0].topic, "Calculus");
  assert.throws(() => engine.planSections(netProfile, netVariant, {mode: "subject", sectionId: "nope"}));
});

test("short bank shortens the paper and its time proportionally", () => {
  const plan = engine.planSections(netProfile, netVariant, {mode: "full"});
  const picked = engine.pickQuestions(plan.sections, [pool("m", 10), pool("p", 6), pool("e", 0)], {rand: () => 0.3});
  const t = engine.finaliseTiming(picked, 0);
  assert.equal(t.total, 16);
  assert.equal(t.shortened, true);
  assert.equal(t.sections.length, 2); // empty English section dropped
  assert.equal(t.sections[0].minutes, 9); // 10 questions at 0.9 min
});

test("a question is never used twice in one attempt", () => {
  const sections = [
    {id: "a", required: 5, minutes: 5}, {id: "b", required: 5, minutes: 5},
  ];
  const shared = pool("q", 6);
  const picked = engine.pickQuestions(sections, [shared, shared], {});
  const all = picked.flatMap((s) => s.ids);
  assert.equal(new Set(all).size, all.length);
  assert.equal(all.length, 6);
});

test("topic filter and difficulty mix", () => {
  const sections = [{id: "m", required: 4, minutes: 4, topic: "algebra"}];
  const p = [...pool("a", 5, "Algebra", "easy"), ...pool("c", 5, "Calculus")];
  const picked = engine.pickQuestions(sections, [p], {});
  assert.ok(picked[0].ids.every((id) => id.startsWith("a")));
  const mixed = engine.pickQuestions(
      [{id: "x", required: 10, minutes: 10}],
      [[...pool("e", 10, "T", "easy"), ...pool("m", 10, "T", "medium"), ...pool("h", 10, "T", "hard")]],
      {difficultyMix: {easy: 0.2, medium: 0.6, hard: 0.2}},
  );
  const ids = mixed[0].ids;
  assert.equal(ids.filter((id) => id.startsWith("e")).length, 2);
  assert.equal(ids.filter((id) => id.startsWith("m")).length, 6);
});

test("free-navigation timing: one window for the whole paper", () => {
  const s = {sectional: false, sections: [{minutes: 90}, {minutes: 54}], currentSection: 0, sectionEndsAtMs: 180 * MIN};
  assert.equal(engine.catchUp(s, 100 * MIN).expired, false);
  const t = engine.catchUp(s, 180 * MIN);
  assert.equal(t.expired, true);
  assert.equal(t.finalisable, false); // grace period for in-flight answers
  assert.equal(engine.catchUp(s, 180 * MIN + engine.GRACE_MS).finalisable, true);
});

test("sectional timing: catch-up moves through expired sections", () => {
  const sections = [{minutes: 60}, {minutes: 24}, {minutes: 24}, {minutes: 12}];
  const s = {sectional: true, sections, currentSection: 0, sectionEndsAtMs: 60 * MIN};
  let t = engine.catchUp(s, 70 * MIN);
  assert.equal(t.currentSection, 1);
  assert.equal(t.sectionEndsAtMs, 84 * MIN);
  assert.equal(t.endsAtMs, 120 * MIN);
  t = engine.catchUp(s, 500 * MIN);
  assert.equal(t.currentSection, 3);
  assert.equal(t.finalisable, true);
});

test("leaving a section early gives the next section its full time from now", () => {
  const sections = [{minutes: 60}, {minutes: 24}];
  const s = {sectional: true, sections, currentSection: 0, sectionEndsAtMs: 60 * MIN};
  const t = engine.advance(s, 0, 10 * MIN);
  assert.equal(t.currentSection, 1);
  assert.equal(t.sectionEndsAtMs, 34 * MIN);
  // a stale "advance from section 0" after already moving on changes nothing
  const again = engine.advance({...s, currentSection: 1, sectionEndsAtMs: 34 * MIN}, 0, 11 * MIN);
  assert.equal(again.currentSection, 1);
  assert.equal(again.sectionEndsAtMs, 34 * MIN);
});

const opts = (n) => ["A", "B", "C", "D", "E"].slice(0, n).map((id) => ({id, text: id}));

test("scoring with negative marking, unattempted, and tampered answers", () => {
  const session = {
    sections: [{id: "s", name: "S", marks: 4, negative: 0.25}],
    questions: [
      {id: "q1", sectionIndex: 0, subject: "math", topic: "Algebra", difficulty: "easy", options: opts(4)},
      {id: "q2", sectionIndex: 0, subject: "math", topic: "Algebra", difficulty: "easy", options: opts(4)},
      {id: "q3", sectionIndex: 0, subject: "math", topic: "Calculus", difficulty: "hard", options: opts(4)},
      {id: "q4", sectionIndex: 0, subject: "math", topic: "Calculus", difficulty: "hard", options: opts(4)},
      {id: "q5", sectionIndex: 0, subject: "math", topic: "Calculus", difficulty: "hard", options: opts(4)},
    ],
    answers: {q1: "A", q2: "B", q3: "C", q4: "Z", q_not_in_paper: "A"},
  };
  const keys = {
    q1: {correct: "A"}, q2: {correct: "A"}, q3: {correct: "D"}, q4: {correct: "A"}, q5: {correct: "B"},
  };
  const {summary, review} = engine.score(session, keys);
  assert.equal(summary.totalQuestions, 5);
  assert.equal(summary.attempted, 3); // "Z" is not an option, so q4 counts as unattempted
  assert.equal(summary.correct, 1);
  assert.equal(summary.incorrect, 2);
  assert.equal(summary.marksObtained, 4 - 2 * 1); // 2 wrong × 0.25 × 4
  assert.equal(summary.maxMarks, 20);
  assert.equal(summary.percentage, 10);
  assert.equal(summary.accuracy, 33.3);
  assert.equal(review.find((r) => r.id === "q4").outcome, "unattempted");
  assert.equal(summary.weakAreas[0].topic, "Calculus");
});

test("questions without a valid key are excluded, not scored", () => {
  const session = {
    sections: [{id: "s", name: "S", marks: 1, negative: 0}],
    questions: [
      {id: "q1", sectionIndex: 0, options: opts(4)},
      {id: "q2", sectionIndex: 0, options: opts(4)},
    ],
    answers: {q1: "A", q2: "A"},
  };
  const {summary} = engine.score(session, {q1: {correct: "A"}, q2: {correct: "X"}});
  assert.equal(summary.totalQuestions, 1);
  assert.equal(summary.unscorable, 1);
  assert.equal(summary.marksObtained, 1);
});
