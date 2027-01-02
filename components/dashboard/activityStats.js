import { toDate, answeredOf } from "./helpers";
import { activityDay } from "../../utils/insights";

const DAY = 24 * 3600 * 1000;

function resultDays(results) {
  const q = {};
  const any = new Set();
  (results || []).forEach((r) => {
    const d = toDate(r.createdAt);
    if (!d) return;
    const k = activityDay(d);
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
  return dayQuestionMap(activity, results)[activityDay()] || 0;
}

// The one rule for a study day, used by every page that shows a streak: questions
// answered, a test finished, a mistake re-tried, or a note, paper or video opened.
// The daily goal is different: it counts questions only.
export function countsForStreak(day) {
  return ["questions", "tests", "reviews", "opens"].some((k) => Number(day && day[k]) > 0);
}

export function computeStreakFrom(activity, results, now = new Date()) {
  const q = dayQuestionMap(activity, results);
  const act = activity || {};
  const any = resultDays(results).any;
  const active = (k) => (q[k] || 0) > 0 || any.has(k) || countsForStreak(act[k]);
  let t = now.getTime();
  if (!active(activityDay(new Date(t)))) t -= DAY; // today can still be added
  let streak = 0;
  while (active(activityDay(new Date(t)))) {
    streak += 1;
    t -= DAY;
  }
  return streak;
}

export function subjectTotals(activity, days) {
  const out = {};
  const act = activity || {};
  const fromKey = activityDay(new Date(Date.now() - (days - 1) * DAY));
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