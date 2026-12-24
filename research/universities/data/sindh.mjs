// Batch 3: Karachi
import { uni, src, d, w, it } from "../kit.mjs";

const HEC = src("Higher Education Commission", "https://www.hec.gov.pk/english/universities/pages/recognised.aspx", "HEC Recognised Universities and DAIs");
const HERE = { city: "Karachi", province: "Sindh" };
void w;

// ── NED ──
const ned = uni("ned");
{
  const O = "NED University of Engineering and Technology";
  const adm = src(O, "https://www.neduet.edu.pk/admission", "Undergraduate Admissions 2026");
  const sch = src(O, "https://www.neduet.edu.pk/scholarships-NED", "Scholarships");
  ned.add("university", "NED", {
    name: "NED University of Engineering & Technology", short: "NED", ...HERE, sector: "Public", hec: true, website: "https://www.neduet.edu.pk", admissionUrl: "https://www.neduet.edu.pk/admission", phone: "(92-21) 99261261-8", email: "registrar@neduet.edu.pk", address: "University Road, Karachi",
    about: "Public engineering university in Karachi, with a second campus in Thar (TIEST).", coverage: "Partial",
    gaps: ["Programme list from the university's own site (see the PEC list under accreditation)", "Merit formula: we could not confirm it on an official page", "Fees", "Dates for the 2027 intake", "Graduate employment rate"],
  }, adm("registrar@neduet.edu.pk"));
  ned.add("campus", "Karachi main campus", { name: "Karachi main campus", ...HERE }, adm("NED University"));
  ned.add("campus", "Thar campus (TIEST)", { name: "Thar campus (TIEST)", city: "Tharparkar", province: "Sindh" }, adm("THAR (TIEST) CAMPUS"));
  ned.add("admission", "BE and BS programmes", { scope: "BE and BS programmes", cycle: "2026 (closed)", minInter: "60% for BE, 50% for BS", tests: ["NED test"], method: "The university cancelled admissions below these HSC marks in 2026. We could not confirm the merit formula." }, adm("below 50% in BS and 60% in BE for HSC marks"));
  ned.add("test", "NED test", { name: "NED test", usedFor: "BE and BS programmes", format: "Pre-Admission Entry Test, held in several phases in 2026. We could not confirm the paper pattern.", syllabusUrl: "https://www.neduet.edu.pk/admission", pastPapers: "We found no official past papers." }, adm("Pre-Admission Entry Test 2026"));
  ned.add("scholarship", "NED scholarships", { name: "Scholarships through NED", provider: "NED and donors", kind: "Need-based", eligibility: "Enrolled students. Each scheme has its own rules.", status: "Recurring scheme, dates not announced", url: "https://www.neduet.edu.pk/scholarships-NED" }, sch("Scholarship"));
}

