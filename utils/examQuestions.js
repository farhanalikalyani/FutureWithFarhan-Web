// Validation and import parsing for the Exam Simulator question bank.
//
// JSON import: an array of objects like
// {
//   "statement": "If $f(x)=x^2$, then $f'(3)$ is",
//   "options": ["3", "6", "9", "12"],          // or [{ "id": "A", "text": "3" }, ...]
//   "correct": "B",                            // option letter (or 0-based index)
//   "explanation": "f'(x)=2x, so f'(3)=6.",
//   "subject": "math",                         // a key from SUBJECTS in constants/examProfiles.js
//   "topic": "Differentiation",
//   "difficulty": "easy",                      // easy | medium | hard
//   "exams": ["NET", "ECAT"],                  // or "ALL"
//   "image": "https://...",                    // optional
//   "source": "FWF original",                  // where it came from
//   "sourceType": "original",                  // sample | original | past-paper
//   "status": "published",                     // published | draft
//   "usage": "both"                            // both (practice and exams) | exam (exams only)
// }
//
// CSV import: a header row with
// statement,optionA,optionB,optionC,optionD,optionE,correct,explanation,subject,topic,difficulty,exams,image,source,sourceType,status,usage
// "exams" holds several tags separated by | (for example NET|ECAT).
//
// Maths: write LaTeX between $...$ (inline) or $$...$$ (display).

import { SUBJECTS, EXAM_TAGS, DIFFICULTIES } from "../constants/examProfiles";

export const SOURCE_TYPES = {
  sample: "FWF sample (for testing)",
  original: "FWF original question",
  "past-paper": "Verified past-paper question",
};

export const LETTERS = ["A", "B", "C", "D", "E", "F"];

export const CSV_HEADER =
  "statement,optionA,optionB,optionC,optionD,optionE,correct,explanation,subject,topic,difficulty,exams,image,source,sourceType,status,usage";

const clean = (v) => (v == null ? "" : String(v).trim());

// Returns { question, errors } where question is ready for saveExamQuestion.
export function normaliseQuestion(raw) {
  const errors = [];
  const statement = clean(raw.statement || raw.question);
  if (!statement) errors.push("statement is empty");
  if (statement.length > 4000) errors.push("statement is longer than 4000 characters");

  let options = Array.isArray(raw.options) ? raw.options : [];
  options = options
    .map((o, i) => (typeof o === "object" && o
      ? { id: clean(o.id || LETTERS[i]).toUpperCase(), text: clean(o.text) }
      : { id: LETTERS[i], text: clean(o) }))
    .filter((o) => o.text !== "");
  if (options.length < 2) errors.push("needs at least 2 options");
  if (options.length > LETTERS.length) errors.push(`at most ${LETTERS.length} options`);
  const ids = options.map((o) => o.id);
  if (new Set(ids).size !== ids.length) errors.push("option ids repeat");

  let correct = raw.correct ?? raw.correctAnswer ?? raw.answer;
  if (typeof correct === "number" || /^\d+$/.test(clean(correct))) {
    correct = LETTERS[Number(correct)];
  }
  correct = clean(correct).toUpperCase();
  if (!ids.includes(correct)) errors.push(`correct answer "${correct || "(blank)"}" is not one of ${ids.join(", ")}`);

  const subject = clean(raw.subject).toLowerCase();
  if (!SUBJECTS[subject]) errors.push(`unknown subject "${subject}"`);

  const difficulty = clean(raw.difficulty || "medium").toLowerCase();
  if (!DIFFICULTIES.includes(difficulty)) errors.push(`difficulty must be ${DIFFICULTIES.join(", ")}`);

  let exams = raw.exams ?? "ALL";
  if (typeof exams === "string") exams = exams.split(/[|;,]/);
  exams = Array.from(new Set(exams.map((e) => clean(e).toUpperCase()).filter(Boolean)));
  if (!exams.length) exams = ["ALL"];
  const badTag = exams.find((e) => !EXAM_TAGS.includes(e));
  if (badTag) errors.push(`unknown exam tag "${badTag}" (use ${EXAM_TAGS.join(", ")})`);

  const sourceType = clean(raw.sourceType || "original");
  if (!SOURCE_TYPES[sourceType]) errors.push(`sourceType must be ${Object.keys(SOURCE_TYPES).join(", ")}`);
  const source = clean(raw.source);
  if (sourceType === "past-paper" && !source) errors.push("past-paper questions need a source (exam and year)");

  const status = clean(raw.status || "published").toLowerCase();
  if (!["published", "draft"].includes(status)) errors.push("status must be published or draft");

  const usage = clean(raw.usage || "both").toLowerCase();
  if (!["both", "exam"].includes(usage)) errors.push("usage must be both or exam");

  const image = clean(raw.image);
  if (image && !/^https:\/\//.test(image)) errors.push("image must be an https:// link");

  const question = {
    statement,
    options,
    correct,
    explanation: clean(raw.explanation),
    subject,
    topic: clean(raw.topic) || "General",
    difficulty,
    exams,
    image: image || null,
    source,
    sourceType,
    status,
    usage,
    // Saving through the editor or an import clears notes left by the migration.
    reviewNotes: [],
  };
  if (raw.id && /^[A-Za-z0-9_-]{1,60}$/.test(String(raw.id))) question.id = String(raw.id);
  return { question, errors };
}

// Minimal RFC 4180 CSV parser (quotes, escaped quotes, newlines in quotes).
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === "\"") {
        if (text[i + 1] === "\"") { field += "\""; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === "\"") inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((x) => x !== "")) rows.push(row);
  return rows;
}

// Parses pasted JSON or CSV. Returns { valid: [question], invalid: [{ index, errors, preview }] }.
export function parseImport(text) {
  const trimmed = String(text || "").trim();
  let records = [];
  if (!trimmed) return { valid: [], invalid: [], error: "Paste JSON or CSV first." };
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const data = JSON.parse(trimmed);
      records = Array.isArray(data) ? data : Array.isArray(data.questions) ? data.questions : [data];
    } catch (e) {
      return { valid: [], invalid: [], error: "This is not valid JSON: " + e.message };
    }
  } else {
    const rows = parseCsv(trimmed);
    if (rows.length < 2) return { valid: [], invalid: [], error: "CSV needs a header row and at least one question." };
    const header = rows[0].map((h) => h.trim());
    if (!header.includes("statement")) return { valid: [], invalid: [], error: "CSV header must include: " + CSV_HEADER };
    records = rows.slice(1).map((r) => {
      const o = {};
      header.forEach((h, i) => { o[h] = r[i]; });
      o.options = ["optionA", "optionB", "optionC", "optionD", "optionE", "optionF"].map((k) => o[k]).filter((v) => clean(v));
      return o;
    });
  }
  const valid = [];
  const invalid = [];
  records.forEach((r, index) => {
    const { question, errors } = normaliseQuestion(r || {});
    if (errors.length) invalid.push({ index: index + 1, errors, preview: question.statement.slice(0, 80) });
    else valid.push(question);
  });
  return { valid, invalid, error: null };
}
