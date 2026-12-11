// Checks an exam profile before an admin saves it. Returns a list of problems.
import { SUBJECTS } from "../constants/examProfiles";

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

export function validateProfile(p) {
  const e = [];
  if (!p || typeof p !== "object") return ["Profile is empty."];
  if (!/^[a-z0-9-]{2,60}$/.test(p.id || "")) e.push("id must be 2-60 lowercase letters, digits or dashes.");
  if (!p.name) e.push("name is required.");
  if (!["cbt", "fast", "omr"].includes(p.layout)) e.push("layout must be cbt, fast or omr.");
  if (!isNum(p.marksPerQuestion) || p.marksPerQuestion <= 0) e.push("marksPerQuestion must be a positive number.");
  if (!isNum(p.negativeMarks) || p.negativeMarks < 0 || p.negativeMarks > 1) e.push("negativeMarks must be between 0 and 1 (a fraction of the question's marks).");
  if (!Array.isArray(p.questionTags) || !p.questionTags.length) e.push("questionTags needs at least one exam tag.");
  const nav = p.navigation || {};
  if (!["free", "sectional"].includes(nav.mode)) e.push("navigation.mode must be free or sectional.");
  if (!Array.isArray(p.variants) || !p.variants.length) {
    e.push("At least one paper (variant) is required.");
    return e;
  }
  const ids = new Set();
  p.variants.forEach((v, vi) => {
    const where = `Paper ${vi + 1} (${v.name || v.id || "?"})`;
    if (!v.id || ids.has(v.id)) e.push(`${where}: id missing or repeated.`);
    ids.add(v.id);
    if (!v.name) e.push(`${where}: name is required.`);
    if (!isNum(v.durationMinutes) || v.durationMinutes <= 0) e.push(`${where}: durationMinutes must be positive.`);
    if (!Array.isArray(v.sections) || !v.sections.length) {
      e.push(`${where}: needs at least one section.`);
      return;
    }
    const sids = new Set();
    v.sections.forEach((s, si) => {
      const w = `${where}, section ${si + 1} (${s.name || s.id || "?"})`;
      if (!s.id || sids.has(s.id)) e.push(`${w}: id missing or repeated.`);
      sids.add(s.id);
      if (!s.name) e.push(`${w}: name is required.`);
      if (!Number.isInteger(s.count) || s.count < 1) e.push(`${w}: count must be a whole number of at least 1.`);
      if (!Array.isArray(s.subjects) || !s.subjects.length) e.push(`${w}: choose at least one subject.`);
      (s.subjects || []).forEach((k) => { if (!SUBJECTS[k]) e.push(`${w}: unknown subject "${k}".`); });
      if (s.marks != null && (!isNum(s.marks) || s.marks <= 0)) e.push(`${w}: marks must be positive.`);
      if (s.negative != null && (!isNum(s.negative) || s.negative < 0 || s.negative > 1)) e.push(`${w}: negative must be between 0 and 1.`);
      if (nav.mode === "sectional" && (!isNum(s.minutes) || s.minutes <= 0)) e.push(`${w}: sectional papers need minutes for every section.`);
    });
  });
  return e;
}

// ── review workflow for profiles ──
// Draft -> Under review -> Verified -> Published. The live profile students use
// is in examProfiles; a revision being edited and reviewed is in
// examProfileDrafts and replaces the live one only when published.

export const PROFILE_STATUSES = { draft: "Draft", review: "Under review", verified: "Verified", published: "Published" };
export const FACT_STATUSES = ["verified", "derived", "unverified"];

// Fields that belong to the live copy, not to the content being reviewed.
export const LIVE_ONLY_FIELDS = ["updatedAt", "revision", "publishedAt", "publishedBy", "verifiedAt", "verifiedBy", "verifyNote", "workflow"];

const DAY = 24 * 3600 * 1000;

// Problems to settle before a revision can be verified.
//   block: validation errors, rules marked verified without a source, broken sources
//   warn:  things a reviewer should look at
export function profileReviewIssues(p, now = Date.now()) {
  const out = validateProfile(p).map((text) => ({ level: "block", text }));
  const block = (text) => out.push({ level: "block", text });
  const warn = (text) => out.push({ level: "warn", text });
  const facts = Array.isArray(p.facts) ? p.facts : [];
  const sources = Array.isArray(p.sources) ? p.sources : [];

  sources.forEach((s, i) => {
    if (!s || !String(s.label || "").trim()) block(`Source ${i + 1} has no label.`);
    if (!s || !/^https:\/\//.test(s.url || "")) block(`Source ${i + 1} needs an https:// link.`);
  });
  facts.forEach((f, i) => {
    const name = (f && f.label) || `Rule ${i + 1}`;
    if (!f || !String(f.label || "").trim() || !String(f.value || "").trim()) block(`Rule ${i + 1} needs a name and a value.`);
    if (!f || !FACT_STATUSES.includes(f.status)) block(`${name}: status must be verified, derived or unverified.`);
    if (f && f.status === "verified" && !sources.length) block(`${name} is marked verified, but the profile lists no official source.`);
    if (f && f.source != null && !sources[f.source]) block(`${name} cites a source that is not in the list.`);
  });
  if (p.scoringVerified) {
    const marking = facts.filter((f) => /mark/i.test(f.label || ""));
    if (!marking.length) block("Scoring is marked verified, but no marking rule is listed.");
    if (marking.some((f) => f.status === "unverified")) block("Scoring is marked verified, but a marking rule is unverified.");
  }
  if (!facts.length) warn("No rules are listed for students on the instructions screen.");
  if (!sources.length && !p.practiceFormat) warn("No official sources are listed.");
  const checked = Date.parse(p.lastChecked || "");
  if (!checked) warn("No 'last checked' date.");
  else if (now - checked > 365 * DAY) warn(`The rules were last checked on ${p.lastChecked}, over a year ago.`);
  return out;
}

// Readable list of what a revision changes compared with the live profile.
// Arrays of objects with an id are matched by id; other arrays by position.
export function profileChanges(live, draft, max = 60) {
  const lines = [];
  const skip = new Set(LIVE_ONLY_FIELDS);
  const show = (v) => (v === undefined ? "(none)" : typeof v === "object" ? JSON.stringify(v).slice(0, 80) : String(v));
  function walk(a, b, path) {
    if (lines.length >= max) return;
    if (JSON.stringify(a) === JSON.stringify(b)) return;
    const isObj = (x) => x && typeof x === "object";
    if (Array.isArray(a) && Array.isArray(b)) {
      const byId = a.concat(b).every((x) => isObj(x) && x.id);
      if (byId) {
        const ids = Array.from(new Set(a.map((x) => x.id).concat(b.map((x) => x.id))));
        ids.forEach((id) => walk(a.find((x) => x.id === id), b.find((x) => x.id === id), `${path}[${id}]`));
      } else {
        for (let i = 0; i < Math.max(a.length, b.length); i++) walk(a[i], b[i], `${path}[${i + 1}]`);
      }
      return;
    }
    if (isObj(a) && isObj(b) && !Array.isArray(a) && !Array.isArray(b)) {
      Array.from(new Set(Object.keys(a).concat(Object.keys(b)))).forEach((k) => {
        if (!path && skip.has(k)) return;
        walk(a[k], b[k], path ? `${path}.${k}` : k);
      });
      return;
    }
    lines.push(`${path}: ${show(a)} → ${show(b)}`);
  }
  walk(live || {}, draft || {}, "");
  return lines;
}
