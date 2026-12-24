// Validation and import parsing for the Exam Simulator question bank.
//
// JSON import: an array of objects like
// {
//   "statement": "If $f(x)=x^2$, then $f'(3)$ is",
//   "options": ["3", "6", "9", "12"],          // or [{ "id": "A", "text": "3" }, ...]
//   "correct": "B",                            // option letter (or 0-based index)
//   "explanation": "f'(x)=2x, so f'(3)=6.",
//   "subject": "math",                         // a key from SUBJECTS in constants/examProfiles.js
//   "chapter": "Calculus",                     // optional, groups topics
//   "topic": "Differentiation",
//   "stream": "Engineering/Computing",         // optional
//   "difficulty": "easy",                      // easy | medium | hard
//   "exams": ["NET", "ECAT"],                  // or "ALL"
//   "image": "https://...",                    // optional
//   "source": "FWF original",                  // where it came from
//   "sourceType": "original",                  // sample | original | past-paper
//   "status": "review",                        // draft | review (publishing happens in the app, after verification)
//   "usage": "both"                            // both (practice and exams) | exam (exams only)
// }
//
// CSV import: a header row with
// statement,optionA,optionB,optionC,optionD,optionE,correct,explanation,subject,chapter,topic,difficulty,exams,image,source,sourceType,status,usage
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

// The review workflow. Only "published" questions reach students.
export const QUESTION_STATUSES = {
  draft: "Draft",
  review: "Under review",
  verified: "Verified",
  published: "Published",
};

const norm = (t) => String(t || "").toLowerCase().replace(/\s+/g, " ").replace(/[^\p{L}\p{N} ]/gu, "").trim();

// Counts $ signs that are not escaped (\$). An odd count means a formula is not closed.
function unbalancedMath(t) {
  const n = (String(t || "").match(/(^|[^\\])\$/g) || []).length;
  return n % 2 === 1;
}

// Normalised statement, for spotting the same question entered twice.
export function statementKey(q) {
  return norm(q && q.statement);
}

// Problems an admin should see before verifying a question.
//   level "block": cannot be verified until fixed
//   level "warn":  worth checking, does not block
// key: the answer key ({correct, explanation}) when loaded; stats: from
// examQuestionStats; duplicateOf: id of another question with the same text.
export function qualityIssues(q, { key, stats, duplicateOf } = {}) {
  const out = [];
  const block = (text) => out.push({ level: "block", text });
  const warn = (text) => out.push({ level: "warn", text });
  const options = q.options || [];

  if (String(q.statement || "").trim().length < 10) block("The question text is very short.");
  if (options.length < 2) block("Fewer than two options.");
  // Signs and brackets matter in options: 3 and -3, or (1, 2) and [1, 2), differ.
  const texts = options.map((o) => String(o.text || "").replace(/\s+/g, " ").trim());
  if (new Set(texts).size !== texts.length) block("Two options have the same text.");
  if ([q.statement, ...options.map((o) => o.text)].some(unbalancedMath)) block("A formula is not closed (odd number of $ signs).");
  if (q.image && !/^https:\/\//.test(q.image)) block("The image link is not https.");
  if (q.sourceType === "past-paper" && !/\b(19|20)\d{2}\b/.test(q.source || "")) block("Past-paper question without a year in its source.");
  (q.reviewNotes || []).forEach((n) => block("Review note: " + n));
  if (duplicateOf) warn("Same text as question " + duplicateOf + ".");
  if (q.sourceType !== "sample" && !String(q.source || "").trim()) warn("No source given.");
  if (!q.topic || q.topic === "General") warn("No specific topic, so it cannot count towards topic analysis.");
  if (q.status === "published" && !q.verifiedAt) warn("Published without a recorded verification (older or moved question).");

  if (key === null) block("No answer key.");
  if (key) {
    if (!options.some((o) => o.id === key.correct)) block("The answer key points to an option that does not exist.");
    if (!String(key.explanation || "").trim()) warn("No explanation for students.");
    else if (unbalancedMath(key.explanation)) block("A formula in the explanation is not closed.");
  }

  if (stats && stats.attempts >= 20) {
    const rate = stats.correct / stats.attempts;
    const picks = Object.entries(stats.picks || {}).sort((a, b) => b[1] - a[1]);
    const [top, topN] = picks[0] || [];
    const keyLetter = key ? key.correct : null;
    if (keyLetter && top && top !== keyLetter && topN / stats.attempts >= 0.5) {
      warn(`${Math.round((100 * topN) / stats.attempts)}% of students choose ${top}, but the key says ${keyLetter}. Check the key.`);
    } else if (rate < 0.15) {
      warn(`Only ${Math.round(rate * 100)}% of ${stats.attempts} answers are correct. Check the key and wording.`);
    }
  }
  return out;
}

export const CSV_HEADER =
  "statement,optionA,optionB,optionC,optionD,optionE,correct,explanation,subject,chapter,topic,difficulty,exams,image,source,sourceType,status,usage";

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

  // New and edited questions enter the workflow as a draft or under review.
  // "verified" and "published" are set only by the review buttons in the admin
  // Question Bank, so an import or an edit can never skip the check.
  let status = clean(raw.status || "review").toLowerCase();
  if (status === "published" || status === "verified") status = "review";
  if (!["draft", "review"].includes(status)) errors.push("status must be draft or review");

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
    chapter: clean(raw.chapter).slice(0, 80),
    topic: clean(raw.topic) || "General",
    stream: clean(raw.stream).slice(0, 60),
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
