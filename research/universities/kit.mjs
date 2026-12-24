// Small helpers for writing sourced records. Every record is created as
// "review" (Pending review): nothing here can publish anything.
//
// A source is made with src(url, title, options) and used as source("text", ...).
// The texts are short figures or names that must appear on that page. The data
// checker compares them with the saved copy of the page (see README).
export const ACCESSED = "2026-12-25";

export const slug = (s) => String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70);

export function src(org, url, title, { published = "", status = "official" } = {}) {
  return (...check) => ({ title, url, org, published, accessed: ACCESSED, status, check });
}

// First match wins, so the order matters.
const FIELD_RULES = [
  ["education", /education|b\.?ed\b|teaching/i],
  ["law", /\blaw|ll\.?b/i],
  ["computing", /comput(er|ing|ational math)|software|data science|artificial|cyber|information (tech|sec|sys|man)|bioinformatics|robotics|gaming|bbit|fintech|cloud/i],
  ["health", /mbbs|bds|nursing|pharm|physical therapy|physio|medical|audiology|optomet|public health|nutrition|health|dental|midwif|radiolog|cardiac|emergency|molecular medicine|respiratory/i],
  ["agriculture", /agri|food|horticult|agronom|entomolog|plant|soil|forest|veterinar/i],
  ["earth", /environment|geolog|geograph|geophysic|remote sensing|\bgis\b|hydrology|disaster|climate|geological/i],
  ["engineering", /engineer|mechatronic|avionic|aerospace|metallurg|electrical/i],
  ["design", /architect|design|fine art|\bbfa\b|visual|film|art history/i],
  ["media", /media|communication|journal/i],
  ["business", /business|bba|account|finance|commerce|management|marketing|supply|tourism|hospitality|entrepreneur|insurance|auditing|taxation|e-commerce/i],
  ["life", /bio|botany|zoology|microbio|genetic/i],
  ["sciences", /math|physic|chemis|statist|electronics|space|nano|materials/i],
  ["humanities", /english|urdu|arabic|persian|french|punjabi|history|philosoph|islamic|linguist|liberal|humanit|archaeolog|kashmir|translation|turkish|religio|usuluddin|literature|creative|library|archive/i],
  ["social", /.*/],
];
export const fieldOf = (name) => FIELD_RULES.find(([, re]) => re.test(name))[0];

export function uni(uniId) {
  const records = [];
  const seen = new Set();
  function add(type, title, data, sources, note = "") {
    let id = `${uniId}_${type}_${slug(title)}`;
    if (seen.has(id)) throw new Error("Duplicate record id " + id);
    seen.add(id);
    records.push({ id, uniId, type, title, data, sources: [].concat(sources), note, status: "review" });
  }
  // "Name | campus; campus | department | duration | text to look for on the page"
  function programmes(lines, source, defaults = {}) {
    lines.trim().split("\n").map((l) => l.trim()).filter(Boolean).forEach((l) => {
      const [name, campuses = "", department = "", duration = "", look = ""] = l.split("|").map((x) => x.trim());
      const { field, ...rest } = defaults;
      add("programme", name, clean({
        name, field: field || fieldOf(name), level: "Undergraduate",
        campuses: campuses ? campuses.split(";").map((x) => x.trim()) : defaults.campuses || [],
        department, duration: duration || defaults.duration || "", ...without(rest, ["campuses", "duration"]),
      }), source(look || bare(name)), defaults.note || "");
    });
  }
  return { records, add, programmes };
}
const without = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k) && k !== "note"));
export const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v != null && !(Array.isArray(v) && !v.length)));
const bare = (n) => n.replace(/^(BSc|BS|BE|BA|B\.Sc\.|Bachelor of|Bachelor in)\s+/i, "").replace(/\s*\([^)]*\)$/, "");

export const d = (label, kind, start, end, tentative = false) => ({ label, kind, start: start || "", end: end || "", tentative });
export const w = (...pairs) => pairs.map(([label, weight]) => ({ label, weight }));
export const it = (...rows) => rows.map(([label, amount, unit = ""]) => ({ label, amount, unit }));
export const sec = (...rows) => rows.map(([variant, subjects]) => ({ variant, subjects }));