// ── IBA Karachi ──
const iba = uni("iba");
{
  const O = "Institute of Business Administration, Karachi";
  const B = "https://www.iba.edu.pk/";
  const list = src(O, B + "undergraduate.php", "Undergraduate Programs");
  const fee = src(O, B + "fee-structure.php", "Fee Structure 2026-27");
  const aid = src(O, B + "financialassistance/", "Financial Assistance");
  const deans = src(O, B + "deans.php", "Deans");
  const R = "https://cdc.iba.edu.pk/News/cdc-annual-impact-report-";
  const r1 = src(O, R + "may2024-may2025.pdf", "CDC Annual Impact Report May 2024 to May 2025", { status: "reported" });
  const r2 = src(O, R + "jan2025-jun2025.pdf", "CDC Impact Report January to June 2025", { status: "conflict" });
  const r3 = src(O, R + "jul2025-dec2025.pdf", "CDC Impact Report July to December 2025", { status: "conflict" });
  iba.add("university", "IBA Karachi", {
    name: "Institute of Business Administration, Karachi", short: "IBA Karachi", ...HERE, sector: "Public", hec: true, website: "https://www.iba.edu.pk", admissionUrl: "https://admissions.iba.edu.pk/", address: "University Road, Karachi",
    about: "Public institute known for business. Also offers computing, economics, mathematics and social sciences.", coverage: "Partial",
    gaps: ["Minimum marks, test pattern and dates (the admission pages could not be read)"],
  }, list("IBA"));
  iba.add("campus", "Karachi campus", { name: "Karachi campus", ...HERE }, list("Karachi"));
  iba.programmes(`
BBA | | School of Business Studies
BS Business Analytics | | School of Business Studies
BS Accounting and Finance | | School of Business Studies | | Accounting & Finance
BS Computer Science | | School of Mathematics and Computer Science | | Computer Science
BS Economics | | School of Economics and Social Sciences
BS Economics and Mathematics | | School of Economics and Social Sciences
BS Mathematics | | School of Mathematics and Computer Science
BS Social Sciences and Liberal Arts | | School of Economics and Social Sciences`, list, { campuses: ["Karachi"], duration: "4 years" });
  iba.programmes("BS Economics and Data Science", fee, { campuses: ["Karachi"], duration: "4 years" });
  iba.add("accreditation", "AACSB", { body: "AACSB", campus: "Karachi", programmes: [{ name: "School of Business Studies", batches: "Since February 2025" }], detail: "The School of Business Studies earned AACSB accreditation in February 2025, according to IBA." }, deans("AACSB accreditation in February 2025"));
  iba.add("fee", "Undergraduate 2026-27", {
    programmes: "All undergraduate programmes", year: "2026-27", category: "National students", perCredit: 31500,
    items: it(["Tuition", 31500, "per credit hour"], ["Student activity charges", 7000, "per semester"]),
    detail: "Charged by credit hour, so the semester total depends on the courses taken. Admission, hostel, transport and sales tax are extra: see the page.",
  }, fee("31,500", "7,000"));
  iba.add("scholarship", "IBA financial assistance", { name: "Need-based scholarships, Qarz-e-Hasna and fee instalments", provider: "IBA Karachi and donors", kind: "Need-based", eligibility: "Students who show financial need.", coverage: "IBA says about 43% of students received support in 2025-26", status: "Available through university admission", url: B + "financialassistance/" }, aid("Approximately 43%", "Qarz-e-Hasna"));
  iba.add("scholarship", "National Talent Hunt Program", { name: "National Talent Hunt Program", provider: "IBA Karachi", kind: "Need-based", status: "Recurring scheme, dates not announced", url: B + "financialassistance/" }, aid("National Talent Hunt Program"));
  [["Dr. Abdullah Z. Sheikh", "Dean, School of Business Studies", "", "Human resource management, organisational behaviour"], ["Dr. Yaqoob Khan Bangash", "Dean, School of Economics and Social Sciences", "Doctorate in Modern History, University of Oxford", "Modern history"], ["Dr. Shakeel A. Khoja", "Dean, School of Mathematics and Computer Science", "PhD, University of Southampton", ""]]
    .forEach(([name, role, qualification, interests]) => iba.add("faculty", name, { name, role, qualification, interests, url: B + "deans.php" }, deans(name)));
  iba.add("stat", "Class of 2024 placement", {
    label: "Class of 2024: successful placement or placement in process", value: "86%", period: "Class of 2024, survey of December 2024", reportedBy: "IBA Career Development Center", independent: false,
    definition: "IBA counts \"successful placement\" and \"placement in process\" together, so this is not the share of graduates already in a job.",
    detail: "The report covers 1,205 graduates. It gives an average salary of Rs 115,000 for undergraduates, also reported by the university.",
  }, r1("86%", "Placement in process", "1205", "115,000", "Placement Survey conducted in December 2024"));
  iba.add("stat", "2025 graduates placement", {
    label: "2025 graduates: placement", value: "76% or 86%", period: "2025 graduates", reportedBy: "IBA Career Development Center", independent: false,
    definition: "Not explained in the newsletters.", detail: "Two IBA newsletters give different figures for 2025 graduates.",
  }, [r2("2025 Graduate Placement Stats 86%"), r3("2025 Graduate Placement Stats 76%")], "January to June 2025 says 86%, July to December 2025 says 76%. Ask IBA which is final before publishing.");
}

