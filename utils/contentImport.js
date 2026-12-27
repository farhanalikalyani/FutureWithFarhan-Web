// Reads and checks the JSON files an admin imports in Admin > Notes and
// Admin > Past Papers. Only the fields listed here are ever saved.
import { Platform } from "react-native";
import { isSeriesId } from "../constants/testSeries";

const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x) : []);

function rowsOf(raw) {
  const data = JSON.parse(raw);
  if (!Array.isArray(data) || !data.length) throw new Error("The file has no items.");
  return data;
}

export function parseNotes(raw) {
  return rowsOf(raw).map((n, i) => {
    const row = {
      title: text(n.title, 200), subject: text(n.subject, 60), category: text(n.category, 30),
      exams: list(n.exams), description: text(n.description, 400), content: text(n.content, 200000), fileURL: text(n.fileURL, 500),
    };
    if (n.access === "premium" || n.access === "free") row.access = n.access;
    if (!row.title || !row.subject || !row.category) throw new Error(`Item ${i + 1} needs a title, subject and category.`);
    if (!row.content) throw new Error(`"${row.title}" has no text.`);
    return row;
  });
}

export function parsePapers(raw) {
  return rowsOf(raw).map((p, i) => {
    const o = p.online || {};
    const sections = (Array.isArray(o.sections) ? o.sections : []).map((s) => ({ id: text(s.id, 60), ids: list(s.ids) }));
    const row = {
      title: text(p.title, 200), category: text(p.category, 30), year: text(String(p.year || ""), 10), description: text(p.description, 400), fileURL: text(p.fileURL, 500),
      online: { profileId: text(o.profileId, 60), variantId: text(o.variantId, 60), sections, questions: sections.reduce((n, s) => n + s.ids.length, 0), minutes: Number(o.minutes) || 0 },
    };
    // One of the fixed full-length tests (constants/testSeries.js): saved under its own id.
    if (isSeriesId(p.id)) row.id = p.id;
    if (!row.title || (!row.category && !row.id)) throw new Error(`Item ${i + 1} needs a title and category.`);
    if (!row.online.profileId || !row.online.variantId || !row.online.questions) throw new Error(`"${row.title}" has no online questions.`);
    return row;
  });
}

// Links, dates and marks are checked by the screen with the same rules as its form.
export function parseScholarships(raw) {
  const names = new Set();
  return rowsOf(raw).map((s, i) => {
    const row = {
      name: text(s.name, 200), organization: text(s.organization, 200), type: text(s.type, 30), amount: text(s.amount, 80),
      description: text(s.description, 2000), eligibility: text(s.eligibility, 2000), deadline: text(s.deadline, 10),
      applyLink: text(s.applyLink, 500), sourceUrl: text(s.sourceUrl, 500), checkedOn: text(s.checkedOn, 10),
      levels: list(s.levels), provinces: list(s.provinces), fields: list(s.fields),
      minMarks: s.minMarks == null || s.minMarks === "" ? null : Number(s.minMarks), needBased: s.needBased === true, verified: s.verified === true,
    };
    if (!row.name || !row.type) throw new Error(`Item ${i + 1} needs a name and type.`);
    if (names.has(row.name)) throw new Error(`"${row.name}" is in the file twice.`);
    names.add(row.name);
    return row;
  });
}

// Web only: opens the file picker and passes the text on.
export function pickJsonFile(onText) {
  if (Platform.OS !== "web") return;
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.onchange = async () => {
    const f = input.files?.[0];
    if (f) onText(await f.text());
  };
  input.click();
}
