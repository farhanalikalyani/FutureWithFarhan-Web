// The server calls the app can make, independent of where the server runs.
// Two hosts use this list: Firebase Cloud Functions (index.js) and any plain
// HTTP host, such as Netlify (http.js).
const exam = require("./exam/handlers");
const practice = require("./exam/practice");
const content = require("./content");
const {checkRate, logLimit} = require("./limits");

const ROUTES = {
  // Exam Simulator: the server owns the clock and the answer keys.
  examPrepare: exam.prepareExam,
  examStart: exam.startExam,
  examSync: exam.syncExam,
  examAdvanceSection: exam.advanceSection,
  examSubmit: exam.submitExam,
  // Notes and past papers, after an access check.
  notesList: content.notesList,
  noteOpen: content.noteOpen,
  papersList: content.papersList,
  // MCQ practice from the same bank, answers checked on the server.
  practiceList: practice.practiceList,
  practiceCheck: practice.practiceCheck,
  // Admin: move the old "mcqs" bank into the protected bank.
  migrateLegacyMcqs: practice.migrateLegacyMcqs,
  logOpen: require("./activity").logOpen,
  reviewMistake: require("./exam/learning").reviewMistake,
};

// Error codes a handler may show to the app, with their HTTP status. The app
// reads the code from the reply body. 403 and 404 are not used, because Netlify
// looks for a web page when it sees them and can replace the reply.
const HTTP_STATUS = {
  "invalid-argument": 400, "failed-precondition": 400, "not-found": 400, "permission-denied": 400,
  "unauthenticated": 401, "already-exists": 409, "resource-exhausted": 429, "aborted": 409, "internal": 500,
};

// Runs one call. Always throws {code, message, details} with a code from HTTP_STATUS.
async function run(db, name, uid, data) {
  if (!uid) throw Object.assign(new Error("Please sign in to take a test."), {code: "unauthenticated"});
  try {
    try {
      checkRate(name, uid);
    } catch (e) {
      await logLimit(db, name, uid);
      throw e;
    }
    return await ROUTES[name](db, uid, data || {}, Date.now());
  } catch (e) {
    // Firestore's own "quota exceeded" (gRPC code 8): the free daily limit is used up.
    if (e.code === 8) {
      console.error("Database limit reached:", name);
      throw Object.assign(new Error("FWF is very busy right now. Please try again later."), {code: "resource-exhausted"});
    }
    if (Object.hasOwn(HTTP_STATUS, e.code) && e.code !== "internal") throw e;
    console.error("Server call failed:", name, e);
    throw Object.assign(new Error("Something went wrong. Your answers are saved; please try again."), {code: "internal"});
  }
}

module.exports = {ROUTES, HTTP_STATUS, run};
