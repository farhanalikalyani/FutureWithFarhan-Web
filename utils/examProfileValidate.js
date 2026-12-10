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
