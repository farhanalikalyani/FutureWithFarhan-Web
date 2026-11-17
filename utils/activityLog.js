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

// One MCQ answered
export function logQuestion(uid, subject, correct) {
  const hit = correct ? 1 : 0;
  const s = cleanSubject(subject);
  return write(uid, {
    activity: {
      [dayKey()]: {
        questions: increment(1),
        correct: increment(hit),
        subjects: { [s]: { answered: increment(1), correct: increment(hit) } },
      },
    },
  });
}

// Per-subject totals for a finished test (skipped questions are not counted)
export function subjectBreakdown(questions, answers) {
  const out = {};
  (questions || []).forEach((q) => {
    const a = answers ? answers[q.id] : undefined;
    if (a === undefined || a === null) return;
    const s = cleanSubject(q.subject);
    if (!out[s]) out[s] = { answered: 0, correct: 0 };
    out[s].answered += 1;
    if (a === q.correctAnswer) out[s].correct += 1;
  });
  return out;
}

// A finished mock test
export function logTest(uid, questions, answers) {
  const by = subjectBreakdown(questions, answers);
  let answered = 0;
  let correct = 0;
  const subjects = {};
  Object.keys(by).forEach((k) => {
    answered += by[k].answered;
    correct += by[k].correct;
    subjects[k] = { answered: increment(by[k].answered), correct: increment(by[k].correct) };
  });
  const day = { questions: increment(answered), correct: increment(correct), tests: increment(1) };
  if (answered > 0) day.subjects = subjects;
  return write(uid, { activity: { [dayKey()]: day } });
}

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