// ── Habib ──
const habib = uni("habib");
{
  const O = "Habib University";
  const B = "https://habib.edu.pk/";
  const list = src(O, B + "academics/", "Academics");
  const nat = src(O, B + "admissions/national-examination-boards/", "Admissions, National Examination Boards");
  const adm = src(O, B + "admissions/", "Habib University Admissions 2027");
  const fin = src(O, B + "admissions/student-finance/", "Student Finance");
  const test = src(O, B + "admissions/international-examination-board/entrance-examination/", "Entrance Examination");
  const car = src(O, B + "career-services/", "Office of Career Services");
  habib.add("university", "Habib University", {
    name: "Habib University", short: "Habib", ...HERE, sector: "Private", hec: true, website: "https://habib.edu.pk", admissionUrl: B + "admissions/", phone: "+92 21 111 042242", email: "tops@habib.edu.pk", address: "Karachi",
    about: "Private liberal arts and sciences university with six undergraduate programmes and a shared core curriculum.", coverage: "Partial",
    gaps: ["Application deadline for Fall 2027", "Fees", "Minimum marks", "Graduate employment rate"],
  }, [nat("111 042242", "tops@habib.edu.pk"), adm("Admissions 2027")]);
  habib.add("campus", "Karachi campus", { name: "Karachi campus", ...HERE }, list("Pakistan"));
  habib.programmes(`
BS Computer Science | | Dhanani School of Science and Engineering
BS Computer Engineering | | Dhanani School of Science and Engineering
BS Electrical Engineering | | Dhanani School of Science and Engineering
BSc Social Development and Policy | | School of Arts, Humanities and Social Sciences
BA Communication and Design | | School of Arts, Humanities and Social Sciences
BA Comparative Humanities | | School of Arts, Humanities and Social Sciences`, list, { campuses: ["Karachi"] });
  habib.add("admission", "All programmes", { scope: "All undergraduate programmes", cycle: "Fall 2027", tests: ["Habib test", "SAT"], method: "The university can exempt applicants from its test on grades or SAT score. It does not publish an aggregate formula." }, test("SAT"));
  habib.add("test", "Habib test", { name: "Habib test", usedFor: "All undergraduate programmes", format: "Computer-based entrance examination with mathematics, English and an essay. Science and engineering applicants take advanced mathematics; arts and social science applicants take arithmetic.", syllabusUrl: B + "admissions/international-examination-board/entrance-examination/", pastPapers: "We found no official past papers." }, test("English", "Arithmetic"));
  habib.add("scholarship", "HU TOPS", { name: "HU TOPS", provider: "Habib University", kind: "Need-based", eligibility: "Students from national examination boards.", coverage: "Fully funded", status: "Available through university admission", contact: "tops@habib.edu.pk", url: B + "admissions/national-examination-boards/" }, nat("HU TOPS", "fully funded program"));
  habib.add("scholarship", "HU EOP", { name: "HU Equal Opportunity Program (EOP)", provider: "Habib University", kind: "Need-based", eligibility: "Academically bright students from national boards, whatever their background.", status: "Available through university admission", url: B + "admissions/national-examination-boards/" }, nat("HU EOP", "Equal Opportunity Program"));
  habib.add("scholarship", "Habib merit scholarships", { name: "Yohsin, Excellence and Merit scholarships", provider: "Habib University", kind: "Merit", eligibility: "Decided at admission.", coverage: "Yohsin 100%, Excellence 60% to 80%, Merit up to 50%", covers: "Tuition and lab or studio fees", status: "Available through university admission", url: B + "admissions/student-finance/" }, fin("Yohsin", "Excellence", "50%"));
  habib.add("facility", "Office of Career Services", { campus: "Karachi campus", name: "Office of Career Services", kind: "Career office", url: B + "career-services/" }, car("Career Services"));
}

