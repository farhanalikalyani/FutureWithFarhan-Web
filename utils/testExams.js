// Test formats. NET details come from publicly reported figures (third-party sources),
// not from NUST itself. Confirm at ugadmissions.nust.edu.pk.

export const SIZES = [
  { id: "full", label: "Full test", ratio: 1 },
  { id: "half", label: "Half test", ratio: 0.5 },
  { id: "quick", label: "Quick set", ratio: 0.2 },
];

const one = (count) => [{ key: "all", name: "All questions", count, match: null }];

export const EXAMS = [
  {
    id: "net-eng", name: "NUST NET: Engineering and Computing", badge: "NET", color: "#173746",
    categories: ["NUST", "ECAT"], minutesPerQuestion: 0.9, negative: 0, sizes: true,
    sections: [
      { key: "math", name: "Mathematics", count: 100, match: ["math"] },
      { key: "phy", name: "Physics", count: 60, match: ["physic"] },
      { key: "eng", name: "English", count: 40, match: ["english", "verbal"] },
    ],
    facts: ["200 MCQs in 180 minutes", "No negative marking", "Mathematics 100, Physics 60, English 40"],
    note: "Questions come from the FWF question bank (category NUST first, then ECAT).",
  },
  {
    id: "net-bio", name: "NUST NET: Applied Biosciences", badge: "NET", color: "#20A779",
    categories: ["NUST", "MDCAT"], minutesPerQuestion: 0.9, negative: 0, sizes: true,
    sections: [
      { key: "bio", name: "Biology", count: 100, match: ["biolog"] },
      { key: "chem", name: "Chemistry", count: 60, match: ["chem"] },
      { key: "eng", name: "English", count: 40, match: ["english", "verbal"] },
    ],
    facts: ["Biology 50%, Chemistry 30%, English 20%", "No negative marking assumed"],
    note: "These weights come from a single third-party source. Confirm them with NUST. Questions come from category NUST, then MDCAT.",
  },
  { id: "mdcat", name: "MDCAT", badge: "MDCAT", color: "#EF4444", categories: ["MDCAT"], minutesPerQuestion: 1, negative: 0, sizes: false, sections: one(30), facts: ["30 questions, 1 minute each (practice timing)"] },
  { id: "ecat", name: "ECAT", badge: "ECAT", color: "#3B82F6", categories: ["ECAT"], minutesPerQuestion: 1, negative: 0, sizes: false, sections: one(30), facts: ["30 questions, 1 minute each (practice timing)"] },
  { id: "nts", name: "NTS", badge: "NTS", color: "#10B981", categories: ["NTS"], minutesPerQuestion: 1, negative: 0, sizes: false, sections: one(30), facts: ["30 questions, 1 minute each (practice timing)"] },
  { id: "css", name: "CSS", badge: "CSS", color: "#8B5CF6", categories: ["CSS"], minutesPerQuestion: 1, negative: 0, sizes: false, sections: one(30), facts: ["30 questions, 1 minute each (practice timing)"] },
  { id: "ppsc", name: "PPSC", badge: "PPSC", color: "#F59E0B", categories: ["PPSC"], minutesPerQuestion: 1, negative: 0, sizes: false, sections: one(30), facts: ["30 questions, 1 minute each (practice timing)"] },
  { id: "fast", name: "FAST NET", badge: "FAST", color: "#EC4899", categories: ["FAST"], minutesPerQuestion: 1, negative: 0, sizes: false, sections: one(30), facts: ["30 questions, 1 minute each (practice timing)"] },
];

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function usable(q) {
  return !!q && typeof q.question === "string" && Array.isArray(q.options) && q.options.length >= 2
    && Number.isInteger(q.correctAnswer) && q.correctAnswer >= 0 && q.correctAnswer < q.options.length;
}

function matches(q, sec) {
  if (!sec.match) return true;
  const s = String(q.subject || "").toLowerCase();
  return sec.match.some((m) => s.includes(m));
}

export function wantedCount(sec, ratio) {
  return Math.max(1, Math.round(sec.count * ratio));
}

export function availability(exam, pool, ratio) {
  const good = pool.filter(usable);
  return exam.sections.map((sec) => ({
    name: sec.name,
    wanted: wantedCount(sec, ratio),
    have: good.filter((q) => matches(q, sec)).length,
  }));
}

export function buildPaper(exam, pool, ratio) {
  const good = pool.filter(usable);
  const used = new Set();
  const sections = [];
  const questions = [];
  exam.sections.forEach((sec, si) => {
    const want = wantedCount(sec, ratio);
    const picked = [];
    exam.categories.forEach((cat) => {
      shuffle(good.filter((q) => q._cat === cat && matches(q, sec) && !used.has(q.id))).forEach((q) => {
        if (picked.length < want) { used.add(q.id); picked.push(q); }
      });
    });
    const withMeta = picked.map((q) => ({ ...q, sectionIndex: si, subject: sec.match ? sec.name : q.subject }));
    sections.push({ key: sec.key, name: sec.name, wanted: want, questions: withMeta });
    withMeta.forEach((q) => questions.push(q));
  });
  questions.forEach((q, i) => { q.n = i; });
  return { sections, questions };
}

export function totalMinutes(exam, n) {
  return Math.max(5, Math.round(n * exam.minutesPerQuestion));
}