const test = require("node:test");
const assert = require("node:assert");
const {ROUTES, run} = require("./api");
const {PER_MINUTE, PER_DAY, checkRate, checkDay, resetRates} = require("./limits");

const limited = {code: "resource-exhausted"};
const user = (activity) => ({exists: true, get: () => activity});

test("every server call has a limit per minute", () => {
  assert.deepEqual(Object.keys(PER_MINUTE).sort(), Object.keys(ROUTES).sort());
});

test("a burst is stopped, and allowed again after a minute", () => {
  resetRates();
  for (let i = 0; i < PER_MINUTE.examStart; i++) checkRate("examStart", "u1", 1000 + i);
  assert.throws(() => checkRate("examStart", "u1", 2000), limited);
  checkRate("examStart", "u1", 62000);
});

test("limits are separate for each student and each call", () => {
  resetRates();
  for (let i = 0; i < PER_MINUTE.examStart; i++) checkRate("examStart", "u1", 1000);
  checkRate("examStart", "u2", 1000);
  checkRate("practiceCheck", "u1", 1000);
});

test("the server refuses a burst before it does any work", async () => {
  resetRates();
  const db = {}; // any database use would fail with "internal"
  for (let i = 0; i < PER_MINUTE.logOpen; i++) {
    await assert.rejects(run(db, "logOpen", "u1", {route: "none"}), {code: "invalid-argument"});
  }
  await assert.rejects(run(db, "logOpen", "u1", {route: "none"}), limited);
  resetRates();
});

test("memory use stays bounded with many accounts", () => {
  resetRates();
  for (let i = 0; i < 12000; i++) checkRate("logOpen", "u" + i, 1000);
  resetRates();
});

test("daily limits use today's saved activity only", () => {
  checkDay({exists: false}, "2026-01-02", "tests");
  checkDay(user({"2026-01-01": {tests: 999}}), "2026-01-02", "tests");
  checkDay(user({"2026-01-02": {tests: PER_DAY.tests - 1}}), "2026-01-02", "tests");
  assert.throws(() => checkDay(user({"2026-01-02": {tests: PER_DAY.tests}}), "2026-01-02", "tests"), limited);
  assert.throws(() => checkDay(user({"2026-01-02": {questions: PER_DAY.questions}}), "2026-01-02", "questions"), limited);
});
