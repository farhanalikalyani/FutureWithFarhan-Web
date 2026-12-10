// Subject names and the mapping used to move the old "mcqs" bank into the
// Exam Simulator bank. Keep SUBJECT_LABELS in step with SUBJECTS in
// constants/examProfiles.js (the app's copy).

const SUBJECT_LABELS = {
  "math": "Mathematics",
  "basic-math": "Basic Mathematics",
  "physics": "Physics",
  "chemistry": "Chemistry",
  "biology": "Biology",
  "english": "English",
  "computer": "Computer Science",
  "statistics": "Statistics",
  "economics": "Economics",
  "accounting": "Accounting",
  "commerce": "Commerce",
  "logical-reasoning": "Logical Reasoning",
  "analytical": "Analytical Reasoning / IQ",
  "quantitative": "Quantitative Reasoning",
  "design-aptitude": "Design Aptitude",
  "islamiyat": "Islamiyat / Ethics",
  "pak-studies": "Pakistan Studies",
  "general-knowledge": "General Knowledge",
  "current-affairs": "Current Affairs",
  "everyday-science": "Everyday Science",
  "urdu": "Urdu",
};

// Old admin categories → exam tags.
const CATEGORY_TAGS = {
  MDCAT: ["MDCAT"],
  ECAT: ["ECAT"],
  NUST: ["NET"],
  NTS: ["NAT"],
  FAST: ["FAST"],
  CSS: ["CSS"],
  PPSC: ["PPSC"],
  FPSC: ["FPSC"],
  GENERAL: ["ALL"],
};

// Old free-text subject names → subject keys. Matching is by the first rule
// whose pattern appears in the lower-cased name.
const SUBJECT_RULES = [
  [/biolog|zoolog|botan/, "biology"],
  [/chem/, "chemistry"],
  [/physic/, "physics"],
  [/statist/, "statistics"],
  [/computer|\bcs\b|\bit\b|ict/, "computer"],
  [/math|algebra|calculus|trigon|geometr|quantitative/, "math"],
  [/english|verbal|grammar|vocab|comprehension/, "english"],
  [/urdu/, "urdu"],
  [/islam|ethic/, "islamiyat"],
  [/pak.*stud|pakistan affairs|pakistan studies/, "pak-studies"],
  [/current affair/, "current-affairs"],
  [/everyday science|general science/, "everyday-science"],
  [/analytic|iq|logic|reasoning/, "analytical"],
  [/econom/, "economics"],
  [/account/, "accounting"],
  [/commerce|business/, "commerce"],
  [/general knowledge|\bgk\b|world|history|geograph/, "general-knowledge"],
];

function subjectKey(name) {
  const s = String(name || "").toLowerCase().trim();
  if (SUBJECT_LABELS[s]) return s;
  const rule = SUBJECT_RULES.find(([re]) => re.test(s));
  return rule ? rule[1] : null;
}

function categoryTags(category) {
  return CATEGORY_TAGS[String(category || "").toUpperCase().trim()] || ["ALL"];
}

function subjectLabel(key) {
  return SUBJECT_LABELS[key] || key || "Other";
}

module.exports = {SUBJECT_LABELS, subjectKey, categoryTags, subjectLabel};
