const pad = (n) => String(n).padStart(2, "0");

export const ymd = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

export const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

// Firestore timestamp -> Date (or null)
export function toDate(ts) {
  if (ts && typeof ts.seconds === "number") return new Date(ts.seconds * 1000);
  return null;
}

export function fmt12(hhmm) {
  if (!hhmm) return "";
  const parts = hhmm.split(":").map(Number);
  const h = parts[0];
  const m = parts[1];
  const suffix = h >= 12 ? "PM" : "AM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return hh + ":" + pad(m) + " " + suffix;
}

export function formatShort(ymdStr) {
  const d = new Date(ymdStr + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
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

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

// Tests per day for the last n days
export function lastNDays(results, n) {
  const today = startOfDay(new Date());
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push({ key: ymd(d), label: d.toLocaleDateString("en-US", { weekday: "short" }), count: 0 });
  }
  results.forEach((r) => {
    const d = toDate(r.createdAt);
    if (!d) return;
    const slot = out.find((x) => x.key === ymd(d));
    if (slot) slot.count += 1;
  });
  return out;
}

// Tests per month for the last n months
export function lastNMonths(results, n) {
  const now = new Date();
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ key: d.getFullYear() + "-" + d.getMonth(), label: d.toLocaleDateString("en-US", { month: "short" }), count: 0 });
  }
  results.forEach((r) => {
    const d = toDate(r.createdAt);
    if (!d) return;
    const slot = out.find((x) => x.key === d.getFullYear() + "-" + d.getMonth());
    if (slot) slot.count += 1;
  });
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