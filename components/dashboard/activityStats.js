import { ymd, toDate, answeredOf } from "./helpers";

function resultDays(results) {
  const q = {};
  const any = new Set();
  (results || []).forEach((r) => {
    const d = toDate(r.createdAt);
    if (!d) return;
    const k = ymd(d);
    any.add(k);
    q[k] = (q[k] || 0) + answeredOf(r);
  });
  return { q, any };
}

// Questions per day. Tests finished after the update appear in both the activity
// log and the test results, so we take the larger number instead of adding them.
export function dayQuestionMap(activity, results) {
  const out = {};
  const act = activity || {};
  Object.keys(act).forEach((k) => { out[k] = Number(act[k] && act[k].questions) || 0; });
  const rd = resultDays(results).q;
  Object.keys(rd).forEach((k) => { out[k] = Math.max(out[k] || 0, rd[k]); });
  return out;
}

export function todayQuestions(activity, results) {
  return dayQuestionMap(activity, results)[ymd(new Date())] || 0;
}

// A day counts if the student answered questions, finished a test, or opened a resource
export function computeStreakFrom(activity, results) {
  const q = dayQuestionMap(activity, results);
  const act = activity || {};
  const any = resultDays(results).any;
  const active = (k) => (q[k] || 0) > 0 || any.has(k) || (Number(act[k] && act[k].opens) || 0) > 0;
  const d = new Date();
  if (!active(ymd(d))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (active(ymd(d))) {
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function subjectTotals(activity, days) {
  const out = {};
  const act = activity || {};
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - (days - 1));
  const fromKey = ymd(from);
  Object.keys(act).forEach((k) => {
    if (k < fromKey) return;
    const subs = act[k] && act[k].subjects;
    if (!subs) return;
    Object.keys(subs).forEach((name) => {
      if (!out[name]) out[name] = { answered: 0, correct: 0 };
      out[name].answered += Number(subs[name].answered) || 0;
      out[name].correct += Number(subs[name].correct) || 0;
    });
  });
  return out;
}