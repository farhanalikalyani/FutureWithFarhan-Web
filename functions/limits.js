// Limits on how fast and how much one account can use the server, so that a
// script cannot use up the free daily database quota that all students share.
//
// Per minute: counted in memory, so each server copy counts on its own. It stops
// simple bursts at no database cost. The daily limits in exam/handlers.js and
// exam/practice.js use saved activity, so they hold across all server copies.

const {FieldValue, Timestamp} = require("firebase-admin/firestore");

const MINUTE = 60 * 1000;
const PER_MINUTE = {
  examStart: 6, examSubmit: 12, examAdvanceSection: 20, examSync: 60,
  examPrepare: 20, notesList: 15, papersList: 15, noteOpen: 15,
  practiceList: 20, practiceCheck: 60, reviewMistake: 60, logOpen: 30, migrateLegacyMcqs: 30,
};
const PER_DAY = {tests: 30, questions: 1500};
const MAX_KEYS = 5000;

const calls = new Map();
const logged = new Map();

function tooMany(message) {
  return Object.assign(new Error(message), {code: "resource-exhausted"});
}

function checkRate(name, uid, now = Date.now()) {
  const max = PER_MINUTE[name];
  if (!max) return;
  const key = name + "|" + uid;
  const recent = (calls.get(key) || []).filter((t) => now - t < MINUTE);
  if (recent.length >= max) throw tooMany("You are going too fast. Please wait a minute and try again.");
  if (calls.size >= MAX_KEYS && !calls.has(key)) {
    for (const [k, times] of calls) if (now - times[times.length - 1] >= MINUTE) calls.delete(k);
    if (calls.size >= MAX_KEYS) calls.clear();
  }
  recent.push(now);
  calls.set(key, recent);
}

// Leaves one entry per student and call for the admins, at most every ten
// minutes. A failed write must not change the answer the student gets.
async function logLimit(db, name, uid, now = Date.now()) {
  const key = name + "|" + uid;
  if (now - (logged.get(key) || 0) < 10 * MINUTE) return;
  if (logged.size >= MAX_KEYS) logged.clear();
  logged.set(key, now);
  try {
    await db.collection("securityLog").doc(uid + "_" + name).set({
      uid, call: name, times: FieldValue.increment(1), lastAt: Timestamp.fromMillis(now),
    }, {merge: true});
  } catch (e) {
    console.warn("Security log not saved:", e.message);
  }
}

// user: the users/{uid} snapshot. day: today's key in its activity map.
function checkDay(user, day, kind) {
  const today = ((user.exists && user.get("activity")) || {})[day] || {};
  if ((Number(today[kind]) || 0) < PER_DAY[kind]) return;
  throw tooMany(kind === "tests" ?
    "You have reached today's limit of " + PER_DAY.tests + " tests. Please come back tomorrow." :
    "You have reached today's practice limit. Please come back tomorrow.");
}

module.exports = {PER_MINUTE, PER_DAY, checkRate, checkDay, logLimit, resetRates: () => {
  calls.clear();
  logged.clear();
}};
