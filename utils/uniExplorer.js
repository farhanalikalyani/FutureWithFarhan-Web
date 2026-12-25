// University Explorer: record types, checks, and the published snapshot.
// Shared by the student pages, the admin review screen, the import script and
// the tests, so all of them agree on what a valid record is.
//
// Database layout (see docs/university-explorer/README.md):
//   uniRecords/{id}     one fact group per document, with its own sources and
//                       review status. Admins only.
//   uniPublic/{uniId}   what students read: published records of one university.
//   uniPublic/index     short summary of every university for search and filters.
//   uniPublic/sec-*     one topic across all universities (scholarships, fees...),
//                       so a topic page needs one read.
//   uniPublic/general   national scholarships, national tests, careers, labour data.

export const GENERAL_ID = "general";
export const INDEX_ID = "index";
export const NO_EMPLOYMENT_DATA = "Verified graduate employment data not publicly available.";

export const RECORD_STATUSES = {
  review: "Pending review",
  verified: "Verified",
  published: "Published",
  rejected: "Rejected",
  needs_update: "Needs updating",
};

// Allowed moves. Publishing is only possible from "verified".
export const NEXT_STATUSES = {
  review: ["verified", "rejected"],
  verified: ["published", "needs_update", "review"],
  published: ["needs_update", "verified"],
  needs_update: ["review", "rejected"],
  rejected: ["review"],
};

export const PROVINCES = [
  "Islamabad", "Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Gilgit-Baltistan", "Azad Jammu & Kashmir",
];

export const DEGREE_FIELDS = {
  engineering: { label: "Engineering", icon: "construct-outline", color: "#1F6FB2" },
  computing: { label: "Computing & IT", icon: "code-slash-outline", color: "#7C3AED" },
  health: { label: "Medicine & Health", icon: "medkit-outline", color: "#DC2626" },
  business: { label: "Business & Management", icon: "briefcase-outline", color: "#B45309" },
  sciences: { label: "Physical Sciences & Maths", icon: "calculator-outline", color: "#0E7490" },
  life: { label: "Life Sciences", icon: "leaf-outline", color: "#15803D" },
  agriculture: { label: "Agriculture & Food", icon: "nutrition-outline", color: "#4D7C0F" },
  earth: { label: "Earth & Environment", icon: "earth-outline", color: "#0F766E" },
  social: { label: "Social Sciences", icon: "people-outline", color: "#4F46E5" },
  law: { label: "Law", icon: "library-outline", color: "#7F1D1D" },
  media: { label: "Media & Communication", icon: "megaphone-outline", color: "#DB2777" },
  design: { label: "Architecture, Art & Design", icon: "color-palette-outline", color: "#C2410C" },
  humanities: { label: "Languages & Humanities", icon: "book-outline", color: "#6D28D9" },
  education: { label: "Education", icon: "school-outline", color: "#0369A1" },
};

export const SCHOLARSHIP_STATUSES = [
  "Currently accepting applications", "Upcoming", "Available through university admission",
  "Recurring scheme, dates not announced", "Closed", "Discontinued", "Verification required",
];

export const SOURCE_STATUSES = {
  official: "Read on the official page",
  reported: "Reported by the university about itself",
  conflict: "Official pages disagree",
  guidance: "FWF guidance, not an official source",
};

