// Checks the University Explorer research files.
//
//   node scripts/university-data-check.mjs                    structure, sources, dates, weights
//   node scripts/university-data-check.mjs --pages <folder>   also looks for each figure on the
//                                                             saved copy of its official page
//
// <folder> holds the saved pages as JSON files: { url, text } or { url, lines }.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadRecords } from "../research/universities/index.mjs";
import { recordProblems, RECORD_TYPES, DEGREE_FIELDS } from "../utils/uniExplorer.js";

const args = process.argv.slice(2);
const folders = args.flatMap((a, i) => (a === "--pages" ? [args[i + 1]] : []));
const records = await loadRecords();
let errors = 0;
const fail = (id, text) => { errors += 1; console.log(`  ✖ ${id}: ${text}`); };

const ids = new Set();
records.forEach((r) => {
  if (ids.has(r.id)) fail(r.id, "duplicate id");
  ids.add(r.id);
  if (r.status !== "review") fail(r.id, "research files may only hold records pending review");
  if (r.id.length > 200 || r.id.includes("/")) fail(r.id, "bad id");
  recordProblems(r, r.sources[0]?.accessed).filter((p) => p.level === "block").forEach((p) => fail(r.id, p.text));
});
const unis = new Set(records.filter((r) => r.type === "university").map((r) => r.uniId));
records.forEach((r) => { if (r.uniId !== "general" && !unis.has(r.uniId)) fail(r.id, "its university has no main record"); });

const norm = (s) => String(s).toLowerCase().replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\u00a0/g, " ").replace(/[‐-―]/g, "-").replace(/[‘’]/g, "'").replace(/&amp;/g, "&").replace(/ and /g, " & ").replace(/ %/g, "%").replace(/\s+/g, " ");
const clean = (u) => decodeURIComponent(u).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").toLowerCase();
let found = 0, unchecked = 0;
if (folders.length) {
  const pages = {};
  folders.forEach((f) => readdirSync(f).filter((n) => n.endsWith(".json")).forEach((n) => {
    const p = JSON.parse(readFileSync(join(f, n), "utf8"));
    if (p.status && p.status !== 200) return;
    const key = clean(p.url);
    pages[key] = (pages[key] || "") + " " + norm(p.text || (p.lines || []).join(" "));
  }));
  records.forEach((r) => r.sources.forEach((s) => {
    if (s.status === "guidance") return;
    const page = pages[clean(s.url)];
    if (!page) { fail(r.id, "no saved page for " + s.url); return; }
    if (!s.check?.length) { unchecked += 1; fail(r.id, "nothing to look for on " + s.url); }
    (s.check || []).forEach((c) => { if (page.includes(norm(c))) found += 1; else fail(r.id, `"${c}" is not on ${s.url}`); });
  }));
}

const count = (list, key) => list.reduce((m, r) => { const k = key(r); m[k] = (m[k] || 0) + 1; return m; }, {});
console.log("\nRecords by type:");
Object.entries(count(records, (r) => r.type)).forEach(([k, n]) => console.log(`  ${RECORD_TYPES[k].label.padEnd(26)}${n}`));
if (args.includes("--fields")) {
  Object.keys(DEGREE_FIELDS).forEach((f) => console.log(`\n${f}: ` + [...new Set(records.filter((r) => r.type === "programme" && r.data.field === f).map((r) => r.data.name))].join("; ")));
}
console.log(`\n${records.length} records, ${unis.size} universities, ${found} figures and names found on their official page, ${errors} problems.`);
process.exit(errors ? 1 : 0);
