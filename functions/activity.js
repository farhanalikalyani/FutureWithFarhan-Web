// Records that a student opened a note, past paper or video.
//
// The daily activity map, XP and test counters on users/{uid} are written only
// by Cloud Functions (see firestore.rules), so the dashboard cannot be inflated
// from the browser. This is the one activity the app reports itself.

const {FieldValue} = require("firebase-admin/firestore");

const ROUTES = ["notes", "papers", "videos"];

function dayKey(nowMs) {
  return new Date(nowMs + 5 * 3600 * 1000).toISOString().slice(0, 10);
}

function text(v, max) {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

// Same rule as utils/activityLog.js cleanSubject.
function cleanSubject(s) {
  return text(String(s || "").replace(/[.~*/[\]]/g, " "), 40);
}

async function logOpen(db, uid, data, now = Date.now()) {
  const d = data || {};
  const route = ROUTES.includes(d.route) ? d.route : null;
  if (!route) {
    const e = new Error("Unknown resource type.");
    e.code = "invalid-argument";
    throw e;
  }
  const url = text(d.url, 500);
  await db.doc("users/" + uid).set({
    lastResource: {
      route,
      title: text(d.title, 120) || "Untitled",
      subject: cleanSubject(d.subject),
      // Videos only: note and paper files are not handed to students.
      url: route === "videos" && /^https?:\/\//i.test(url) ? url : "",
      at: now,
    },
    activity: {[dayKey(now)]: {opens: FieldValue.increment(1)}},
  }, {merge: true});
  return {ok: true};
}

module.exports = {logOpen, dayKey, cleanSubject};