// kinds: text, long, number, bool, url, list (one per line), field (a DEGREE_FIELDS key),
// or an array of column names for a small table (one row per line, columns split by "|").
const DATE_COLS = ["label", "kind", "start", "end", "tentative"];
export const RECORD_TYPES = {
  university: { label: "University", fields: {
    name: "text", short: "text", city: "text", province: "text", sector: "text", founded: "text", hec: "bool",
    website: "url", admissionUrl: "url", phone: "text", email: "text", address: "text", about: "long",
    coverage: "text", gaps: "list",
  }, required: ["name", "short", "city", "province", "sector", "coverage"] },
  campus: { label: "Campus", fields: { name: "text", city: "text", province: "text", detail: "long", url: "url" }, required: ["name"] },
  programme: { label: "Degree programme", fields: {
    name: "text", field: "field", level: "text", department: "text", duration: "text", campuses: "list", url: "url",
  }, required: ["name", "field", "level"] },
  accreditation: { label: "Accreditation", fields: { body: "text", campus: "text", programmes: ["name", "batches"], detail: "long" }, required: ["body", "programmes"] },
  faculty: { label: "Faculty and leadership", fields: { name: "text", role: "text", qualification: "text", interests: "text", url: "url" }, required: ["name", "role"] },
  admission: { label: "Admission criteria", fields: {
    scope: "text", campus: "text", cycle: "text", minMatric: "text", minInter: "text", subjects: "long",
    tests: "list", formula: ["label", "weight"], method: "long", applicationFee: "text", interview: "text", process: "long",
  }, required: ["scope"] },
  cycle: { label: "Admission dates", fields: { name: "text", detail: "long", dates: DATE_COLS, url: "url" }, required: ["name"] },
  test: { label: "Entry test", fields: {
    name: "text", usedFor: "text", format: "long", sections: ["variant", "subjects"], fee: "text", minScore: "text",
    syllabusUrl: "url", sampleUrl: "url", pastPapers: "long", fwf: "text",
  }, required: ["name"] },
  scholarship: { label: "Scholarship", fields: {
    name: "text", provider: "text", kind: "text", eligibility: "long", academic: "text", financial: "text",
    coverage: "text", covers: "text", procedure: "long", documents: "text", deadline: "text", deadlineDate: "text",
    status: "text", url: "url", contact: "text",
  }, required: ["name", "provider", "status"] },
  fee: { label: "Fees", fields: {
    programmes: "text", campus: "text", year: "text", category: "text",
    items: ["label", "amount", "unit"], perSemester: "number", perCredit: "number", detail: "long",
  }, required: ["programmes", "year"] },
  stat: { label: "Employment statistic", fields: {
    label: "text", value: "text", period: "text", reportedBy: "text", independent: "bool", definition: "long", detail: "long",
  }, required: ["label", "value", "period", "reportedBy", "definition"] },
  facility: { label: "Facilities", fields: { campus: "text", name: "text", kind: "text", detail: "long", url: "url" }, required: ["name", "campus"] },
  ranking: { label: "Ranking", fields: { org: "text", year: "text", category: "text", position: "text", context: "long", url: "url" }, required: ["org", "year", "category", "position"] },
  career: { label: "Career guide", fields: {
    field: "field", roles: "list", industries: "list", government: "text", private: "text", international: "text",
    higherEducation: "text", certifications: "text", skills: "list", growth: "text", market: "long", limits: "long",
  }, required: ["field", "roles", "skills"] },
};

export const recordTitle = (r) => r.title || r.data?.name || r.data?.scope || r.data?.programmes || r.data?.label || r.id;

