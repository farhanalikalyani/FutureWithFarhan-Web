const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {defineSecret} = require("firebase-functions/params");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore} = require("firebase-admin/firestore");
const exam = require("./exam/handlers");
const practice = require("./exam/practice");
const mentor = require("./mentor");
const Anthropic = require("@anthropic-ai/sdk").default;

initializeApp();
const db = getFirestore();

// Set with: firebase functions:secrets:set ANTHROPIC_API_KEY
const ANTHROPIC_API_KEY = defineSecret("ANTHROPIC_API_KEY");

// AI Mentor: the API key, prompt, model and daily limits stay on the server.
// See mentor.js.
exports.claudeChat = onCall({secrets: [ANTHROPIC_API_KEY]}, mentor.makeHandler(
    db,
    () => ANTHROPIC_API_KEY.value(),
    (apiKey) => new Anthropic({apiKey}),
));

// ── Exam Simulator ──────────────────────────────────────────────────
// The server owns the clock and the answer keys. See exam/handlers.js.

const HTTPS_CODES = new Set([
  "invalid-argument", "failed-precondition", "not-found", "permission-denied",
  "unauthenticated", "already-exists", "resource-exhausted", "aborted",
]);

function examCall(handler) {
  return onCall({enforceAppCheck: false}, async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Please sign in to take a test.");
    }
    try {
      return await handler(db, request.auth.uid, request.data || {}, Date.now());
    } catch (e) {
      if (e instanceof HttpsError) throw e;
      if (HTTPS_CODES.has(e.code)) throw new HttpsError(e.code, e.message, e.details);
      console.error("Exam function error:", e);
      throw new HttpsError("internal", "Something went wrong. Your answers are saved; please try again.");
    }
  });
}

exports.examStart = examCall(exam.startExam);
exports.examSync = examCall(exam.syncExam);
exports.examAdvanceSection = examCall(exam.advanceSection);
exports.examSubmit = examCall(exam.submitExam);

// MCQ practice from the same bank, answers checked on the server.
exports.practiceList = examCall(practice.practiceList);
exports.practiceCheck = examCall(practice.practiceCheck);
// Admin: move the old "mcqs" bank into the protected bank.
exports.migrateLegacyMcqs = examCall(practice.migrateLegacyMcqs);
exports.logOpen = examCall(require("./activity").logOpen);
exports.reviewMistake = examCall(require("./exam/learning").reviewMistake);
