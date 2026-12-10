const test = require("node:test");
const assert = require("node:assert");
const {convertLegacy} = require("./practice");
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
  assert.strictEqual(r.question.status, "published");
  assert.ok(!("correct" in r.question) && !("explanation" in r.question), "answer leaked into the question");
  assert.deepStrictEqual(r.key, {correct: "B", explanation: "Mitochondria carry out aerobic respiration."});
});

test("an unknown subject becomes a draft for review", () => {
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
