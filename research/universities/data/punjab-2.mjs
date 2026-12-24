// Batch 2b: Punjab University, GCU Lahore, BZU, LCWU, KEMU, UAF
import { uni, src, d, w, it } from "../kit.mjs";

const HEC = src("Higher Education Commission", "https://www.hec.gov.pk/english/universities/pages/recognised.aspx", "HEC Recognised Universities and DAIs");

// ── University of the Punjab ──
const pu = uni("pu");
{
  const O = "University of the Punjab";
  const list = src(O, "https://pu.edu.pk/fee", "Fee Structure 2026-27, list of programmes");
  const sch = src(O, "https://pu.edu.pk/home/section/exam/9152", "Punjab University Notifications");
  pu.add("university", "Punjab University", {
    name: "University of the Punjab", short: "Punjab University", city: "Lahore", province: "Punjab", sector: "Public", hec: true,
    website: "https://pu.edu.pk", admissionUrl: "https://pu.edu.pk", address: "Quaid-e-Azam Campus, Lahore",
    about: "Large public university with campuses in Lahore, Gujranwala, Jhelum and Pothohar, and one of the widest programme lists in the country.",
    coverage: "Partial", gaps: ["Admission criteria, merit formula and dates", "Fee amounts (published as separate PDF files for each department)", "Deans and heads of department", "Graduate employment rate"],
  }, list("Quaid"));
  [["Quaid-e-Azam Campus", "Lahore", "Quaid"], ["Allama Iqbal Campus", "Lahore", "Allama-Iqbal Campus"], ["Gujranwala Campus", "Gujranwala", "Gujranwala"], ["Jhelum Campus", "Jhelum", "Jhelum"], ["Pothohar Campus", "Pothohar", "Pothohar"]]
    .forEach(([name, city, look]) => pu.add("campus", name, { name, city, province: "Punjab" }, list(look)));
  const Q = { campuses: ["Quaid-e-Azam Campus"] };
  pu.programmes(`
BSc (Hons) Agriculture | | | | Agriculture
BS Food Science and Technology | | | | Food Science
BS Agribusiness
BS Archaeology
BS French
BS History
BS Pakistan Studies
BS Philosophy
BS Physical Education
BS English Literature | | | | English
BS Clinical Psychology
BS Applied Psychology
BS Gender Studies
BS Political Science
BS International Relations
BS Social Work
BS Sociology
BS Criminology
BS Demography
BS Management
BBIT
BS Business Analytics
BS Economics
BSc Chemical Engineering
BSc Metallurgy and Materials Engineering | | | | Metallurgy
BSc Electrical Engineering
BSc Energy Engineering
BSc Industrial Engineering and Management | | | | Industrial Engineering
BS Commerce
BS E-Commerce
BS Accounting and Finance
BS Geographical Information Systems | | | | GIS
BS Disaster Management
BS Environmental Sciences
BS Tourism and Hospitality Management | | | | Tourism
BS Geography
BS Applied Geology
BS Audiology
BS Medical Laboratory Technology | | | | Medical Lab
BS Optometry and Vision Sciences | | | | Optometry
Doctor of Physical Therapy | | | 5 years | Physical Therapy
BS Human Nutrition and Dietetics | | | | Nutrition
BS Public Health
BS Information Management
BS Islamic Studies
BS Arabic
BS Botany
BS Zoology
BS Microbiology and Molecular Genetics | | | | Molecular Genetics
BS Biochemistry
BS Biotechnology
BS Computational Physics
BS Nanoscience and Nanotechnology | | | | Nanotechnology
BS Statistics
BS Biostatistics
BS Physics
BS Electronics
BS Mathematics
BS Space Science
BS Chemistry`, list, Q);
  pu.programmes(`
BBA | Quaid-e-Azam Campus; Gujranwala Campus; Jhelum Campus; Pothohar Campus
BBA Insurance and Risk Management | Allama Iqbal Campus | | | Risk Management
BBA Banking and Finance | Allama Iqbal Campus; Gujranwala Campus | | | Banking
BS Computer Science | Allama Iqbal Campus; Gujranwala Campus; Jhelum Campus
BS Data Science | Allama Iqbal Campus
BS Cyber Security | Allama Iqbal Campus
BS Information Technology | Allama Iqbal Campus; Gujranwala Campus; Pothohar Campus
BS Artificial Intelligence | Allama Iqbal Campus
BS Software Engineering | Allama Iqbal Campus
BS Persian | Allama Iqbal Campus
BS Punjabi | Allama Iqbal Campus
BS Urdu | Allama Iqbal Campus
Doctor of Pharmacy (Pharm-D) | Allama Iqbal Campus | | 5 years | Pharm
LLB | Quaid-e-Azam Campus; Gujranwala Campus; Jhelum Campus; Pothohar Campus | | | LL.B`, list);
  pu.add("scholarship", "CM Honhaar at Punjab University", { name: "Chief Minister Honhaar Undergraduate Scholarship at Punjab University", provider: "Government of Punjab", kind: "Provincial", status: "Recurring scheme, dates not announced", url: "https://scholarships.pu.edu.pk/" }, sch("Honhaar"));
}

