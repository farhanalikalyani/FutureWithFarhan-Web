const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {defineSecret} = require("firebase-functions/params");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore} = require("firebase-admin/firestore");
const exam = require("./exam/handlers");

initializeApp();
const db = getFirestore();

// Set with: firebase functions:secrets:set ANTHROPIC_API_KEY
const ANTHROPIC_API_KEY = defineSecret("ANTHROPIC_API_KEY");

// Secure Claude API proxy: keeps the API key on the server.
exports.claudeChat = onCall({secrets: [ANTHROPIC_API_KEY]}, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "You must be logged in.");
  }
  const {messages, systemPrompt} = request.data || {};
  if (!messages || !Array.isArray(messages)) {
    throw new HttpsError("invalid-argument", "Messages required.");
  }
  const key = ANTHROPIC_API_KEY.value();
  if (!key) {
    throw new HttpsError("internal", "API not configured.");
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 1024,
        system: systemPrompt || "You are a helpful AI mentor for Pakistani students.",
        messages: messages.map((m) => ({
          role: m.role,
          content: m.text || m.content,
        })),
      }),
    });
    const responseData = await response.json();
    if (!response.ok) {
      throw new Error(responseData.error?.message || "API error");
    }
    return {
      text: responseData.content?.[0]?.text || "Sorry, no response generated.",
    };
  } catch (error) {
    console.error("Claude API error:", error);
    throw new HttpsError("internal", "Failed to get AI response.");
  }
});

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