// ── AKU ──
const aku = uni("aku");
{
  const O = "Aga Khan University";
  const B = "https://www.aku.edu/admissions/";
  const mbbs = src(O, B + "mbbs/Pages/home.aspx", "MBBS Admissions");
  const bscn = src(O, B + "bscn/Pages/home.aspx", "BScN Admissions");
  const bs = src(O, B + "bs/Pages/home.aspx", "Bachelor of Studies in Arts and Sciences");
  const aid = src(O, B + "fees-and-funding/Pages/financial-assistance-pk.aspx", "Financial Assistance, Pakistan");
  aku.add("university", "AKU", {
    name: "Aga Khan University", short: "AKU", ...HERE, sector: "Private", hec: true, website: "https://www.aku.edu", admissionUrl: B + "Pages/ug.aspx", phone: "+92 21 3486 4410", email: "mbbs.query@aku.edu", address: "Stadium Road, Karachi",
    about: "Private university known for medicine and nursing, with a newer arts and sciences degree. Its hospital is on the same campus.", coverage: "Partial",
    gaps: ["Fee amounts", "Admission test pattern", "Merit weights: AKU does not publish a formula", "Graduate employment rate"],
  }, mbbs("mbbs.query@aku.edu"));
  aku.add("campus", "Karachi campus", { name: "Karachi campus", ...HERE }, mbbs("Karachi"));
  aku.programmes("MBBS | | Medical College | 5 years", mbbs, { campuses: ["Karachi"] });
  aku.programmes("Bachelor of Science in Nursing | | School of Nursing and Midwifery | 4 years", bscn, { campuses: ["Karachi"], field: "health" });
  aku.programmes("Bachelor of Studies in Arts and Sciences | | Faculty of Arts and Sciences | 4 years | Arts and Sciences", bs, { campuses: ["Karachi"], field: "humanities" });
  aku.add("admission", "Nursing", { scope: "Bachelor of Science in Nursing", cycle: "2026-27 (closed)", minInter: "50% in HSSC Pre-Medical", subjects: "Pre-Medical.", process: "Applicants must be 14 to 35 years old on 1 January 2027." }, bscn("minimum of 50%", "14 years to 35 years"));
  aku.add("admission", "Arts and Sciences", { scope: "Bachelor of Studies in Arts and Sciences", cycle: "2026-27", subjects: "No specific subjects required.", tests: ["AKU test", "SAT"], method: "Needs-blind: the decision does not consider whether you can pay." }, bs("no specific subject requirements", "SAT I", "needs-blind"));
  aku.add("cycle", "Arts and Sciences 2026-27", { name: "Arts and Sciences, 2026-27 cycle", dates: [d("Application deadline", "apply", "", "2027-01-12")], url: B + "bs/Pages/home.aspx" }, bs("January 12, 2027"));
  aku.add("cycle", "MBBS and nursing 2026-27", { name: "MBBS and Nursing, 2026-27 cycle", detail: "This cycle is over.", dates: [d("Application deadline", "apply", "", "2026-05-13")], url: B + "bscn/Pages/home.aspx" }, bscn("May 13 , 2026"));
  aku.add("scholarship", "AKU financial assistance", { name: "AKU financial assistance", provider: "Aga Khan University", kind: "Need-based", eligibility: "Admitted students who show financial need.", coverage: "A mix of grant and interest-free loan", status: "Available through university admission", url: B + "fees-and-funding/Pages/financial-assistance-pk.aspx" }, aid("grant", "loan"));
}

// ── Karachi University ──
const ku = uni("ku");
{
  const O = "University of Karachi";
  const B = "https://www.uok.edu.pk/";
  const home = src(O, B, "University of Karachi website");
  const adm = src(O, B + "admissions", "Admissions 2027");
  const sfao = src(O, B + "sfao", "Students Financial Aid Office");
  ku.add("university", "Karachi University", {
    name: "University of Karachi", short: "Karachi University", ...HERE, sector: "Public", founded: "1951", hec: true, website: "https://www.uok.edu.pk", admissionUrl: B + "admissions", email: "admissions@uok.edu.pk", address: "University Road, Karachi 75270",
    about: "One of the largest public universities in Pakistan: nine faculties and 53 departments on a 1,279-acre campus.", coverage: "Partial",
    gaps: ["Programme list by department", "Criteria and merit formula", "Fee amounts (published as images)", "Graduate employment rate"],
  }, [home("ESTD. 1951", "1,279-acre", "53 academic departments"), adm("admissions@uok.edu.pk")]);
  ku.add("campus", "Karachi campus", { name: "Karachi campus", ...HERE }, home("Karachi"));
  ku.add("scholarship", "KU financial aid", { name: "Scholarships through the Students Financial Aid Office", provider: "University of Karachi, HEC and donors", kind: "Need-based", eligibility: "Enrolled students. Each scheme has its own rules.", status: "Recurring scheme, dates not announced", url: B + "sfao" }, sfao("Financial Aid"));
  [["Prof. Dr. Bilquees Gul", "Dean, Faculty of Science", "Bilquees Gul"], ["Prof. Dr. Samina Saeed", "Dean, Faculty of Arts and Social Sciences", "Samina Saeed"], ["Prof. Dr. Muhammad Harris Shoaib", "Dean, Faculty of Pharmacy", "Harris Shoaib"]].forEach(([name, role, look]) => ku.add("faculty", name, { name, role, url: B }, home(look)));
}

