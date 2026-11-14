const pad = (n) => String(n).padStart(2, "0");

export const DASH = "\u2014";

export const SUBJECTS = [
  { id: "Biology", color: "#20A779" },
  { id: "Chemistry", color: "#8B5CF6" },
  { id: "Physics", color: "#3B82F6" },
  { id: "Mathematics", color: "#F7652A" },
  { id: "English", color: "#E5A00D" },
  { id: "General Knowledge", color: "#14B8A6" },
  { id: "Computer Science", color: "#6366F1" },
  { id: "Other", color: "#64748B" },
];

export function subjectColor(name) {
  const hit = SUBJECTS.find((s) => s.id === name);
  return hit ? hit.color : "#64748B";
}

export const ymd = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

export const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

export function toDate(ts) {
  if (ts && typeof ts.seconds === "number") return new Date(ts.seconds * 1000);
  return null;
}

export function minutesOf(hhmm) {
  const p = String(hhmm || "0:0").split(":").map(Number);
  return (p[0] || 0) * 60 + (p[1] || 0);
}

// Returns "HH:MM" or null if the result would pass midnight
export function addMinutes(hhmm, add) {
  const total = minutesOf(hhmm) + add;
  if (total > 24 * 60 - 1) return null;
  return pad(Math.floor(total / 60)) + ":" + pad(total % 60);
}

export function fmt12(hhmm) {
  if (!hhmm) return "";
  const p = hhmm.split(":").map(Number);
  const suffix = p[0] >= 12 ? "PM" : "AM";
  const h = p[0] % 12 === 0 ? 12 : p[0] % 12;
  return h + ":" + pad(p[1]) + " " + suffix;
}

export function isValidYmd(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const p = str.split("-").map(Number);
  const d = new Date(p[0], p[1] - 1, p[2]);
  return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2];
}

// Local date + local time -> Date in the student's own timezone
export function parseLocalDate(ymdStr, hhmm) {
  const p = ymdStr.split("-").map(Number);
  const t = String(hhmm || "00:00").split(":").map(Number);
  return new Date(p[0], p[1] - 1, p[2], t[0] || 0, t[1] || 0);
}

export function formatShort(ymdStr) {
  return parseLocalDate(ymdStr, "00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function formatLong(date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function daysUntil(date) {
  return Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / 86400000);
}

export function countdownLabel(n) {
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  return "In " + n + " days";
}

export function timeAgo(date) {
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return mins + "m ago";
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + "h ago";
  const days = daysUntil(new Date()) - daysUntil(date);
  if (days === 1) return "yesterday";
  if (days < 7) return days + " days ago";
  return formatShort(ymd(date));
}

export function formatMinutes(m) {
  if (m < 60) return m + " min";
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? h + "h " + r + "m" : h + "h";
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

// Questions actually answered in a test (skipped ones do not count)
export function answeredOf(r) {
  if (typeof r.correct === "number" && typeof r.wrong === "number") return r.correct + r.wrong;
  return Number(r.total) || 0;
}

export function todayAnswered(results) {
  const key = ymd(new Date());
  return results.reduce((sum, r) => {
    const d = toDate(r.createdAt);
    return d && ymd(d) === key ? sum + answeredOf(r) : sum;
  }, 0);
}

export function lastNDays(results, n) {
  const today = startOfDay(new Date());
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push({ key: ymd(d), label: d.toLocaleDateString("en-US", { weekday: "short" }), questions: 0 });
  }
  results.forEach((r) => {
    const d = toDate(r.createdAt);
    if (!d) return;
    const slot = out.find((x) => x.key === ymd(d));
    if (slot) slot.questions += answeredOf(r);
  });
  return out;
}

export function lastNMonths(results, n) {
  const now = new Date();
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      key: d.getFullYear() + "-" + d.getMonth(),
      label: d.toLocaleDateString("en-US", { month: "short" }),
      tests: 0, sum: 0, avg: null,
    });
  }
  results.forEach((r) => {
    const d = toDate(r.createdAt);
    if (!d) return;
    const slot = out.find((x) => x.key === d.getFullYear() + "-" + d.getMonth());
    if (slot) { slot.tests += 1; slot.sum += Number(r.score) || 0; }
  });
  out.forEach((m) => { if (m.tests) m.avg = Math.round(m.sum / m.tests); });
  return out;
}

// Consecutive days (ending today, or yesterday) with at least one completed test
export function computeStreak(results) {
  const days = new Set(results.map((r) => toDate(r.createdAt)).filter(Boolean).map(ymd));
  const d = new Date();
  if (!days.has(ymd(d))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (days.has(ymd(d))) {
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

// Schedule items saved by the earlier version had an end time instead of a duration
export function normalizeItem(i) {
  let duration = Number(i.duration);
  if (!duration || duration < 5) {
    const diff = i.end && i.start ? minutesOf(i.end) - minutesOf(i.start) : 0;
    duration = diff > 0 ? diff : 60;
  }
  return {
    id: i.id,
    title: i.title || "Untitled",
    subject: i.subject || "Other",
    desc: i.desc || "",
    date: i.date,
    start: i.start,
    duration,
    kind: i.kind || "study",
    route: i.route || "notes",
    done: !!i.done,
  };
}

export function endOf(item) {
  return addMinutes(item.start, item.duration) || "23:59";
}