// ── dates ──

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const isIsoDate = (s) => ISO.test(s || "") && !Number.isNaN(Date.parse(s));
export function todayIso(now = new Date()) {
  // Pakistan time, so a deadline closes at the end of the local day.
  return new Date(now.getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10);
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function niceDate(iso) {
  if (!isIsoDate(iso)) return iso || "";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// "open" | "upcoming" | "closed" | "unknown", from application windows only.
// Nothing is ever called open unless a published closing date is still ahead.
export function windowsStatus(windows, today = todayIso()) {
  const w = (windows || []).filter((d) => isIsoDate(d.end));
  const open = w.filter((d) => d.end >= today && (!d.start || d.start <= today)).sort((a, b) => a.end.localeCompare(b.end))[0];
  if (open) return { status: "open", until: open.end, label: open.label, tentative: !!open.tentative };
  const next = w.filter((d) => d.start && d.start > today).sort((a, b) => a.start.localeCompare(b.start))[0];
  if (next) return { status: "upcoming", from: next.start, label: next.label, tentative: !!next.tentative };
  if (w.length) return { status: "closed", until: w.map((d) => d.end).sort().pop() };
  return { status: "unknown" };
}
export const applyWindows = (cycles) => (cycles || []).flatMap((c) => (c.data?.dates || []).filter((d) => d.kind === "apply"));

export function admissionLabel(s) {
  if (s.status === "open") return `Applications open until ${niceDate(s.until)}${s.tentative ? " (tentative)" : ""}`;
  if (s.status === "upcoming") return `Applications from ${niceDate(s.from)}${s.tentative ? " (tentative)" : ""}`;
  if (s.status === "closed") return "Last published cycle closed";
  return "Dates not confirmed";
}

// A scholarship is never shown as open after its deadline.
export function scholarshipStatus(data, today = todayIso()) {
  const accepting = data.status === SCHOLARSHIP_STATUSES[0];
  if (accepting && !isIsoDate(data.deadlineDate)) return "Verification required";
  if ((accepting || data.status === "Upcoming") && isIsoDate(data.deadlineDate) && data.deadlineDate < today) return "Closed";
  return data.status;
}

// ── checks ──

const isUrl = (s) => /^https?:\/\/[^\s]+$/.test(s || "");

// Returns a list of problems. "block" stops verification and publishing.
export function recordProblems(r, today = todayIso()) {
  const out = [];
  const block = (text) => out.push({ level: "block", text });
  const warn = (text) => out.push({ level: "warn", text });
  const def = RECORD_TYPES[r?.type];
  if (!def) return [{ level: "block", text: `Unknown record type "${r?.type}"` }];
  const d = r.data || {};
  if (!r.uniId) block("No university set");
  def.required.forEach((k) => {
    const v = d[k];
    if (v == null || v === "" || (Array.isArray(v) && !v.length)) block(`Missing: ${k}`);
  });
  Object.entries(d).forEach(([k, v]) => {
    const kind = def.fields[k];
    if (!kind) { block(`Unknown detail "${k}"`); return; }
    if (v == null || v === "") return;
    if (kind === "url" && !isUrl(v)) block(`${k} is not a web address`);
    if (kind === "number" && (typeof v !== "number" || !(v >= 0))) block(`${k} must be a number`);
    if (kind === "field" && !DEGREE_FIELDS[v]) block(`Unknown degree field "${v}"`);
    if (kind === "list" && !Array.isArray(v)) block(`${k} must be a list`);
    if (Array.isArray(kind) && (!Array.isArray(v) || v.some((x) => typeof x !== "object"))) block(`${k} must be a table`);
  });

  const src = r.sources || [];
  if (!src.length) block("No source");
  src.forEach((s, i) => {
    if (!s.title || !s.org) block(`Source ${i + 1} needs a title and organisation`);
    if (!SOURCE_STATUSES[s.status]) block(`Source ${i + 1} has no status`);
    if (s.status !== "guidance" && !isUrl(s.url)) block(`Source ${i + 1} needs a web address`);
    if (!isIsoDate(s.accessed)) block(`Source ${i + 1} needs the date it was read`);
    if (s.status === "guidance" && r.type !== "career") block("FWF guidance can only support career guides");
  });
  if (src.some((s) => s.status === "conflict") && !r.note) block("Official pages disagree: explain how in the note");
  else if (src.some((s) => s.status === "conflict")) warn("Official pages disagree. Students will see the note.");

  if (r.type === "university") {
    if (!["Public", "Private"].includes(d.sector)) block("Sector must be Public or Private");
    if (!PROVINCES.includes(d.province)) block("Unknown province");
    if (!["Full", "Partial", "Listing only"].includes(d.coverage)) block("Coverage must be Full, Partial or Listing only");
  }
  if (r.type === "admission" && d.formula?.length) {
    const sum = d.formula.reduce((n, x) => n + Number(x.weight || 0), 0);
    if (Math.abs(sum - 100) > 0.01) block(`Merit weights add up to ${sum}, not 100`);
  }
  if (r.type === "cycle") {
    (d.dates || []).forEach((x) => {
      if (x.start && !isIsoDate(x.start)) block(`"${x.label}": start must be YYYY-MM-DD`);
      if (x.end && !isIsoDate(x.end)) block(`"${x.label}": end must be YYYY-MM-DD`);
      if (x.start && x.end && x.start > x.end) block(`"${x.label}": ends before it starts`);
      if (!["apply", "test", "result", "classes", "other"].includes(x.kind)) block(`"${x.label}": unknown kind`);
    });
    if ((d.dates || []).length && !(d.dates || []).some((x) => (x.end || x.start || "") >= today)) warn("Every date here has passed");
  }
  if (r.type === "scholarship") {
    if (!SCHOLARSHIP_STATUSES.includes(d.status)) block("Unknown scholarship status");
    if (d.deadlineDate && !isIsoDate(d.deadlineDate)) block("Deadline date must be YYYY-MM-DD");
    if (d.status === SCHOLARSHIP_STATUSES[0]) {
      if (!d.deadlineDate) block("Accepting applications needs a deadline date from an official page");
      else if (d.deadlineDate < today) block("The deadline has passed");
    }
  }
  if (r.type === "stat" && src.some((s) => !["official", "reported", "conflict"].includes(s.status))) block("Statistics need an official or university source");
  if (r.type === "ranking" && !isUrl(d.url)) block("A ranking needs a link");
  return out;
}
export const blocking = (r, today) => recordProblems(r, today).filter((p) => p.level === "block");

// ── published snapshot ──

const day = (t) => (t?.toDate ? todayIso(t.toDate()) : typeof t === "string" ? t.slice(0, 10) : "");

// Keeps what students need. Review notes, history and checking hints stay private.
export function publicRecord(r) {
  return {
    id: r.id,
    type: r.type,
    title: recordTitle(r),
    data: r.data,
    note: r.note || "",
    verifiedOn: day(r.verifiedAt),
    sources: (r.sources || []).map(({ title, url, org, published, accessed, status }) => ({
      title, url: url || "", org, published: published || "", accessed, status,
    })),
  };
}

export function buildSnapshot(uniId, records) {
  const list = records.filter((r) => r.uniId === uniId && r.status === "published").map(publicRecord)
    .sort((a, b) => a.title.localeCompare(b.title));
  const byType = {};
  list.forEach((r) => { (byType[r.type] = byType[r.type] || []).push(r); });
  return { uniId, records: byType, count: list.length };
}
export const recordsOf = (snap, type) => snap?.records?.[type] || [];

// What a semester costs, for ranges: the record's own figure, plus any table row
// marked as a semester total or first-semester tuition for a programme.
export const TOTAL_UNITS = ["total per semester", "first-semester tuition"];
export function semesterAmounts(fee) {
  return feePlans(fee).rows.map((r) => r.semester);
}

// Turns a fee table into what a new student asks: what do I pay each semester,
// to join, and for the whole degree? Uses the university's published charges.
// Where only a rate per credit hour is published, a normal load of
// CREDITS_PER_SEMESTER is assumed and the row is marked as an estimate.
export const CREDITS_PER_SEMESTER = 16;
const FIVE_YEAR = /^(pharmacy|llb|ba\/llb|doctor of|architecture$)/i;
const REFUNDABLE = /refundable\)|security|caution/i;
const base = (label) => label.replace(/,? total$|, (from the second|first) semester$/i, "").replace(/ \(\d+[^)]*\)$/, "").trim();
const sum = (list) => list.reduce((n, i) => n + i.amount, 0);