// ── GCU Lahore ──
const gcu = uni("gcu-lahore");
{
  const O = "Government College University Lahore";
  const B = "https://gcu.edu.pk/";
  const bs = src(O, B + "admissions.php?pg=bs-program", "BS Programs, Eligibility Criteria and Admission Policy Fall 2026");
  const fee = src(O, B + "fee-structure.php", "Fee Structure", { published: "2026-07-06" });
  const aid = src(O, B + "financial-aid.php", "Financial Aid and Scholarships");
  gcu.add("university", "GCU Lahore", {
    name: "Government College University, Lahore", short: "GCU Lahore", city: "Lahore", province: "Punjab", sector: "Public", founded: "1864", hec: true,
    website: "https://gcu.edu.pk", admissionUrl: B + "admissions.php?pg=bs-program", phone: "111-000-010", address: "Lahore",
    about: "Historic public university in Lahore with a broad range of sciences, arts, languages, business and computing.",
    coverage: "Full", gaps: ["Dates for the next intake", "Fees for every programme (we recorded the ones that could be read)", "Deans and heads of department", "Graduate employment rate"],
  }, bs("Established 1864"));
  gcu.add("campus", "Lahore campus", { name: "Lahore campus", city: "Lahore", province: "Punjab" }, bs("Lahore"));
  gcu.programmes(`
BS Agriculture
BS Archive Studies
BS Art History
BS Biology
BS Biotechnology
BS Botany
BS Business Accounting and Finance
BS Business Analytics
BBA | | | | Bachelor of Business Administration
BFA Graphic Design
BFA Visual Arts
BFA Film and Digital Arts
BS Chemistry
BS Commerce
BS Computational Statistics and Data Analytics
BS Computer Science
BS Criminology
BS Digital Communication and Media
BS Disaster Management
BS Economics
B.Ed (4 years) | | | 4 years | B.Ed 04 Years
BSc Electrical Engineering
BS Electronics
BS English
BS Entrepreneurship
BS Environmental Science
BS Financial Technology
BS Food Science and Technology
BS Gender and Climate Change
BS Geography
BS Global Studies
BS History
BS Library and Information Science
BS Linguistics
BS Information Security Engineering Technology | | | | Information Security
BS International Relations
BS Islamic Studies
BS Management
BS Mathematics
BS Materials Science and Engineering | | | | Materials Science
BS Media and Communication Studies | | | | Communication Studies
BS Medical Laboratory Technology | | | | Medical Lab
BS Microbiology
BS Molecular Biology
BS Persian
BS Philosophy
BS Physical Education and Sports Sciences | | | | Physical Education
BS Physics
BS Political Science
BS Psychology
BS Public Administration
BS Public Policy
BS Punjabi
BS Remote Sensing and GIS | | | | Remote Sensing
BS Sociology
BS Statistics with Data Science
BS Translation Studies
BS Turkish
BS Urdu
BS Zoology
LLB
Doctor of Pharmacy (Pharm-D) | | | | Pharm`, bs, { campuses: ["Lahore"] });
  gcu.add("admission", "BS programmes", { scope: "BS programmes (general)", cycle: "Fall 2026", minInter: "50% in Intermediate Part I (45% for BFA)", formula: w(["Intermediate Part I", 80], ["Matric", 20]), method: "20 extra marks are added for Hifz-e-Quran.", process: "No entry test in the general formula." }, bs("50%", "45%", "80%", "20%"));
  gcu.add("admission", "Engineering", { scope: "BSc Electrical Engineering and engineering technology", cycle: "Fall 2026", minInter: "60%", tests: ["GCU test", "ECAT"], formula: w(["Academic merit (20% Matric + 80% Intermediate Part I)", 70], ["GCU test or ECAT", 30]) }, bs("60%", "70%", "30%", "ECAT"));
  gcu.add("admission", "LLB", { scope: "LLB", tests: ["LAT"], process: "Needs a valid HEC Law Admission Test score." }, bs("LAT"));
  gcu.add("fee", "Selected programmes 2026", {
    programmes: "BBA, Electrical Engineering, Computer Science", year: "Fall 2026", category: "National students",
    items: it(["BBA, morning, from the second semester", 66950, "total per semester"], ["BBA, morning, first semester", 96950, "first payment"], ["BBA, evening, from the second semester", 85000, "total per semester"], ["Electrical Engineering, from the second semester", 109550, "total per semester"], ["Electrical Engineering, first semester", 145550, "first payment"], ["Computer Science, morning, from the second semester", 100150, "total per semester"], ["Computer Science, morning, first semester", 136150, "first payment"], ["Computer Science, evening, from the second semester", 108550, "total per semester"]),
    detail: "The first semester costs more because it includes one-time charges.",
  }, fee("66,950", "96,950", "85,000", "109,550", "145,550", "100,150", "136,150", "108,550"));
  gcu.add("scholarship", "GCU financial aid", { name: "Need and merit scholarships through the Student Financial Aid Office", provider: "GCU Lahore, HEC and donors", kind: "Need-based", eligibility: "Enrolled students. Each scheme has its own rules.", contact: "sfao@gcu.edu.pk", status: "Recurring scheme, dates not announced", url: B + "financial-aid.php" }, aid("234 Millions", "sfao@gcu.edu.pk"));
}

