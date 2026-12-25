const test = require("node:test");
const assert = require("node:assert");
const {convertLegacy, practiceList} = require("./practice");
const {subjectKey, categoryTags} = require("./subjects");

const legacy = (over = {}) => ({
  question: "Which organelle makes ATP?",
  options: ["Nucleus", "Mitochondria", "Ribosome", "Golgi body"],
  correctAnswer: 1,
  category: "MDCAT",
  subject: "Biology",
  difficulty: "Medium",
  explanation: "Mitochondria carry out aerobic respiration.",
  ...over,
});

test("converts an old MCQ to the exam bank format with the key kept apart", () => {
  const r = convertLegacy(legacy());
  assert.strictEqual(r.question.statement, "Which organelle makes ATP?");
  assert.deepStrictEqual(r.question.options[1], {id: "B", text: "Mitochondria"});
  assert.strictEqual(r.question.subject, "biology");
  assert.deepStrictEqual(r.question.exams, ["MDCAT"]);
  assert.strictEqual(r.question.difficulty, "medium");
  assert.strictEqual(r.question.status, "draft");
  assert.deepStrictEqual(r.question.reviewNotes, []);
  assert.ok(!("correct" in r.question) && !("explanation" in r.question), "answer leaked into the question");
  assert.deepStrictEqual(r.key, {correct: "B", explanation: "Mitochondria carry out aerobic respiration."});
});

test("an unknown subject is flagged with a review note", () => {
  const r = convertLegacy(legacy({subject: "Astrology"}));
  assert.strictEqual(r.question.status, "draft");
  assert.match(r.question.reviewNotes[0], /Astrology/);
});

test("already-moved and broken MCQs are skipped", () => {
  const moved = legacy();
  delete moved.correctAnswer;
  assert.strictEqual(convertLegacy(moved).skip, "already moved");
  assert.ok(convertLegacy(legacy({question: " "})).skip);
  assert.ok(convertLegacy(legacy({options: ["only one"]})).skip);
  assert.ok(convertLegacy(legacy({options: ["a", "", "c"]})).skip);
  assert.ok(convertLegacy(legacy({correctAnswer: 7})).skip);
});

test("old subject names and categories map to keys and exam tags", () => {
  assert.strictEqual(subjectKey("Mathematics"), "math");
  assert.strictEqual(subjectKey("English Grammar"), "english");
  assert.strictEqual(subjectKey("Pakistan Studies"), "pak-studies");
  assert.strictEqual(subjectKey("Current Affairs"), "current-affairs");
  assert.strictEqual(subjectKey("General Knowledge"), "general-knowledge");
  assert.strictEqual(subjectKey("Computer"), "computer");
  assert.strictEqual(subjectKey("Astrology"), null);
  assert.deepStrictEqual(categoryTags("NTS"), ["NAT"]);
  assert.deepStrictEqual(categoryTags("NUST"), ["NET"]);
  assert.deepStrictEqual(categoryTags("General"), ["ALL"]);
  assert.deepStrictEqual(categoryTags("Unknown"), ["ALL"]);
});

test("stats count answers and picks per question, ignoring skipped ones", () => {
  const {statsUpdates} = require("./stats");
  const u = statsUpdates([
    {id: "q1", selected: "B", correct: "B"},
    {id: "q1", selected: "C", correct: "B"},
    {id: "q2", selected: null, correct: "A"},
  ]);
  assert.deepEqual(u, {q1: {attempts: 2, correct: 1, picks: {B: 1, C: 1}}});
});

test("correct answers earn XP; wrong ones do not", () => {
  const {activityPatch} = require("./practice");
  assert.ok(activityPatch({Biology: {answered: 3, correct: 2}}, 0).xp);
  assert.equal(activityPatch({Biology: {answered: 3, correct: 0}}, 0).xp, undefined);
});

test("topic progress groups answers by subject and topic with safe keys", () => {
  const {progressPatch, topicKey} = require("./learning");
  const p = progressPatch([
    {subject: "math", topic: "Integration", attempts: 3, correct: 1},
    {subject: "math", topic: "Integration", attempts: 2, correct: 2},
    {subject: "physics", topic: "Work. Energy", attempts: 0, correct: 0},
  ], 0);
  assert.deepEqual(Object.keys(p.topics), ["math__Integration"]);
  assert.equal(topicKey("bio", "Cells/Tissues"), "bio__Cells Tissues");
  assert.equal(progressPatch([], 0), null);
});

test("practice reaches every published question of an exam, a page at a time", async () => {
  const docs = Array.from({length: 903}, (_, i) => {
    const data = {statement: "Q" + i, subject: "math", exams: ["NET"], usage: i < 3 ? "exam" : "both"};
    return {id: "q" + i, data: () => data, get: (k) => data[k]};
  });
  let max = Infinity;
  const q = {where: () => q, limit: (n) => {
    max = n; return q;
  }, get: async () => ({docs: docs.slice(0, max)})};
  const db = {collection: () => q};
  const first = await practiceList(db, "u1", {tag: "NET"});
  assert.strictEqual(first.total, 900, "exam-only questions stay out, all others are listed");
  assert.ok(first.questions.length <= 50, "one reply never holds the whole bank");
  const seen = new Set();
  for (let from = 0; from != null;) {
    const page = await practiceList(db, "u1", {tag: "NET", from});
    page.questions.forEach((m) => seen.add(m.id));
    from = page.next;
  }
  assert.strictEqual(seen.size, 900, "the pages together hold every question once");
  assert.strictEqual((await practiceList(db, "u1", {tag: "NET", search: "q899"})).total, 1);
});

test("practice never asks the database for the questions of the fixed tests", async () => {
  const asked = [];
  const q = {where: (f, op, v) => {
    asked.push([f, v]); return q;
  }, limit: () => q, get: async () => ({docs: []})};
  for (const tag of [null, "ALL", "NET"]) await practiceList({collection: () => q}, "u1", {tag});
  const tags = asked.filter(([f]) => f === "exams").map(([, v]) => v);
  assert.equal(tags.length, 3, "every list is filtered by exam tag");
  tags.forEach((v) => assert.ok(!v.includes("SERIES")));
});
