import { getFunctions, httpsCallable } from "firebase/functions";
import app from "../firebase/config";

const pad = (n) => String(n).padStart(2, "0");

export function dayKey(d) {
  const x = d || new Date();
  return x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate());
}

// Firestore map keys must not contain . ~ * / [ ]
export function cleanSubject(s) {
  const t = String(s || "Other").replace(/[.~*\/\[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
  return t || "Other";
}

// Answered questions and finished tests are recorded by the Cloud Functions
// (functions/exam/practice.js and handlers.js). Progress fields on the user
// profile are server-only (firestore.rules), so opens go through logOpen too.

// A note, paper or video opened. Fire and forget: a failure only loses a count.
export function logOpen(uid, info) {
  if (!uid) return Promise.resolve();
  const i = info || {};
  return httpsCallable(getFunctions(app), "logOpen")({
    route: String(i.route || ""),
    title: String(i.title || "Untitled").slice(0, 120),
    subject: i.subject ? cleanSubject(i.subject) : "",
    url: typeof i.url === "string" ? i.url.slice(0, 500) : "",
  }).catch((e) => {
    console.log("Activity not saved:", e && e.code ? e.code : e);
  });
}