export function feePlans(fee) {
  const d = fee.data;
  const items = (d.items || []).filter((i) => typeof i.amount === "number" && i.amount > 0);
  const unit = (u) => items.filter((i) => i.unit === u);
  const once = unit("once").filter((i) => !/degree|hostel/i.test(i.label));
  const refundable = sum(once.filter((i) => REFUNDABLE.test(i.label) && !/non-refundable/i.test(i.label)));
  // Alternatives such as "Admission charges, Law" and "Admission charges, Pharmacy": count the highest one.
  const groups = {};
  once.filter((i) => !REFUNDABLE.test(i.label) || /non-refundable/i.test(i.label)).forEach((i) => {
    const k = i.label.split(",")[0].replace(/ \(.*$/, "");
    groups[k] = Math.max(groups[k] || 0, i.amount);
  });
  const joining = Object.values(groups).reduce((a, b) => a + b, 0);
  const leaving = sum(unit("once").filter((i) => /degree/i.test(i.label)));
  const extras = unit("per semester").filter((i) => !/tuition|optional/i.test(i.label));
  const extraFirst = sum(extras.filter((i) => !/later/i.test(i.label)));
  const extraLater = sum(extras.filter((i) => !/first semester/i.test(i.label)));

  const row = (label, first, later, { estimate = false, firstPayment = null } = {}) => {
    const semesters = FIVE_YEAR.test(label) ? 10 : 8;
    // null when the table lists no joining charges: the real first bill is higher.
    const start = firstPayment ?? (joining ? first + joining + refundable : null);
    // Refundable deposits come back, so they are not part of the degree cost.
    const degree = (firstPayment ?? first + joining) + later * (semesters - 1) + leaving;
    return { label, semester: later, first: start, degree, semesters, estimate };
  };

  const rows = [];
  if (d.perSemester > 0) rows.push(row(d.programmes, d.perSemester, d.perSemester));
  else {
    unit("total per semester").forEach((i) => {
      const paid = unit("first payment").find((x) => base(x.label) === base(i.label));
      rows.push(row(base(i.label), i.amount, i.amount, { firstPayment: paid ? paid.amount : null }));
    });
    unit("first-semester tuition").forEach((i) => rows.push(row(base(i.label), i.amount + extraFirst, i.amount + extraLater)));
    const rate = d.perCredit || unit("per credit hour").find((i) => /^tuition/i.test(i.label))?.amount;
    if (!rows.length && rate > 0) {
      const t = rate * CREDITS_PER_SEMESTER;
      rows.push(row(d.programmes, t + extraFirst, t + extraLater, { estimate: true }));
    }
  }
  return { rows, refundable, joining };
}

// 221750 -> "2.2 lakh", the way fees are spoken about in Pakistan.
export function lakh(n) {
  const f = (x) => String(Math.round(x * 10) / 10);
  if (n >= 9950000) return f(n / 1e7) + " crore";
  if (n >= 99500) return f(n / 1e5) + " lakh";
  return Math.round(n / 1000) + " thousand";
}

// Topic pages: which record types each one needs.
export const SECTIONS = {
  "sec-admission": ["admission", "test", "cycle"],
  "sec-scholarship": ["scholarship"],
  "sec-fee": ["fee"],
  "sec-faculty": ["faculty", "facility"],
  "sec-stat": ["stat"],
};
export const buildSection = (snap, id) => SECTIONS[id].flatMap((t) => recordsOf(snap, t));

// One small entry per university. null when its main record is not published.
export function buildIndexEntry(snap) {
  const main = recordsOf(snap, "university")[0];
  if (!main) return null;
  const u = main.data;
  const programmes = recordsOf(snap, "programme").map((p) => ({ n: p.data.name, f: p.data.field, c: p.data.campuses || [], id: p.id }));
  const fees = recordsOf(snap, "fee").flatMap(semesterAmounts);
  const campuses = [...new Set(recordsOf(snap, "campus").map((c) => c.data.city).filter(Boolean))];
  const tests = [...new Set([
    ...recordsOf(snap, "test").map((t) => t.data.name),
    ...recordsOf(snap, "admission").flatMap((a) => a.data.tests || []),
  ])];
  return {
    uniId: snap.uniId, name: u.name, short: u.short, city: u.city, province: u.province, sector: u.sector,
    founded: u.founded || "", hec: !!u.hec, coverage: u.coverage, website: u.website || "",
    campuses, programmes, tests,
    fields: [...new Set(programmes.map((p) => p.f))],
    feeMin: fees.length ? Math.min(...fees) : null,
    feeMax: fees.length ? Math.max(...fees) : null,
    scholarships: recordsOf(snap, "scholarship").length,
    stats: recordsOf(snap, "stat").length,
    windows: applyWindows(recordsOf(snap, "cycle")),
  };
}

// ── search and filters ──

const norm = (s) => String(s || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
const ALIASES = {
  cs: "computer science", se: "software engineering", ai: "artificial intelligence", ee: "electrical engineering",
  it: "information technology", ir: "international relations", bba: "business administration", bds: "dental", ds: "data science",
};

export const EMPTY_FILTERS = {
  q: "", province: "", city: "", sector: "", field: "", test: "", admission: "", fee: "", scholarship: false,
};
export const FEE_BANDS = [
  ["", "Any fee"], ["0-75000", "Up to Rs 75,000 a semester"], ["75000-150000", "Rs 75,000 to 150,000"],
  ["150000-250000", "Rs 150,000 to 250,000"], ["250000-", "Above Rs 250,000"],
];
function matchWords(hay, q) {
  const h = " " + norm(hay) + " ";
  return norm(q).split(" ").filter(Boolean).every((w) => h.includes(w.length <= 2 ? ` ${w} ` : ` ${w}`));
}
export function matchesQuery(text, q) {
  if (!norm(q)) return true;
  const alias = ALIASES[norm(q)];
  return matchWords(text, q) || (!!alias && matchWords(text, alias));
}

export function filterUniversities(entries, f, today = todayIso()) {
  const [lo, hi] = (f.fee || "").split("-").map((x) => (x === "" ? null : Number(x)));
  return entries.filter((u) => {
    if (f.province && u.province !== f.province) return false;
    if (f.city && u.city !== f.city && !u.campuses.includes(f.city)) return false;
    if (f.sector && u.sector !== f.sector) return false;
    if (f.field && !u.fields.includes(f.field)) return false;
    if (f.test && !u.tests.includes(f.test)) return false;
    if (f.scholarship && !u.scholarships) return false;
    if (f.admission && windowsStatus(u.windows, today).status !== f.admission) return false;
    if (f.fee) {
      // Universities without confirmed fees never match a fee range.
      if (u.feeMin == null) return false;
      if (u.feeMax < (lo || 0) || (hi != null && u.feeMin > hi)) return false;
    }
    if (f.q) {
      const own = [u.name, u.short, u.city, ...u.campuses, ...u.fields.map((k) => DEGREE_FIELDS[k]?.label)].join(" | ");
      if (!matchesQuery(own, f.q) && !u.programmes.some((p) => matchesQuery(p.n, f.q))) return false;
    }
    return true;
  });
}

// Strips the degree title so the same subject can be compared across universities.
export function subjectOf(name) {
  return String(name)
    .replace(/^(Bachelor of (Science|Studies|Engineering|Arts) in|Bachelor of|Bachelor in|B\.?Sc\.?|B\.?S\.?|B\.?E\.?|BA|BSc)(\s*\((Hons|Honours)\.?\))?\s+/i, "")
    .replace(/\s*\([^)]*\)\s*$/, "").trim();
}
const subjectKey = (name) => norm(subjectOf(name)).replace(/\bengineering\b/, "engineering").replace(/ and /g, " ");

export function programmeDirectory(entries) {
  const map = {};
  entries.forEach((u) => u.programmes.forEach((p) => {
    const k = `${p.f}:${subjectKey(p.n)}`;
    if (!map[k]) map[k] = { key: k, name: subjectOf(p.n), field: p.f, at: [] };
    map[k].at.push({ uniId: u.uniId, short: u.short, name: u.name, city: u.city, programme: p.n, campuses: p.c, id: p.id });
  }));
  return Object.values(map).sort((a, b) => b.at.length - a.at.length || a.name.localeCompare(b.name));
}

// ── table text for the admin form ──

export function tableToText(rows, cols) {
  return (rows || []).map((r) => cols.map((c) => (r[c] === true ? "yes" : r[c] === false ? "no" : r[c] ?? "")).join(" | ")).join("\n");
}
export function textToTable(text, cols) {
  return String(text || "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const parts = l.split("|").map((x) => x.trim());
    const row = {};
    cols.forEach((c, i) => {
      const v = parts[i] ?? "";
      if (c === "tentative") row[c] = /^(yes|true)$/i.test(v);
      else if (c === "weight" || c === "amount") row[c] = v !== "" && !Number.isNaN(Number(v.replace(/,/g, ""))) ? Number(v.replace(/,/g, "")) : v;
      else row[c] = v;
    });
    return row;
  });
}

export const money = (n) => (typeof n === "number" ? "Rs " + n.toLocaleString("en-US") : n || "");
