import { doc, setDoc, increment } from "firebase/firestore";
import { db } from "../firebase/config";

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

function write(uid, patch) {
  if (!uid) return Promise.resolve();
  return setDoc(doc(db, "users", uid), patch, { merge: true }).catch((e) => {
    console.log("Activity not saved:", e && e.code ? e.code : e);
  });
}

// Answered questions and finished tests are recorded by the Cloud Functions
// (functions/exam/practice.js and handlers.js) in the same shape.

// A note, paper or video opened
export function logOpen(uid, info) {
  const i = info || {};
  const url = typeof i.url === "string" && /^https?:\/\//i.test(i.url) ? i.url.slice(0, 500) : "";
  return write(uid, {
    lastResource: {
      route: String(i.route || "").slice(0, 30),
      title: String(i.title || "Untitled").slice(0, 120),
      subject: i.subject ? cleanSubject(i.subject) : "",
      url,
      at: Date.now(),
    },
    activity: { [dayKey()]: { opens: increment(1) } },
  });
}