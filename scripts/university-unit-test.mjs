// Tests of the shared University Explorer logic. Needs no server:
//   node scripts/university-unit-test.mjs
import assert from "node:assert/strict";
import { feePlans, lakh,
  recordProblems, blocking, buildSnapshot, buildIndexEntry, recordsOf, windowsStatus, admissionLabel, scholarshipStatus,
  filterUniversities, EMPTY_FILTERS, programmeDirectory, subjectOf, tableToText, textToTable, todayIso, NEXT_STATUSES, matchesQuery, SECTIONS, buildSection,
} from "../utils/uniExplorer.js";
import { loadRecords } from "../research/universities/index.mjs";

let passed = 0, failed = 0;
const check = (name, fn) => { try { fn(); passed += 1; console.log("  ✔ " + name); } catch (e) { failed += 1; console.log("  ✖ " + name + "  →  " + e.message); } };
const TODAY = "2026-12-25";
const source = { title: "Page", org: "Uni", url: "https://example.edu.pk/a", accessed: TODAY, status: "official" };
const r = (type, data, x = {}) => ({ id: "t_" + type, uniId: "t", type, title: "", data, sources: [source], note: "", status: "review", ...x });
const blocked = (rec, re) => assert.ok(blocking(rec, TODAY).some((p) => re.test(p.text)), "expected a problem like " + re);
const fine = (rec) => assert.deepEqual(blocking(rec, TODAY), []);

console.log("\nRecord checks");
const adm = (weights) => r("admission", { scope: "All", formula: weights.map((weight, i) => ({ label: "p" + i, weight })) });
check("merit weights that total 100 pass", () => fine(adm([75, 15, 10])));
check("merit weights that total 95 are blocked", () => blocked(adm([75, 10, 10]), /95, not 100/));
check("a record without a source is blocked", () => blocked(r("facility", { name: "Library", campus: "Main" }, { sources: [] }), /No source/));
check("a source without a link is blocked", () => blocked(r("facility", { name: "Library", campus: "Main" }, { sources: [{ ...source, url: "" }] }), /web address/));
check("disagreeing pages need an explanation", () => blocked(r("facility", { name: "L", campus: "M" }, { sources: [{ ...source, status: "conflict" }] }), /disagree/));
check("a javascript: link is blocked", () => blocked(r("facility", { name: "L", campus: "M", url: "javascript:alert(1)" }), /not a web address/));
check("a statistic without a definition of employment is blocked", () => blocked(r("stat", { label: "Employed", value: "90%", period: "2025", reportedBy: "Uni" }), /definition/));
check("FWF guidance cannot support a statistic", () => blocked(r("stat", { label: "a", value: "1", period: "b", reportedBy: "c", definition: "d" }, { sources: [{ ...source, url: "", status: "guidance" }] }), /guidance|web address/i));
check("a ranking needs its link", () => blocked(r("ranking", { org: "QS", year: "2026", category: "World", position: "1" }), /link/));
const sch = (x) => r("scholarship", { name: "S", provider: "P", ...x });
check("an open scholarship needs a deadline", () => blocked(sch({ status: "Currently accepting applications" }), /deadline date/));
check("an open scholarship past its deadline is blocked", () => blocked(sch({ status: "Currently accepting applications", deadlineDate: "2026-12-24" }), /deadline has passed/));

console.log("\nDates");
const win = (start, end) => [{ label: "x", kind: "apply", start, end }];
check("open on the closing day itself", () => assert.equal(windowsStatus(win("2026-12-01", TODAY), TODAY).status, "open"));
check("closed the day after", () => assert.equal(windowsStatus(win("2026-12-01", "2026-12-24"), TODAY).status, "closed"));
check("upcoming before the start", () => assert.equal(windowsStatus(win("2027-01-01", "2027-02-01"), TODAY).status, "upcoming"));
check("no dates means not confirmed, never open", () => assert.equal(admissionLabel(windowsStatus([], TODAY)), "Dates not confirmed"));
check("a start date with no closing date is not called open", () => assert.equal(windowsStatus(win("2026-01-01", ""), TODAY).status, "unknown"));
check("a published scholarship closes by itself after the deadline", () => assert.equal(scholarshipStatus({ status: "Currently accepting applications", deadlineDate: "2027-02-23" }, "2027-02-24"), "Closed"));
check("days follow Pakistan time", () => assert.equal(todayIso(new Date("2026-12-24T19:30:00Z")), TODAY));

