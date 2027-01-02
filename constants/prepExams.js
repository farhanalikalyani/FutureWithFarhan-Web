// The exams a student can prepare for, and where each one's material is kept.
// Only exams with real content are listed. firestore.rules repeats the ids.
//   notes     category on the Notes and Past Papers pages
//   practice  category on the MCQs page (null: no practice questions yet)
//   profileId exam in the Exam Simulator (null: no timed test yet)
//   guide     name of the exam guide (app/exam-detail.jsx)
//   shared    another test with the same subjects, whose questions are used too
export const PREP_EXAMS = [
  { id: "NET", name: "NUST NET", desc: "Engineering, computing, business and sciences at NUST", group: "entry", practice: "NUST NET", profileId: "nust-net", guide: "University Entry" },
  { id: "FAST", name: "FAST Admission Test", desc: "Computing, engineering and business at FAST-NUCES", group: "entry", practice: "FAST", profileId: "fast-nu", guide: "University Entry" },
  { id: "ECAT", name: "ECAT", desc: "Engineering at UET and other Punjab universities", group: "entry", practice: "ECAT", profileId: "uet-ecat", guide: "ECAT" },
  { id: "MDCAT", name: "MDCAT", desc: "Medical and dental colleges", group: "entry", practice: "MDCAT", profileId: "pmdc-mdcat", guide: "MDCAT" },
  { id: "NTS", name: "NTS NAT", desc: "Admission test used by many universities", group: "entry", practice: "NTS", profileId: "nts-nat", guide: "NTS" },
  { id: "COMSATS", name: "COMSATS", desc: "COMSATS entry test, NAT style", group: "entry", practice: "NTS", profileId: "comsats-nat", guide: "NTS", shared: "NTS NAT" },
  { id: "PIEAS", name: "PIEAS", desc: "Engineering and sciences at PIEAS", group: "entry", practice: "NUST NET", profileId: "pieas-test", guide: "University Entry", shared: "NUST NET" },
  { id: "Air", name: "Air University", desc: "Air University computer-based test", group: "entry", practice: "NUST NET", profileId: "air-cbt", guide: "University Entry", shared: "NUST NET" },
  { id: "Bahria", name: "Bahria University", desc: "Bahria University entry test", group: "entry", practice: "NUST NET", profileId: "bahria-buet", guide: "University Entry", shared: "NUST NET" },
  { id: "ETEA", name: "ETEA", desc: "Engineering in Khyber Pakhtunkhwa", group: "entry", practice: "ECAT", profileId: "etea-eng", guide: "ECAT", shared: "ECAT" },
  { id: "CSS", name: "CSS", desc: "Central Superior Services screening", group: "jobs", practice: "CSS", profileId: "css-practice", guide: "CSS" },
  { id: "PPSC", name: "PPSC", desc: "Punjab Public Service Commission", group: "jobs", practice: "PPSC", profileId: "ppsc-practice", guide: "PPSC" },
  { id: "FPSC", name: "FPSC", desc: "Notes and exam guide. No timed tests yet", group: "jobs", practice: null, profileId: null, guide: "FPSC" },
];

export const PREP_GROUPS = [
  { id: "entry", title: "University entry tests" },
  { id: "jobs", title: "Competitive exams" },
];

export const EDUCATION_LEVELS = ["Matric / O Level", "FSc Pre-Medical", "FSc Pre-Engineering", "ICS", "I.Com / FA", "A Level", "Bachelor's degree"];

export const findPrepExam = (id) => PREP_EXAMS.find((e) => e.id === id) || null;

// What a profile really holds: unknown or repeated exams are dropped.
// null means the student has never been asked.
export function readPrep(profile) {
  const p = profile && profile.prep;
  if (!p || typeof p !== "object") return null;
  const exams = [...new Set(Array.isArray(p.exams) ? p.exams : [])].filter(findPrepExam);
  const text = (v) => (typeof v === "string" ? v : "");
  return { exams, university: text(p.university), field: text(p.field) };
}
