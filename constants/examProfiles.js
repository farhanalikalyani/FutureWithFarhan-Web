// Default exam profiles for the Exam Simulator.
//
// These are the starting values an admin installs from Admin > Exam Profiles.
// After installation the copy in Firestore (collection "examProfiles") is the one
// the app and the Cloud Functions use, so admins can correct a rule without a deploy.
//
// Every rule shown to students carries a status:
//   "verified"   stated on an official page (see docs/exam-simulator/RESEARCH.md)
//   "derived"    arithmetic on a verified figure (e.g. 50% of 200 questions = 100)
//   "unverified" FWF default because the official source does not say; admins can change it
//
// scoringVerified: true only when the official marks per question AND the
// negative-marking rule are both published. Otherwise results say the score
// uses FWF defaults.
//
// Layouts:
//   "cbt"  computer-based test: question pane, question palette, review flags
//   "fast" FAST-NUCES style: separately timed sections, no return to a finished section
//   "omr"  paper-based test: question booklet with an OMR-style answer sheet

export const PROFILES_VERSION = "2026.12";

// Canonical subject keys used by questions and by profile sections.
export const SUBJECTS = {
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

// Exam tags a question can carry. "ALL" means usable by every exam. "SERIES" marks
// questions of the fixed full-length tests (constants/testSeries.js). No practice list or
// random paper asks for that tag, so those questions cost no reads outside their own tests.
export const EXAM_TAGS = ["ALL", "NET", "ECAT", "MDCAT", "NAT", "GAT", "FAST", "COMSATS", "CSS", "PPSC", "FPSC", "SERIES"];

export const DIFFICULTIES = ["easy", "medium", "hard"];

const NET_SOURCES = [
  { label: "NUST FAQ (200 MCQs, 3 hours, no negative marking)", url: "https://nust.edu.pk/faqs/" },
  { label: "NUST: subjects included in NET with weightings", url: "https://nust.edu.pk/admissions/undergraduates/subjects-included-in-net-with-weightings/" },
  { label: "NUST: salient features (computer- and paper-based centres)", url: "https://nust.edu.pk/admissions/undergraduates/salient-features/" },
];

const ECAT_SOURCES = [
  { label: "UET Lahore: About ECAT", url: "https://ecat.uet.edu.pk/General/Ecat" },
];

const MDCAT_SOURCES = [
  { label: "PMDC Uniform Curriculum MDCAT-2025", url: "https://pmdc.pk/Documents/Syllabus/Uniform%20Curriculum%20MDCAT-2025%20%20Final%20(26-05-2025).pdf" },
];

const NAT_SOURCES = [
  { label: "NTS NAT paper pattern and questions distribution (university-hosted copy)", url: "https://www.unique.edu.pk/Content/pdf/BordNotification/NTS%20NAT%20Paper%20Pattern%20and%20Questions%20Distribution.pdf" },
  { label: "NTS official website", url: "https://www.nts.org.pk" },
];

const FAST_SOURCES = [
  { label: "FAST-NUCES Test Pattern", url: "https://nu.edu.pk/Admissions/TestPattern" },
  { label: "FAST-NUCES Admission Test Guide", url: "https://www.nu.edu.pk/public/Downloads/TestGuide.pdf" },
];

const COMSATS_SOURCES = [
  { label: "CUI Lahore: Admissions Test (NTS)", url: "https://lahore.comsats.edu.pk/admissions/admissions-test.aspx" },
  { label: "CUI Undergraduate Guide 2025-26", url: "https://ww2.comsats.edu.pk/ro/Prospectus/UG_Prospectus/Undergraduate%20Guide%202025-26.pdf" },
  ...NAT_SOURCES,
];

const sec = (id, name, subjects, count, extra = {}) => ({ id, name, subjects, count, ...extra });

const PRACTICE_SUBJECTS = ["general-knowledge", "current-affairs", "pak-studies", "islamiyat", "english", "urdu", "everyday-science", "math", "analytical"];

const CBT_INSTRUCTIONS = [
  "Answer by clicking an option. Your answer is saved as soon as you select it.",
  "Use the question palette to jump to any question. Its colours show which questions you have answered, skipped or marked for review.",
  "\"Clear Response\" removes your answer to the current question.",
  "\"Mark for Review\" flags a question so you can come back to it. A marked question that has an answer is still counted.",
  "The timer counts down from the moment you press Start. It keeps running if you close the page, lose your connection or refresh.",
  "When the time runs out, the exam is submitted automatically with the answers you have saved.",
];

// NTS NAT Category One: the common part plus a 30-question subject part.
const natCommon = () => [
  sec("english", "English", ["english"], 20),
  sec("analytical", "Analytical", ["analytical"], 20),
  sec("quantitative", "Quantitative", ["quantitative"], 20),
];

const NAT_VARIANTS = [
  {
    id: "ie", name: "NAT-IE (Pre-Engineering)", durationMinutes: 120,
    sections: [...natCommon(), sec("physics", "Physics", ["physics"], 10), sec("chemistry", "Chemistry", ["chemistry"], 10), sec("math", "Mathematics", ["math"], 10)],
  },
  {
    id: "im", name: "NAT-IM (Pre-Medical)", durationMinutes: 120,
    sections: [...natCommon(), sec("physics", "Physics", ["physics"], 8), sec("chemistry", "Chemistry", ["chemistry"], 8), sec("biology", "Biology", ["biology"], 14)],
  },
  {
    id: "ics", name: "NAT-ICS (Computer Science)", durationMinutes: 120,
    sections: [...natCommon(), sec("physics", "Physics", ["physics"], 10), sec("computer", "Computer", ["computer"], 10), sec("math", "Mathematics", ["math"], 10)],
  },
  {
    id: "igs", name: "NAT-IGS (General Science)", durationMinutes: 120,
    sections: [...natCommon(), sec("math", "Mathematics", ["math"], 10), sec("statistics", "Statistics", ["statistics"], 10), sec("economics", "Economics", ["economics"], 10)],
  },
  {
    id: "icom", name: "NAT-ICOM (Commerce)", durationMinutes: 120,
    sections: [...natCommon(), sec("accounting", "Accounting", ["accounting"], 10), sec("commerce", "Commerce", ["commerce"], 10), sec("economics", "Economics", ["economics"], 10)],
  },
  {
    id: "ia", name: "NAT-IA (Arts)", durationMinutes: 120,
    sections: [...natCommon(), sec("islamiyat", "Islamiyat / Ethics", ["islamiyat"], 10), sec("pak-studies", "Pakistan Studies", ["pak-studies"], 10), sec("gk", "General Knowledge", ["general-knowledge"], 10)],
  },
];

const NAT_FACTS = [
  { label: "Questions", value: "90 MCQs", status: "verified" },
  { label: "Duration", value: "120 minutes", status: "verified" },
  { label: "Distribution", value: "English 20, Analytical 20, Quantitative 20, subject part 30", status: "verified" },
  { label: "Marks per question", value: "1 mark (FWF default)", status: "unverified" },
  { label: "Negative marking", value: "None applied (not stated in the NTS document)", status: "unverified" },
  { label: "On-screen interface", value: "General computer-based layout", status: "unverified" },
];

export const DEFAULT_PROFILES = [
  // ───────────────────────── NUST NET ─────────────────────────
  {
    id: "nust-net",
    exam: "NET",
    name: "NUST Entry Test (NET)",
    shortName: "NUST NET",
    conductedBy: "National University of Sciences & Technology",
    category: "University entrance",
    layout: "cbt",
    officialFormat: "Computer-based at Islamabad and Quetta, paper-based at Karachi and Gilgit",
    enabled: true,
    order: 1,
    version: PROFILES_VERSION,
    lastChecked: "2026-12-10",
    questionTags: ["NET"],
    optionsPerQuestion: 4,
    marksPerQuestion: 1,
    negativeMarks: 0,
    navigation: { mode: "free", allowBack: true, allowReview: true, allowClear: true },
    shuffleQuestions: true,
    shuffleOptions: false,
    facts: [
      { label: "Questions", value: "200 MCQs with four options each", status: "verified" },
      { label: "Duration", value: "180 minutes", status: "verified" },
      { label: "Negative marking", value: "None", status: "verified" },
      { label: "Subject weights", value: "As listed for each NET paper", status: "verified" },
      { label: "Questions per subject", value: "Weight × 200", status: "derived" },
      { label: "Marks per question", value: "1 mark (not published by NUST)", status: "unverified" },
      { label: "On-screen interface", value: "General computer-based layout. NUST's own sample test is behind a login and is not documented publicly", status: "unverified" },
    ],
    instructions: CBT_INSTRUCTIONS,
    sources: NET_SOURCES,
    variants: [
      {
        id: "engineering", name: "NET-Engineering (Engineering & Computing)", durationMinutes: 180,
        eligibility: "Pre-Engineering, Pre-Medical with additional Math, ICS",
        sections: [sec("math", "Mathematics", ["math"], 100), sec("physics", "Physics", ["physics"], 60), sec("english", "English", ["english"], 40)],
      },
      {
        id: "applied-sciences", name: "NET-Applied Sciences", durationMinutes: 180,
        eligibility: "Pre-Medical group",
        sections: [sec("biology", "Biology", ["biology"], 100), sec("chemistry", "Chemistry", ["chemistry"], 60), sec("english", "English", ["english"], 40)],
      },
      {
        id: "business", name: "NET-Business Studies & Social Sciences", durationMinutes: 180,
        eligibility: "Any group",
        sections: [sec("quant", "Quantitative Mathematics", ["basic-math", "quantitative"], 100), sec("english", "English", ["english"], 100)],
      },
      {
        id: "natural-sciences", name: "NET-Natural Sciences", durationMinutes: 180,
        eligibility: "For BS Mathematics, Physics, Chemistry",
        sections: [sec("math", "Mathematics", ["math"], 100), sec("english", "English", ["english"], 100)],
      },
      {
        id: "architecture", name: "NET-Architecture", durationMinutes: 180,
        eligibility: "Maths and Physics background",
        note: "The real Design Aptitude part may include non-MCQ tasks. FWF practises only multiple-choice questions.",
        sections: [sec("design", "Design Aptitude", ["design-aptitude"], 100), sec("math", "Mathematics", ["math"], 60), sec("english", "English", ["english"], 40)],
      },
    ],
  },

  // ───────────────────────── ECAT ─────────────────────────
  {
    id: "uet-ecat",
    exam: "ECAT",
    name: "Engineering College Admission Test (ECAT)",
    shortName: "ECAT",
    conductedBy: "UET Lahore",
    category: "Engineering entrance",
    layout: "cbt",
    officialFormat: "Described by UET as fully automated (computer- or paper-based not stated)",
    enabled: true,
    order: 2,
    version: PROFILES_VERSION,
    lastChecked: "2026-12-10",
    questionTags: ["ECAT"],
    optionsPerQuestion: 4,
    marksPerQuestion: 4,
    negativeMarks: 0,
    scoringVerified: true,
    navigation: { mode: "free", allowBack: true, allowReview: true, allowClear: true },
    shuffleQuestions: true,
    shuffleOptions: false,
    facts: [
      { label: "Duration", value: "100 minutes", status: "verified" },
      { label: "Structure", value: "10 English questions; the other 90 split equally across three subjects", status: "verified" },
      { label: "Questions per subject", value: "30 each", status: "derived" },
      { label: "Marks", value: "4 per correct answer, 400 in total", status: "verified" },
      { label: "Negative marking", value: "None in the 2026 cycle (the 2025 first test deducted 1 per wrong answer)", status: "verified" },
      { label: "On-screen interface", value: "General computer-based layout", status: "unverified" },
    ],
    instructions: CBT_INSTRUCTIONS,
    sources: ECAT_SOURCES,
    variants: [
      { id: "mpc", name: "Mathematics, Physics, Chemistry", durationMinutes: 100, sections: [sec("math", "Mathematics", ["math"], 30), sec("physics", "Physics", ["physics"], 30), sec("chemistry", "Chemistry", ["chemistry"], 30), sec("english", "English", ["english"], 10)] },
      { id: "mpcs", name: "Mathematics, Physics, Computer Science", durationMinutes: 100, sections: [sec("math", "Mathematics", ["math"], 30), sec("physics", "Physics", ["physics"], 30), sec("computer", "Computer Science", ["computer"], 30), sec("english", "English", ["english"], 10)] },
      { id: "mscs", name: "Mathematics, Statistics, Computer Science", durationMinutes: 100, sections: [sec("math", "Mathematics", ["math"], 30), sec("statistics", "Statistics", ["statistics"], 30), sec("computer", "Computer Science", ["computer"], 30), sec("english", "English", ["english"], 10)] },
      { id: "bpc", name: "Biology, Physics, Chemistry", durationMinutes: 100, sections: [sec("biology", "Biology", ["biology"], 30), sec("physics", "Physics", ["physics"], 30), sec("chemistry", "Chemistry", ["chemistry"], 30), sec("english", "English", ["english"], 10)] },
      { id: "msp", name: "Mathematics, Statistics, Physics", durationMinutes: 100, sections: [sec("math", "Mathematics", ["math"], 30), sec("statistics", "Statistics", ["statistics"], 30), sec("physics", "Physics", ["physics"], 30), sec("english", "English", ["english"], 10)] },
    ],
  },

  // ───────────────────────── MDCAT ─────────────────────────
  {
    id: "pmdc-mdcat",
    exam: "MDCAT",
    name: "Medical & Dental College Admission Test (MDCAT)",
    shortName: "MDCAT",
    conductedBy: "PMDC",
    category: "Medical entrance",
    layout: "omr",
    officialFormat: "Paper-based",
    enabled: true,
    order: 3,
    version: PROFILES_VERSION,
    lastChecked: "2026-12-10",
    questionTags: ["MDCAT"],
    optionsPerQuestion: 4,
    marksPerQuestion: 1,
    negativeMarks: 0,
    // Official PMDC difficulty mix; used when the bank has enough tagged questions.
    difficultyMix: { easy: 0.15, medium: 0.7, hard: 0.15 },
    navigation: { mode: "free", allowBack: true, allowReview: false, allowClear: true },
    shuffleQuestions: true,
    shuffleOptions: false,
    facts: [
      { label: "Questions", value: "180 MCQs", status: "verified" },
      { label: "Duration", value: "3 hours", status: "verified" },
      { label: "Format", value: "Paper-based. FWF shows a question booklet with an OMR-style answer sheet", status: "verified" },
      { label: "Negative marking", value: "None", status: "verified" },
      { label: "Distribution", value: "Biology 81, Chemistry 45, Physics 36, English 9, Logical Reasoning 9", status: "verified" },
      { label: "Difficulty mix", value: "15% easy, 70% moderate, 15% difficult", status: "verified" },
      { label: "Marks per question", value: "1 mark", status: "unverified" },
    ],
    instructions: [
      "This is a paper-based exam. On the left is the question booklet; on the right is your answer sheet.",
      "Fill one bubble per question on the answer sheet, or click an option in the booklet. Both record the same answer.",
      "\"Clear\" empties a bubble. In the real exam, check the PMDC instructions on how to correct a filled bubble.",
      "The timer keeps running if you close the page, lose your connection or refresh.",
      "When the time runs out, the paper is collected automatically with the answers you have marked.",
    ],
    sources: MDCAT_SOURCES,
    variants: [
      {
        id: "2025", name: "MDCAT (PMDC 2025 pattern)", durationMinutes: 180,
        sections: [
          sec("biology", "Biology", ["biology"], 81),
          sec("chemistry", "Chemistry", ["chemistry"], 45),
          sec("physics", "Physics", ["physics"], 36),
          sec("english", "English", ["english"], 9),
          sec("lr", "Logical Reasoning", ["logical-reasoning"], 9),
        ],
      },
    ],
  },

  // ───────────────────────── NTS NAT ─────────────────────────
  {
    id: "nts-nat",
    exam: "NAT",
    name: "NTS National Aptitude Test (NAT)",
    shortName: "NTS NAT",
    conductedBy: "National Testing Service",
    category: "Aptitude test",
    layout: "cbt",
    officialFormat: "Not stated in the NTS distribution document",
    enabled: true,
    order: 4,
    version: PROFILES_VERSION,
    lastChecked: "2026-12-10",
    questionTags: ["NAT"],
    optionsPerQuestion: 4,
    marksPerQuestion: 1,
    negativeMarks: 0,
    navigation: { mode: "free", allowBack: true, allowReview: true, allowClear: true },
    shuffleQuestions: true,
    shuffleOptions: false,
    facts: NAT_FACTS,
    instructions: CBT_INSTRUCTIONS,
    sources: NAT_SOURCES,
    variants: NAT_VARIANTS,
  },

  // ───────────────────────── NTS GAT (disabled until verified) ─────────────────────────
  {
    id: "nts-gat",
    exam: "GAT",
    name: "NTS Graduate Assessment Test (GAT General)",
    shortName: "NTS GAT",
    conductedBy: "National Testing Service",
    category: "Graduate aptitude test",
    layout: "cbt",
    officialFormat: "Not verified",
    enabled: false,
    order: 7,
    version: PROFILES_VERSION,
    lastChecked: "2026-12-10",
    questionTags: ["GAT", "NAT"],
    optionsPerQuestion: 4,
    marksPerQuestion: 1,
    negativeMarks: 0,
    navigation: { mode: "free", allowBack: true, allowReview: true, allowClear: true },
    shuffleQuestions: true,
    shuffleOptions: false,
    facts: [
      { label: "Pattern", value: "Not verified. Sources disagree on the section counts; set them here before enabling", status: "unverified" },
    ],
    instructions: CBT_INSTRUCTIONS,
    sources: [{ label: "NTS official website", url: "https://www.nts.org.pk" }],
    variants: [
      {
        id: "general", name: "GAT General (counts unverified)", durationMinutes: 120,
        sections: [sec("english", "Verbal", ["english"], 30), sec("analytical", "Analytical", ["analytical"], 40), sec("quantitative", "Quantitative", ["quantitative"], 30)],
      },
    ],
  },

  // ───────────────────────── FAST-NUCES ─────────────────────────
  {
    id: "fast-nu",
    exam: "FAST",
    name: "FAST-NUCES Admission Test",
    shortName: "FAST",
    conductedBy: "National University of Computer & Emerging Sciences",
    category: "University entrance",
    layout: "fast",
    officialFormat: "Computer-based, separately timed sections, mouse only",
    enabled: true,
    order: 5,
    version: PROFILES_VERSION,
    lastChecked: "2026-12-10",
    questionTags: ["FAST"],
    optionsPerQuestion: 5,
    marksPerQuestion: 1,
    negativeMarks: 0.25,
    navigation: { mode: "sectional", allowBack: true, allowReview: false, allowClear: true },
    shuffleQuestions: true,
    shuffleOptions: false,
    facts: [
      { label: "Sections", value: "Each section has its own time, question count and weight", status: "verified" },
      { label: "Going back", value: "You can move back and forth inside a section but can never return to a previous section", status: "verified" },
      { label: "Duration", value: "Approximately two hours", status: "verified" },
      { label: "Answer choices", value: "Usually five", status: "verified" },
      { label: "Negative marking", value: "Applies (FAST does not publish the amount). FWF deducts 0.25 of a question's marks", status: "unverified" },
      { label: "Calculators", value: "Not allowed", status: "verified" },
      { label: "Section weights", value: "As listed for each programme", status: "verified" },
      { label: "Questions and time per section", value: "FWF splits 100 questions and 120 minutes by weight", status: "unverified" },
    ],
    instructions: [
      "The test is divided into sections. Each section has its own timer, shown at the top of every page.",
      "Move inside a section with Skip Back and Skip Forward. You cannot return to a section once you leave it.",
      "\"Next Section\" appears on the last question of a section and asks you to confirm.",
      "When a section's time runs out you are moved to the next section automatically.",
      "\"Reset\" de-selects your answer. Leaving a question unanswered avoids negative marks.",
      "\"View Unanswered Questions\" lists the questions you have not answered in the current section.",
      "On the last question of the last section, \"Log Off\" ends the test. After logging off you cannot return.",
      "Calculators are not allowed in the real test. Use rough paper.",
    ],
    sources: FAST_SOURCES,
    variants: [
      {
        id: "cs-engg", name: "BS (Computing / Engineering)", durationMinutes: 120,
        sections: [
          sec("adv-math", "Advanced Mathematics", ["math"], 50, { minutes: 60 }),
          sec("basic-math", "Basic Mathematics", ["basic-math"], 20, { minutes: 24 }),
          sec("iq", "Analytical Skills & IQ", ["analytical"], 20, { minutes: 24 }),
          sec("english", "English", ["english"], 10, { minutes: 12 }),
        ],
      },
      {
        id: "business", name: "BBA & BS (AF / BA / FinTech)", durationMinutes: 102,
        note: "The real test also has an Essay Writing section (15%). It is not a multiple-choice section, so FWF leaves it out.",
        sections: [
          sec("basic-math", "Basic Mathematics", ["basic-math"], 50, { minutes: 60 }),
          sec("iq", "Analytical Skills & IQ", ["analytical"], 25, { minutes: 30 }),
          sec("english", "English", ["english"], 10, { minutes: 12 }),
        ],
      },
    ],
  },

  // ───────────────────────── COMSATS ─────────────────────────
  {
    id: "comsats-nat",
    exam: "COMSATS",
    name: "COMSATS Admission (NTS NAT)",
    shortName: "COMSATS",
    conductedBy: "COMSATS University Islamabad, through NTS",
    category: "University entrance",
    layout: "cbt",
    officialFormat: "COMSATS admits on the NTS NAT; format set by NTS",
    enabled: true,
    order: 6,
    version: PROFILES_VERSION,
    lastChecked: "2026-12-10",
    questionTags: ["NAT", "COMSATS"],
    optionsPerQuestion: 4,
    marksPerQuestion: 1,
    negativeMarks: 0,
    navigation: { mode: "free", allowBack: true, allowReview: true, allowClear: true },
    shuffleQuestions: true,
    shuffleOptions: false,
    facts: [
      { label: "Test used", value: "COMSATS undergraduate admission uses the NTS NAT; your category follows your intermediate group", status: "verified" },
      ...NAT_FACTS,
    ],
    instructions: CBT_INSTRUCTIONS,
    sources: COMSATS_SOURCES,
    variants: NAT_VARIANTS.map((v) => ({ ...v, sections: v.sections.map((s) => ({ ...s })) })),
  },

  // ─────────────── Universities with their own test ───────────────
  // Sections are the official counts, read on the pages in "sources".
  uniTest({
    id: "pieas-test", exam: "PIEAS", shortName: "PIEAS", order: 9, name: "PIEAS Admission Test", conductedBy: "PIEAS, Islamabad",
    questionTags: ["NET", "ECAT", "NAT"],
    facts: [
      { label: "Duration", value: "180 minutes", status: "verified" },
      { label: "Questions", value: "100 multiple-choice questions", status: "verified" },
      { label: "Negative marking", value: "None", status: "verified" },
    ],
    sources: [{ label: "PIEAS: written test pattern for BS programmes", url: "https://admissions.pieas.edu.pk/Admissions/Contents/WrittenTestPatternforBSPrograms2025.pdf" }],
    variants: [
      { id: "pre-eng", name: "Pre-Engineering", durationMinutes: 180, sections: [sec("math", "Mathematics", ["math"], 30), sec("physics", "Physics", ["physics"], 30), sec("chemistry", "Chemistry", ["chemistry"], 30), sec("english", "English", ["english"], 10)] },
      { id: "pre-med", name: "Pre-Medical", durationMinutes: 180, sections: [sec("math", "Mathematics (SSC level)", ["basic-math"], 30), sec("physics", "Physics", ["physics"], 30), sec("chemistry", "Chemistry", ["chemistry"], 30), sec("english", "English", ["english"], 10)] },
      { id: "ics", name: "ICS (Computer Science)", durationMinutes: 180, sections: [sec("math", "Mathematics", ["math"], 30), sec("physics", "Physics", ["physics"], 30), sec("computer", "Computer Science", ["computer"], 30), sec("english", "English", ["english"], 10)] },
    ],
  }),
  uniTest({
    id: "air-cbt", exam: "Air", shortName: "AU-CBT", order: 10, name: "Air University Computer-Based Test (AU-CBT)", conductedBy: "Air University",
    questionTags: ["NAT", "NET"],
    facts: [
      { label: "Marks per subject", value: "Out of 100, as listed for each group", status: "verified" },
      { label: "Questions", value: "FWF uses one question per mark", status: "unverified" },
      { label: "Duration", value: "Not published. FWF uses 120 minutes", status: "unverified" },
      { label: "Negative marking", value: "Not confirmed. FWF uses none", status: "unverified" },
    ],
    sources: [{ label: "Air University: prepare for the admission test", url: "https://webdata.au.edu.pk/Pages/Admission/prepare_adm_test.aspx" }],
    variants: [
      { id: "pre-eng", name: "Pre-Engineering", durationMinutes: 120, sections: [sec("analytical", "Analytical", ["analytical"], 25), sec("quantitative", "Quantitative", ["quantitative", "basic-math"], 25), sec("english", "English", ["english"], 20), sec("physics", "Physics", ["physics"], 10), sec("chemistry", "Chemistry", ["chemistry"], 10), sec("math", "Mathematics", ["math"], 10)] },
      { id: "ics", name: "ICS (Computer Science)", durationMinutes: 120, sections: [sec("analytical", "Analytical", ["analytical"], 25), sec("quantitative", "Quantitative", ["quantitative", "basic-math"], 25), sec("english", "English", ["english"], 20), sec("physics", "Physics", ["physics"], 10), sec("math", "Mathematics", ["math"], 10), sec("computer", "Computer", ["computer"], 10)] },
      { id: "pre-med", name: "Pre-Medical", durationMinutes: 120, sections: [sec("analytical", "Analytical", ["analytical"], 25), sec("english", "English", ["english"], 20), sec("biology", "Biology", ["biology"], 20), sec("quantitative", "Quantitative", ["quantitative", "basic-math"], 15), sec("physics", "Physics", ["physics"], 10), sec("chemistry", "Chemistry", ["chemistry"], 10)] },
    ],
  }),
  uniTest({
    id: "bahria-buet", exam: "Bahria", shortName: "BUET", order: 11, name: "Bahria University Entry Test (BUET)", conductedBy: "Bahria University",
    questionTags: ["NAT", "CSS"],
    facts: [
      { label: "Questions", value: "100 multiple-choice questions", status: "verified" },
      { label: "Negative marking", value: "None", status: "verified" },
      { label: "Duration", value: "Not confirmed. FWF uses 120 minutes", status: "unverified" },
    ],
    sources: [{ label: "Bahria University: BUET admission test subjects", url: "https://www.bahria.edu.pk/page/PageTemplate4?WebsiteID=1&pageContentId=4663" }],
    variants: [
      { id: "cs-eng", name: "Computer Science and Engineering", durationMinutes: 120, sections: [sec("english", "Verbal", ["english"], 30), sec("math", "Mathematics", ["math"], 30), sec("quantitative", "Quantitative", ["quantitative", "basic-math"], 15), sec("analytical", "Analytical", ["analytical"], 15), sec("physics", "Physics", ["physics"], 10)] },
      { id: "business", name: "Business, media, maritime, social sciences and law", durationMinutes: 120, sections: [sec("english", "Verbal", ["english"], 50), sec("general-knowledge", "General Knowledge", ["general-knowledge", "pak-studies"], 20), sec("quantitative", "Quantitative", ["quantitative", "basic-math"], 15), sec("analytical", "Analytical", ["analytical"], 15)] },
      { id: "medical", name: "Medical and allied", durationMinutes: 120, sections: [sec("english", "Verbal", ["english"], 25), sec("physics", "Physics", ["physics"], 25), sec("chemistry", "Chemistry", ["chemistry"], 25), sec("biology", "Biology", ["biology"], 25)] },
    ],
  }),
  uniTest({
    id: "etea-eng", exam: "ETEA", shortName: "ETEA", order: 12, name: "ETEA Engineering Entry Test", conductedBy: "ETEA, Khyber Pakhtunkhwa",
    questionTags: ["ECAT", "NET"],
    facts: [
      { label: "Subject shares", value: "Physics 40, Mathematics 35, English 15, Chemistry or Computer Science 10 (out of 100)", status: "verified" },
      { label: "Negative marking", value: "None", status: "verified" },
      { label: "Number of questions and duration", value: "FWF uses 100 questions in 120 minutes", status: "unverified" },
    ],
    sources: [{ label: "UET Peshawar undergraduate prospectus", url: "https://www.uetpeshawar.edu.pk" }],
    variants: [
      { id: "chem", name: "Engineering (with Chemistry)", durationMinutes: 120, sections: [sec("physics", "Physics", ["physics"], 40), sec("math", "Mathematics", ["math"], 35), sec("english", "English", ["english"], 15), sec("chemistry", "Chemistry", ["chemistry"], 10)] },
      { id: "cs", name: "Engineering (with Computer Science)", durationMinutes: 120, sections: [sec("physics", "Physics", ["physics"], 40), sec("math", "Mathematics", ["math"], 35), sec("english", "English", ["english"], 15), sec("computer", "Computer Science", ["computer"], 10)] },
    ],
  }),
  // ─────────────── CSS and PPSC (FWF practice formats) ───────────────
  // Carried over from the old Tests screen. These are NOT the official
  // patterns: FWF has not verified the CSS MPT or PPSC test formats, so every
  // rule below is an FWF practice default that admins can change.
  practiceProfile({
    id: "css-practice", exam: "CSS", shortName: "CSS", order: 7,
    name: "CSS practice set (FWF format)",
    conductedBy: "the Federal Public Service Commission (FPSC)",
    category: "Civil service practice",
    questionTags: ["CSS", "FPSC"],
  }),
  practiceProfile({
    id: "ppsc-practice", exam: "PPSC", shortName: "PPSC", order: 8,
    name: "PPSC practice set (FWF format)",
    conductedBy: "the Punjab Public Service Commission (PPSC)",
    category: "Public service practice",
    questionTags: ["PPSC"],
  }),
];

// A timed mixed-subject practice set, the format the old Tests screen used.
function practiceProfile(p) {
  return {
    ...p,
    layout: "cbt",
    officialFormat: "FWF practice format, not the official exam pattern",
    practiceFormat: true,
    enabled: true,
    version: PROFILES_VERSION,
    lastChecked: "2026-12-11",
    optionsPerQuestion: 4,
    marksPerQuestion: 1,
    negativeMarks: 0,
    scoringVerified: false,
    navigation: { mode: "free", allowBack: true, allowReview: true, allowClear: true },
    shuffleQuestions: true,
    shuffleOptions: false,
    facts: [
      { label: "Format", value: "FWF practice set: mixed questions, 1 minute each", status: "unverified" },
      { label: "Marking", value: "1 mark per correct answer, no negative marking (FWF default)", status: "unverified" },
      { label: "Official pattern", value: "Not modelled. Check the conducting body's website for the real test pattern.", status: "unverified" },
    ],
    instructions: CBT_INSTRUCTIONS,
    sources: [],
    variants: [
      { id: "set30", name: "Practice set: 30 questions", durationMinutes: 30, sections: [sec("mixed", "Mixed questions", PRACTICE_SUBJECTS, 30)] },
      { id: "set60", name: "Long practice set: 60 questions", durationMinutes: 60, sections: [sec("mixed", "Mixed questions", PRACTICE_SUBJECTS, 60)] },
    ],
  };
}

// A university's own test in the general computer-based layout.
function uniTest(p) {
  return {
    category: "University entrance",
    layout: "cbt",
    officialFormat: "FWF general computer-based layout",
    enabled: true,
    version: PROFILES_VERSION,
    lastChecked: "2026-12-25",
    optionsPerQuestion: 4,
    marksPerQuestion: 1,
    negativeMarks: 0,
    navigation: { mode: "free", allowBack: true, allowReview: true, allowClear: true },
    shuffleQuestions: true,
    shuffleOptions: false,
    instructions: CBT_INSTRUCTIONS,
    ...p,
  };
}

// ── helpers shared by the student and admin screens ──

// Every subject in an exam's papers.
export function examSubjects(profileId) {
  const p = DEFAULT_PROFILES.find((x) => x.id === profileId);
  return p ? [...new Set(p.variants.flatMap((v) => v.sections.flatMap((x) => x.subjects || [])))] : [];
}

export function subjectLabel(key) {
  return SUBJECTS[key] || key;
}

export function variantTotals(variant) {
  const questions = (variant.sections || []).reduce((n, s) => n + (Number(s.count) || 0), 0);
  return { questions, minutes: Number(variant.durationMinutes) || 0 };
}

export function maxMarks(profile, variant) {
  return (variant.sections || []).reduce(
    (n, s) => n + (Number(s.count) || 0) * Number(s.marks ?? profile.marksPerQuestion ?? 1),
    0
  );
}

export const STATUS_LABEL = { verified: "Verified", derived: "Derived", unverified: "Unverified" };
