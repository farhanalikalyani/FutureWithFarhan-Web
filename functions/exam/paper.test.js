// A small in-memory stand-in for the Firestore calls startExam makes.
const test = require("node:test");
const assert = require("node:assert/strict");
const {startExam} = require("./handlers");

const snapOf = (id, data) => ({id, exists: !!data, data: () => data, get: (k) => data && data[k]});

function fakeDb(store) {
  const saved = [];
  const collection = (name) => {
    const q = {
      where: () => q,
      limit: () => q,
      select: () => q,
      get: async () => ({docs: []}),
      doc: (id = "new") => ({
        id,
        get: async () => snapOf(id, (store[name] || {})[id]),
        create: async (d) => saved.push(d),
        read: () => snapOf(id, (store[name] || {})[id]),
      }),
    };
    return q;
  };
  return {saved, collection, getAll: async (...refs) => refs.map((r) => r.read())};
}

const question = (over = {}) => ({
  status: "published", subject: "math", topic: "T", statement: "S", difficulty: "easy",
  options: [{id: "A", text: "1"}, {id: "B", text: "2"}], ...over,
});

const store = () => ({
  examProfiles: {net: {
    enabled: true, exam: "NET", name: "NET", questionTags: ["NET"], marksPerQuestion: 1, navigation: {mode: "free"}, shuffleQuestions: true,
    variants: [{id: "eng", name: "Engineering", durationMinutes: 40, sections: [
      {id: "math", name: "Maths", subjects: ["math"], count: 3}, {id: "physics", name: "Physics", subjects: ["physics"], count: 1},
    ]}],
  }},
  pastPapers: {
    p1: {title: "Paper 1", online: {profileId: "net", variantId: "eng", sections: [
      {id: "math", ids: ["m3", "m1", "m2"]}, {id: "physics", ids: ["p1", "m1"]},
    ]}},
    pdf: {title: "Only a PDF"},
  },
  examQuestions: {m1: question(), m2: question(), m3: question(), p1: question({subject: "physics"})},
});

test("a paper gives exactly its own questions, in its own order", async () => {
  const db = fakeDb(store());
  await startExam(db, "u1", {paperId: "p1", profileId: "other", mode: "topic"}, 0);
  const s = db.saved[0];
  assert.deepEqual(s.questions.map((q) => q.id), ["m3", "m1", "m2", "p1"]);
  assert.deepEqual(s.sections.map((x) => x.count), [3, 1]);
  assert.equal(s.variantName, "Paper 1");
  assert.equal(s.paperId, "p1");
  assert.equal(s.mode, "full");
  assert.equal(s.durationMinutes, 40);
  assert.equal(s.shortened, false);
  assert.ok(!JSON.stringify(s).includes("correct"), "no answers in the session");
});

test("a withdrawn question is left out and the time shrinks with it", async () => {
  const data = store();
  data.examQuestions.m1.status = "draft";
  delete data.examQuestions.p1;
  const db = fakeDb(data);
  await startExam(db, "u1", {paperId: "p1"}, 0);
  const s = db.saved[0];
  assert.deepEqual(s.questions.map((q) => q.id), ["m3", "m2"]);
  assert.equal(s.shortened, true);
  assert.equal(s.durationMinutes, 20);
});

test("papers without an online version, or with a bad id, are refused", async () => {
  for (const paperId of ["pdf", "missing", "a/b", {x: 1}]) {
    await assert.rejects(startExam(fakeDb(store()), "u1", {paperId}, 0), {code: "not-found"});
  }
});