// ── BZU ──
const bzu = uni("bzu");
{
  const O = "Bahauddin Zakariya University";
  const B = "https://bzu.edu.pk/";
  const news = src(O, B + "news.php?newsID=1521", "Admissions Open for Spring 2027", { published: "2026-12-07" });
  const pros = src(O, B + "assets/pdf/prospectus_2026.pdf", "Prospectus 2026");
  const sch = src(O, B + "scholarship-cell.php", "Scholarship Cell / Financial Aid Office");
  bzu.add("university", "BZU", {
    name: "Bahauddin Zakariya University", short: "BZU", city: "Multan", province: "Punjab", sector: "Public", founded: "1975", hec: true,
    website: "https://bzu.edu.pk", admissionUrl: B + "news.php?newsID=1521", phone: "(+92) 61 9210071", address: "Multan",
    about: "Largest public university in the Multan region, with science, agriculture, engineering, law, pharmacy, languages and social sciences.",
    coverage: "Partial", gaps: ["Most of the 116 undergraduate programmes: the list on the site loads a few at a time", "Fees (the Fall 2026 page has no readable text)", "Merit formula and most eligibility rules", "Deans and heads of department", "Graduate employment rate"],
  }, [news("9210071"), pros("1975")]);
  bzu.add("campus", "Multan campus", { name: "Multan campus", city: "Multan", province: "Punjab" }, news("Multan"));
  bzu.add("admission", "Textile Engineering", { scope: "Textile Engineering", minInter: "60%", tests: ["ECAT"] }, pros("Textile Engineering", "Minimum 60% marks in HSSC", "Valid ECAT or University Admission Test"));
  bzu.add("cycle", "Spring 2027", { name: "Spring 2027 admissions", dates: [d("Online applications close", "apply", "", "2026-12-28")], url: B + "news.php?newsID=1521" }, news("28 December 2026"));
  bzu.add("scholarship", "BZU position holder concession", { name: "Tuition fee concession for position holders", provider: "BZU", kind: "Tuition waiver", eligibility: "Position holders and other categories set by the university.", coverage: "Full or half tuition fee", covers: "Tuition", status: "Available through university admission", url: B + "scholarship-cell.php" }, sch("Position Holder Refund", "concession Full", "concession Half"));
  bzu.add("scholarship", "External schemes at BZU", { name: "CM Honhaar, HEC Need-Based, PEEF and Benazir scholarships at BZU", provider: "Government of Punjab, HEC, PEEF, BISP", kind: "Need-based", eligibility: "Set by each scheme.", coverage: "In 2024-25 the university recorded 875 Honhaar, 500 HEC Need-Based and 173 PEEF graduation-level scholars", status: "Recurring scheme, dates not announced", url: B + "scholarship-cell.php" }, sch("No. of Scholars: 875", "No. of Scholars: 500", "No. of Scholars: 173"));
  [["Career Development Center", "Career office", "Career Development Center"], ["Business Incubation Center", "Entrepreneurship", "Business Incubation Center"], ["BZU Transport System", "Transport", "BZU Transport System"], ["University Library", "Library", "University Library"]].forEach(([name, kind, look]) => bzu.add("facility", name, { campus: "Multan campus", name, kind }, news(look)));
}

