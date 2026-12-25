// Checks constants/opportunities.js: complete entries, correct open/closed logic, and
// that the facts still appear on the organisers' live pages.
// Run: node scripts/opportunities-check.mjs   (add --offline to skip the live pages)
import { OPPORTUNITIES as all, TYPES, LEVELS, CHECKED, statusOf, sortOpportunities, daysLeft } from "../constants/opportunities.js";

let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log("FAIL", m); } };
const real = (d) => /^\d{4}-\d\d-\d\d$/.test(d) && new Date(d).toISOString().slice(0, 10) === d;
const levels = LEVELS.map(([k]) => k);

ok(real(CHECKED), "CHECKED date");
ok(new Set(all.map((o) => o.id)).size === all.length, "ids are unique");
for (const o of all) {
  for (const k of ["title", "org", "place", "about", "who"]) ok(o[k], `${o.id}: ${k}`);
  ok(TYPES.includes(o.type), `${o.id}: type`);
  ok(o.levels.length && o.levels.every((l) => levels.includes(l)), `${o.id}: levels`);
  for (const k of ["opens", "closes", "starts"]) ok(!o[k] || real(o[k]), `${o.id}: ${k}`);
  for (const u of [o.source, o.more]) ok(!u || u.startsWith("https://"), `${o.id}: link`);
  ok(!o.closes !== !o.when, `${o.id}: needs a closing date or a reason, not both`);
  ok(o.when !== "recurring" || o.last, `${o.id}: last round`);
}
const s = (id, d) => statusOf(all.find((o) => o.id === id), d);
ok(s("ucp-taakra-2027", "2027-01-15") === "open" && s("ucp-taakra-2027", "2027-01-16") === "closed", "closes after its last day");
ok(s("gsoc-2027", "2027-03-14") === "upcoming" && s("gsoc-2027", "2027-03-15") === "open", "opens on its first day");
ok(s("lumun-2027", "2027-01-03") === "open" && s("lumun-2027", "2027-01-04") === "closed", "no closing date: ends when the event starts");
ok(s("kaust-vsrp", "2030-01-01") === "open" && s("global-ugrad", "2030-01-01") === "recurring", "rolling and recurring");
ok(daysLeft("2027-01-01", "2026-12-25") === 7, "days left");
const order = sortOpportunities(all, CHECKED).map((o) => statusOf(o, CHECKED));
ok(order.join() === [...order].sort((a, b) => ["open", "upcoming", "recurring", "closed"].indexOf(a) - ["open", "upcoming", "recurring", "closed"].indexOf(b)).join(), "sorted by state");

const PROOF = {
  "umt-techverse-2027": ["27 December 2026", "Students from universities across Pakistan", "PKR 3,000 per team", "PKR 1,000 per participant"],
  "ucp-taakra-2027": ["15 Jan 2027", "3 Feb – 7 Feb 2027", "Rs 2,500", "Rs 3,500", "valid CNIC"],
  "lumun-2027": ["Rolling Allotments", "PKR 9,500", "PKR 9,000", "PKR 8,000", "2 and 10 delegates"],
  "opf-civil-2026": ["29.12.2026", "Only residents of Islamabad"],
  "opf-csr-2026": ["31.12.2026", "35,000", "2.7", "2 years"],
  "cm-it-internship": ["Pre-registration", "50,000", "Graduated in last 4 years", "Must be unemployed"],
  "tcf-office": ["throughout the year in our offices in Karachi, Lahore and Islamabad"],
  "tcf-summer-camp": ["17th April 2026", "15 – 23 years", "4th June – 17th June 2026"],
  "icpc-topi": ["30th September, 2026", "24th October and 25th October, 2026"],
  "global-ugrad": ["between 18-24 years old", "3rd or 4th semester", "Closed"],
  "cern-summer-2027": ["21/01/2027", "14/06/2027", "94 CHF", "at least 6 semesters", "Non-Member State"],
  "cern-openlab-2027": ["21/01/2027", "21/06/2027", "94 CHF", "at least 6 semesters"],
  "gsoc-2027": ["2027 Timeline", "March 15 - 18:00 UTC", "March 30 - 18:00 UTC", "February 18", "18+ years old"],
  "kaust-vsrp": ["All year round", "3.5 on a 4-point", "$1000", "6.5 overall", "2 - 6 months"],
  "imagine-cup-2027": ["February 28, 2027", "November 2, 2024", "10 unique eligible Azure services", "Student Startup"],
  "hult-prize-2027": ["between 2-4 members", "February 28th, 2027", "Register to compete"],
  "zoryan-essay-2027": ["April 12, 2027", "Grades 9–12", "750-1,000 words", "$1,000 CAD"],
  "purple-comet-2027": ["06 April 2027 through Thursday, 15 April 2027", "February 1 and continues", "as many as six students", "is a free"],
  "breakthrough-junior": ["September 15, 2026", "between the ages of 13 and 18", "$250,000"],
  "john-locke-essay": ["2026 Global Essay Prize is now closed", "students from any country", "Entry is free"],
  "commonwealth-writing": ["2026 is now officially closed", "since 1883"],
  "oist-internship": ["October 15, 2026", "4-6 month"],
  outreachy: ["$7,000", "early December 2026 to early March 2027"],
};
const flat = (t) => t.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;|&#160;|&#xa0;/gi, " ").replace(/&ndash;|&#8211;|&#x2013;/gi, "–").replace(/&rsquo;|&#8217;|&#39;|&#x27;/gi, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").toLowerCase();
async function page(url) {
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36", "Accept-Language": "en" }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const html = await r.text();
  if (/<title>\s*(Client Challenge|Just a moment)/i.test(html)) throw new Error("the site blocks scripts, read it in a browser");
  return flat(html);
}
let facts = 0, unread = 0;
if (!process.argv.includes("--offline")) {
  await Promise.all(all.map(async (o) => {
    ok(PROOF[o.id], `${o.id}: no facts to compare`);
    try {
      const text = (await Promise.all([o.source, o.more].filter(Boolean).map(page))).join(" ");
      for (const f of PROOF[o.id] || []) { facts++; ok(text.includes(flat(f)), `${o.id}: "${f}" is not on the official page now`); }
    } catch (e) { unread++; console.log("UNREAD", o.id, e.cause?.code || e.message); }
  }));
}
console.log(`${all.length} opportunities, ${facts} facts compared, ${unread} pages unread, ${bad} problems`);
process.exit(bad ? 1 : 0);