// ── Dow ──
const dow = uni("dow");
{
  const O = "Dow University of Health Sciences";
  const B = "https://www.duhs.edu.pk/";
  const list = src(O, B + "admissions-and-programs/", "Admissions and Programs");
  const mbbs = src(O, B + "dow-medical-college/mbbs/", "MBBS, Dow Medical College");
  const sch = src(O, B + "grants-scholarships/", "Grants and Scholarships");
  dow.add("university", "Dow University", {
    name: "Dow University of Health Sciences", short: "Dow", ...HERE, sector: "Public", hec: true, website: "https://www.duhs.edu.pk", admissionUrl: B + "admissions-and-programs/", phone: "92-21-99216901", address: "Karachi",
    about: "Public health sciences university: medicine, dentistry, pharmacy, nursing, therapy and medical technology.", coverage: "Partial",
    gaps: ["Merit formula and minimum marks", "Fees", "Dates for each programme", "Graduate employment rate"],
  }, mbbs("99216901"));
  dow.add("campus", "Karachi campuses", { name: "Karachi campuses", ...HERE, detail: "Dow Medical College and Dow International Medical College, plus dental colleges." }, list("MBBS (DMC)", "MBBS (DIMC)"));
  dow.programmes(`
MBBS | | | 5 years
BDS
BS Biotechnology
Doctor of Pharmacy (Pharm-D)
BS Medical Technology (Cardiovascular Perfusion) | | | | Cardiovascular Perfusion
BS Medical Technology (Respiratory and Critical Care) | | | | Respiratory and Critical Care
BS Medical Technology (Clinical Laboratory Sciences) | | | | Clinical Laboratory Sciences
BS Medical Technology (Surgical Technology) | | | | Surgical Technology
BS Medical Technology (Renal Dialysis) | | | | Renal Dialysis
BS Medical Technology (Nuclear Medicine) | | | | Nuclear Medicine
BS Medical Technology (Neurophysiology) | | | | Neurophysiology
BS Emergency Clinical Medicine Technology
BS Cardiac Care Technology
Doctor of Optometry
Doctor of Physical Therapy
BS Nursing | | | | Science in Nursing
BS Psychology
BS Radiologic Technology
BS Dental Hygiene
BS Dental Technology
BBA | | | 4 years
BS Accounting and Finance | | | 4 years
BS Healthcare Management and Leadership | | | 4 years
BS Nutrition and Food Sciences
BS Public Health`, list, { campuses: ["Karachi"] });
  dow.add("admission", "MBBS", { scope: "MBBS (Dow Medical College)", tests: ["MDCAT"], method: "The college lists 350 seats a year. We could not confirm the merit formula on the university site." }, mbbs("350 seats per year"));
  dow.add("scholarship", "Dow financial aid", { name: "Scholarships through the Financial Aid Office", provider: "Dow University, HEC, Sindh government and donors", kind: "Need-based", eligibility: "Students who cannot pay their fee. Each scheme has its own rules.", procedure: "Forms are available from and returned to the Financial Aid Office.", status: "Recurring scheme, dates not announced", url: B + "grants-scholarships/" }, sch("Financial Aid Office notifies all scholarships", "Sindh Education Endowment Fund"));
}

// ── SZABIST ── site could not be read
const szabist = uni("szabist");
szabist.add("university", "SZABIST", { name: "Shaheed Zulfikar Ali Bhutto Institute of Science & Technology", short: "SZABIST", ...HERE, sector: "Private", hec: true, website: "https://szabist.edu.pk", about: "Listed by HEC. Its website could not be read by our tools, so details are not shown here yet.", coverage: "Listing only", gaps: ["Programmes, admission criteria, fees, scholarships and dates"] }, HEC("Shaheed Zulfikar Ali Bhutto Institute of Science"));

export default [ned, iba, habib, aku, ku, dow, szabist].flatMap((u) => u.records);