console.log("\nWhat students can see");
const records = await loadRecords();
const as = (status) => records.map((x) => ({ ...x, status, verifiedAt: TODAY }));
check("nothing pending, verified, rejected or outdated is public", () => ["review", "verified", "rejected", "needs_update"].forEach((s) => assert.equal(buildSnapshot("nust", as(s)).count, 0)));
const nust = buildSnapshot("nust", as("published"));
check("internal details stay private", () => assert.ok(!/"check"|"history"|verifiedBy/.test(JSON.stringify(nust))));
check("no main record means no listing", () => assert.equal(buildIndexEntry(buildSnapshot("nust", as("published").filter((x) => x.type !== "university"))), null));
const ids = [...new Set(records.filter((x) => x.uniId !== "general").map((x) => x.uniId))];
const index = ids.map((id) => buildIndexEntry(buildSnapshot(id, as("published"))));
check("every university has a listing", () => assert.ok(index.every(Boolean)));
check("the list and each profile fit in one database document (1 MB)", () => {
  assert.ok(JSON.stringify(index).length < 500000, "index " + JSON.stringify(index).length);
  ids.forEach((id) => assert.ok(JSON.stringify(buildSnapshot(id, as("published"))).length < 500000, id));
});
check("each topic page fits in one database document", () => Object.keys(SECTIONS).forEach((sec) => {
  const size = JSON.stringify([...ids, "general"].map((id) => buildSection(buildSnapshot(id, as("published")), sec))).length;
  assert.ok(size < 600000, sec + " " + size);
}));
check("no lists inside lists (the database refuses them)", () => {
  const walk = (v, inList) => { if (Array.isArray(v)) { assert.ok(!inList); v.forEach((x) => walk(x, true)); } else if (v && typeof v === "object") Object.values(v).forEach((x) => walk(x, false)); };
  walk(index[0], false); ids.forEach((id) => walk(buildSnapshot(id, as("published")), false));
});
check("no empty values the database refuses", () => JSON.stringify(records, (k, v) => { assert.notEqual(v, undefined, k); return v; }));

console.log("\nSearch and filters");
const find = (f) => filterUniversities(index, { ...EMPTY_FILTERS, ...f }, TODAY).map((u) => u.uniId);
check("search by short name", () => assert.deepEqual(find({ q: "nust" }), ["nust"]));
check("search by degree finds only universities that list it", () => { const a = find({ q: "avionics" }); assert.deepEqual(a, ["nust"]); });
check("'ai' means artificial intelligence, not any word with ai", () => { assert.ok(matchesQuery("BS Artificial Intelligence", "ai")); assert.ok(!matchesQuery("Maintenance", "ai")); });
check("city includes other campuses", () => { const a = find({ city: "Karachi" }); ["nust", "fast", "iba", "bahria"].forEach((x) => assert.ok(a.includes(x), x)); });
check("sector and province combine", () => find({ sector: "Private", province: "Sindh" }).forEach((x) => assert.ok(["habib", "aku", "szabist"].includes(x), x)));
check("test filter", () => { const a = find({ test: "ECAT" }); assert.ok(a.includes("uet-lahore") && a.includes("uet-taxila") && !a.includes("nust")); });
check("open admissions are only those with a future closing date", () => { const a = find({ admission: "open" }); assert.ok(a.includes("nust") && a.includes("lums")); assert.ok(!a.includes("pieas") && !a.includes("qau") && !a.includes("air")); });
check("fee filter leaves out universities with unknown fees", () => { const a = find({ fee: "0-75000" }); assert.ok(!a.includes("lums") && a.includes("iiui")); });
check("no match gives an empty list", () => assert.deepEqual(find({ q: "zzzz" }), []));
const dir = programmeDirectory(index);
check("one programme page collects the same subject from many universities", () => { const cs = dir.filter((x) => /^computer science$/i.test(x.name)); assert.equal(cs.length, 1); assert.ok(cs[0].at.length >= 12, String(cs[0].at.length)); });
check("degree titles are stripped", () => { assert.equal(subjectOf("BE Civil Engineering"), "Civil Engineering"); assert.equal(subjectOf("Bachelor of Architecture"), "Architecture"); assert.equal(subjectOf("BSc (Hons) Agriculture"), "Agriculture"); });

console.log("\nFees in simple terms");
const feePlan = (uni, words) => feePlans(records.find((r) => r.type === "fee" && r.uniId === uni && r.data.programmes.includes(words)));
check("NUST: published semester figure, joining charges and 8 semesters", () => { const [x] = feePlan("nust", "Engineering").rows; assert.deepEqual([x.semester, x.first, x.degree, x.estimate], [221750, 266750, 221750 * 8 + 35000, false]); });
check("FAST: a rate per credit hour becomes a semester estimate", () => { const [x] = feePlan("fast", "undergraduate").rows; assert.deepEqual([x.semester, x.first, x.estimate], [194500, 244500, true]); });
check("Air University: semester charges are added to tuition", () => { const x = feePlan("air", "Computing").rows[0]; assert.deepEqual([x.semester, x.first], [151900, 187400]); });
check("five-year programmes count ten semesters", () => assert.equal(feePlan("comsats", "undergraduate").rows.find((x) => x.label === "Pharmacy").semesters, 10));
check("no first payment is claimed when joining charges are not published", () => assert.equal(feePlan("iba", "undergraduate").rows[0].first, null));
check("hostel and text-only fees give no degree cost", () => records.filter((r) => r.type === "fee" && /hostel/i.test(r.data.programmes)).forEach((r) => assert.equal(feePlans(r).rows.length, 0)));
check("amounts read the way people say them", () => assert.deepEqual([lakh(68490), lakh(221750), lakh(4088000), lakh(12500000)], ["68 thousand", "2.2 lakh", "40.9 lakh", "1.3 crore"]));

console.log("\nAdmin form");
check("tables survive being edited as text", () => { const rows = [{ label: "Tuition", amount: 216750, unit: "per semester" }]; assert.deepEqual(textToTable(tableToText(rows, ["label", "amount", "unit"]), ["label", "amount", "unit"]), rows); });
check("amounts with commas are read as numbers", () => assert.equal(textToTable("Tuition | 216,750 | x", ["label", "amount", "unit"])[0].amount, 216750));
check("only verified records can move to published", () => Object.entries(NEXT_STATUSES).forEach(([from, to]) => assert.equal(to.includes("published"), from === "verified")));
void recordProblems; void recordsOf;

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