// ── LCWU ──
const lcwu = uni("lcwu");
{
  const O = "Lahore College for Women University";
  const home = src(O, "https://www.lcwu.edu.pk/", "LCWU website");
  lcwu.add("university", "LCWU", {
    name: "Lahore College for Women University", short: "LCWU", city: "Lahore", province: "Punjab", sector: "Public", hec: true, website: "https://www.lcwu.edu.pk", admissionUrl: "https://www.lcwu.edu.pk/admission-notice-26.html", phone: "+92-42-99203801-9", address: "Lahore",
    about: "Public university for women in Lahore.", coverage: "Listing only", gaps: ["Programmes, criteria, fees and scholarships (still to be recorded)", "Dates: the notice page said \"Admission Closed\" when we checked"],
  }, [home("99203801"), src(O, "https://www.lcwu.edu.pk/admission-notice-26.html", "Admission Notice 2026")("Admission Closed")]);
}

// ── KEMU ──
const kemu = uni("kemu");
{
  const O = "King Edward Medical University";
  const B = "https://kemu.edu.pk/";
  const ug = src(O, B + "undergraduates-admissions/", "Undergraduates Admissions");
  const sch = src(O, B + "scholarships/", "Scholarships");
  kemu.add("university", "KEMU", {
    name: "King Edward Medical University", short: "KEMU", city: "Lahore", province: "Punjab", sector: "Public", hec: true, website: "https://kemu.edu.pk", admissionUrl: B + "undergraduates-admissions/", address: "Lahore",
    about: "Public medical university. MBBS seats are filled by the University of Health Sciences, Lahore; the university runs its own admission for allied health programmes.",
    coverage: "Partial", gaps: ["Fee amounts", "Seat numbers for each programme", "Graduate employment rate"],
  }, ug("University of Health Sciences, Lahore is an Admitting University"));
  kemu.add("campus", "Lahore campus", { name: "Lahore campus", city: "Lahore", province: "Punjab" }, ug("Lahore"));
  kemu.programmes(`
MBBS
Doctor of Physical Therapy | | | 5 years | DOCTOR OF PHYSIOTHERAPY
BSc (Hons) Allied Health Sciences | | | 4 years | ALLIED HEALTH SCIENCES
BSc (Hons) Allied Vision Sciences | | | | ALLIED VISION SCIENCES`, ug, { campuses: ["Lahore"], field: "health" });
  const f = w(["FSc Pre-Medical", 45], ["MDCAT", 45], ["Matric", 10]);
  kemu.add("admission", "MBBS", { scope: "MBBS", tests: ["MDCAT"], method: "Handled by the University of Health Sciences, Lahore for all public medical colleges in Punjab. See the UHS site for the current formula and dates." }, ug("Admitting University"));
  kemu.add("admission", "Allied Health Sciences", { scope: "BSc (Hons) Allied Health Sciences", minMatric: "60%", minInter: "65% in FSc Pre-Medical", subjects: "FSc Pre-Medical.", tests: ["MDCAT"], formula: f, process: "Punjab domicile only. Admission usually opens in October or November." }, ug("minimum of 60% marks", "minimum 65% marks", "(%age of F.Sc *0.45)", "October/November"));
  kemu.add("admission", "Doctor of Physical Therapy", { scope: "Doctor of Physical Therapy", minMatric: "60%", minInter: "60% in FSc Pre-Medical", tests: ["MDCAT"], formula: f, process: "At least 60% in the latest MDCAT. Punjab domicile only." }, ug("at least 60% marks in the latest NMDCAT", "(%age of NDMCAT *0.45)"));
  kemu.add("scholarship", "TEF 82 Foundation Scholarship 2026", { name: "TEF 82 Foundation Scholarship 2026", provider: "TEF 82 Foundation", kind: "Alumni or donor", eligibility: "MBBS students at KEMU.", status: "Verification required", url: B + "scholarships/" }, sch("TEF 82 Foundation Scholarship 2026"), "The page says the date was extended (posted 24 December 2026) but the new date is inside a file we could not read.");
}

// ── UAF ── site could not be read
const uaf = uni("uaf");
uaf.add("university", "UAF", {
  name: "University of Agriculture, Faisalabad", short: "UAF", city: "Faisalabad", province: "Punjab", sector: "Public", hec: true, website: "https://www.uaf.edu.pk",
  about: "Listed by HEC. Its website could not be read by our tools, so details are not shown here yet.", coverage: "Listing only", gaps: ["Programmes, admission criteria, fees, scholarships and dates"],
}, HEC("University of Agriculture"));

export default [pu, gcu, bzu, lcwu, kemu, uaf].flatMap((u) => u.records);
