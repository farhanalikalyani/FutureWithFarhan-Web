// Batch 1b: Air University, Bahria, IIUI, IST
import { uni, src, d, w, it, sec } from "../kit.mjs";

const T = "total per semester";
const F = "first-semester tuition";

// ── Air University ──
const air = uni("air");
{
  const O = "Air University";
  const B = "https://webdata.au.edu.pk/Pages/Admission/";
  const home = src(O, "https://www.au.edu.pk/", "Air University website");
  const elig = src(O, B + "eligibility_criteria.aspx", "Eligibility Criteria");
  const prep = src(O, B + "prepare_adm_test.aspx", "Prepare for the Admission Test");
  const sched = src(O, B + "admission_schedule.aspx", "Admission Schedule Spring 2027");
  const fee = src(O, B + "fees_financial.aspx", "Fee Structure");
  const sch = src(O, B + "Scholarship.aspx", "Scholarships and Financial Aid");
  air.add("university", "Air University", {
    name: "Air University", short: "Air University", city: "Islamabad", province: "Islamabad", sector: "Public", hec: true,
    website: "https://www.au.edu.pk", admissionUrl: B + "admission_schedule.aspx", address: "E-9, Islamabad",
    about: "Federal public university with campuses in several cities. Offers engineering, computing, cyber security, aviation, business and social sciences.",
    coverage: "Full", gaps: ["Which campus offers each programme", "Hostel charges", "Deans and heads of department", "Graduate employment rate"],
  }, [home("Air University"), src(O, B + "newpages/Bachelor_programs.aspx", "Bachelor Programs")("E-9 Islamabad")]);
  [["Islamabad main campus (E-9)", "Islamabad", "Islamabad", "Islamabad Main"], ["Islamabad H-11 campus", "Islamabad", "Islamabad", "H-11"], ["Kamra campus", "Kamra", "Punjab", "Kamra"], ["Kharian campus", "Kharian", "Punjab", "Kharian"], ["Multan campus", "Multan", "Punjab", "Multan"], ["Karachi campus", "Karachi", "Sindh", "Karachi"]]
    .forEach(([name, city, province, look]) => air.add("campus", name, { name, city, province }, sched(look)));
  air.programmes(`
BS Computer Science
BS Artificial Intelligence
BS Bioinformatics | | | | Bio Informatics
BS Computer Games Development
BS Data Science
BS Information Technology
BS Software Engineering
BS Cyber Security
BS Cyber Forensic and Security
BS Cyber Psychology
BS Embedded System Security
Bachelor of Software Engineering (PEC stream) | | | | Bachelor of Software Engineering
Bachelor of Computer Engineering
BE Electrical Engineering
BE Mechatronic Engineering
BE Biomedical Engineering | | | | Bio-Medical Engineering
BE Mechanical Engineering
Bachelor of Business Administration | | | | BBA
BS Accounting and Finance
BS Aviation Management
BS Tourism and Hospitality Management
BS Healthcare Management
BS Financial Technologies
BS Business Analytics
BS Business and Information Technology
BS English
BS Psychology
BS Communication and Media Studies
BS Statistics and Data Analytical Science
BS Computational Mathematics with Data Analytics
BS Computational Physics
BS International Relations
BS Security Studies
BS Strategic Studies
LLB
Bachelor in Education | | | | Bachelor in Education`, fee);
  const tests = ["AU-CBT", "NTS NAT", "USAT", "SAT"];
  air.add("admission", "Engineering programmes", {
    scope: "Engineering programmes (PEC)", subjects: "Intermediate with Physics, Chemistry and Mathematics for electrical, mechatronic and mechanical.", tests,
    formula: w(["HSSC", 50], ["Entrance test", 40], ["SSC", 10]), method: "Admission is offered in merit-list order to those who qualify the test.", applicationFee: "Rs 2,500",
  }, [prep("SSC/ Equivalent (%) | HSSC/ Equivalent (%) | Entrance Test (%)", "NAT-IE"), fee("2,500")]);
  air.add("admission", "Computing programmes", {
    scope: "Computing programmes (non-PEC)", minInter: "50%", subjects: "Mathematics at HSSC. Pre-Medical students may join and must pass 6 credit hours of deficiency mathematics in the first two semesters.", tests,
    formula: w(["Entrance test", 50], ["HSSC", 35], ["SSC", 15]), applicationFee: "Rs 2,500",
  }, [elig("50%"), prep("Entrance Test (%)"), fee("2,500")]);
  air.add("admission", "Business, social sciences and others", {
    scope: "Business, aviation, social sciences and other non-engineering programmes", minInter: "50%", subjects: "Any group for business. BS English also asks for 55% in the English subject.", tests,
    formula: w(["Entrance test", 50], ["HSSC", 35], ["SSC", 15]), applicationFee: "Rs 2,500",
  }, [elig("50%"), prep("Entrance Test (%)"), src(O, B + "newpages/Bachelor_programs.aspx", "Bachelor Programs")("55%")]);
  air.add("test", "AU-CBT", {
    name: "AU-CBT", usedFor: "All undergraduate programmes", format: "Computer-based test. The mix depends on your HSSC group. Figures are marks out of 100.",
    sections: sec(["Pre-Engineering", "Analytical 25, Quantitative 25, English 20, Physics 10, Chemistry 10, Mathematics 10"], ["Pre-Medical", "Analytical 25, English 20, Biology 20, Quantitative 15, Physics 10, Chemistry 10"], ["ICS", "Analytical 25, Quantitative 25, English 20, Physics 10, Mathematics 10, Computer 10"]),
    fee: "Rs 2,500 application charge", minScore: "SAT 1100 or above is accepted for business programmes", syllabusUrl: B + "prepare_adm_test.aspx", pastPapers: "We found no official past papers.",
  }, prep("Analytical", "Quantitative", "1100"));
  air.add("cycle", "Spring 2027", {
    name: "Spring 2027 admissions", url: B + "admission_schedule.aspx",
    dates: [d("Application deadline", "apply", "", "2026-12-15"), d("Computer-based test", "test", "2026-12-19", "2026-12-19"), d("First merit list", "result", "2026-12-21", "2026-12-21"), d("Second merit list", "result", "2026-12-29", "2026-12-29"), d("Orientation", "other", "2027-01-22", "2027-01-22"), d("Classes start", "classes", "2027-01-25", "")],
  }, sched("15th Dec, 2026", "19th Dec, 2026", "21st Dec, 2026", "29th Dec, 2026", "22nd Jan 2027", "25th Jan 2027"));
  const once = [["Admission fee", 20000, "once"], ["Endowment fund", 5000, "once"], ["Security deposit (refundable)", 10000, "once"], ["Miscellaneous, first semester", 6000, "per semester"], ["Miscellaneous, later semesters", 5500, "per semester"]];
  air.add("fee", "Computing and cyber security, Spring 2027", {
    programmes: "Computing and cyber security programmes", year: "Spring 2027", category: "National students", perCredit: 9150,
    items: it(["Computer Science (16 credit hours)", 146400, F], ["Information Technology (16)", 146400, F], ["Artificial Intelligence, Data Science, Games, Software Engineering, Cyber Security (17)", 155550, F], ["Bioinformatics (15)", 137250, F], ["Cyber Forensic, Embedded System Security (18)", 164700, F], ["Cyber Psychology (17, at Rs 8,500)", 144500, F], ...once),
    detail: "Tuition is charged per credit hour, so later semesters change with the course load. One-time and miscellaneous charges are extra.",
  }, fee("9,150", "146,400", "155,550", "137,250", "164,700", "144,500", "20,000", "6,000"));
  air.add("fee", "Engineering, Spring 2027", {
    programmes: "Engineering programmes (PEC)", year: "Spring 2027", category: "National students", perCredit: 8050,
    items: it(["Electrical streams, Mechanical (17)", 136850, F], ["Mechatronic, Biomedical (16)", 128800, F], ["Computer Engineering (18)", 144900, F], ["Software Engineering, PEC (18, at Rs 8,600)", 154800, F], ...once),
  }, fee("8,050", "136,850", "128,800", "144,900", "154,800"));
  air.add("fee", "Business, sciences and social sciences, Spring 2027", {
    programmes: "Business, sciences, social sciences and law", year: "Spring 2027", category: "National students",
    items: it(["BBA (17)", 130050, F], ["Accounting & Finance (18)", 123300, F], ["Aviation Management, FinTech, Business Analytics (18)", 137700, F], ["Tourism, Healthcare Management (18)", 127800, F], ["English, Psychology (18)", 106200, F], ["Communication & Media (17)", 110500, F], ["Computational Physics (18)", 108000, F], ["LLB (18)", 180000, F], ...once),
    detail: "The page prints the International Relations total as \"13050\", which looks like a typing error, so we left that programme out.",
  }, fee("130,050", "123,300", "137,700", "127,800", "106,200", "110,500", "180,000"));
  air.add("scholarship", "Air University need-based aid", {
    name: "AU Need Based Financial Grant, HEC Need Based Grant, PEEF and Ehsaas", provider: "Air University, HEC, PEEF", kind: "Need-based",
    eligibility: "Fresh entrants admitted on open merit.", financial: "Judged on need and available funds", procedure: "Apply in the online admission portal each Fall. Fall entrants who missed it can give the prescribed form to the Registrar.",
    documents: "Supporting documents within 15 days of the start of the semester", status: "Recurring scheme, dates not announced", url: B + "Scholarship.aspx",
  }, sch("within 15 days of semester commencement", "Need Based Financial Grant", "open merit"));
}

// ── Bahria ──
const bahria = uni("bahria");
{
  const O = "Bahria University";
  const P = "https://www.bahria.edu.pk/page/PageTemplate4?WebsiteID=1&pageContentId=";
  const home = src(O, "https://www.bahria.edu.pk/", "Bahria University website");
  const list = src(O, "https://www.bahria.edu.pk/Home/AcademicRoadmap?programType=UnderGraduate", "Offered Programmes, Undergraduate");
  const test = src(O, P + "4663", "BUET, Admission Test Subjects");
  const ex = src(O, P + "4664", "Test Exemption");
  const fee = src(O, P + "4666", "Fee Structure Fall 2026 and Spring 2027");
  const sch = src(O, P + "4661", "Scholarships");
  bahria.add("university", "Bahria University", {
    name: "Bahria University", short: "Bahria", city: "Islamabad", province: "Islamabad", sector: "Public", founded: "2000", hec: true,
    website: "https://www.bahria.edu.pk", admissionUrl: "https://www.bahria.edu.pk/Home/AdmissionRoadmap?programType=UnderGraduate", phone: "+92-51-9260002", address: "Shangrila Road, Sector E-8, Islamabad",
    about: "Federally chartered public university set up by the Pakistan Navy, with campuses in Islamabad, Karachi and Lahore.",
    coverage: "Partial", gaps: ["Minimum marks and merit weights", "Application dates", "Deans and heads of department", "Graduate employment rate"],
  }, [home("2000"), ex("Shangrila Road", "9260002")]);
  [["Islamabad E-8 campus", "Islamabad", "Islamabad", "Shangrila Road, Sector E-8"], ["Islamabad H-11 campus", "Islamabad", "Islamabad", "Plot 83, H-11/4"], ["Lahore campus", "Lahore", "Punjab", "Johar Town Lahore"], ["Karachi campus", "Karachi", "Sindh", "13 National Stadium Road"], ["Health Sciences campus, Karachi", "Karachi", "Sindh", "Adjacent to PNS Shifa"], ["Health Sciences campus, Islamabad", "Islamabad", "Islamabad", "Naval Anchorage"]]
    .forEach(([name, city, province, detail]) => bahria.add("campus", name, { name, city, province, detail }, ex(detail)));
  bahria.programmes(`
Bachelor of Business Administration | Islamabad E-8; Karachi; Lahore | | 4 years | Business Administration
BS Accounting and Finance | Islamabad E-8; Karachi | | 4 years
BS Economics | Islamabad E-8 | | 4 years
BS Economics and Finance | Karachi | | 4 years
BS Business Analytics | Islamabad E-8; Karachi; Lahore | | 4 years
BS Supply Chain Management | Islamabad E-8; Karachi | | 4 years
BS Aviation Management | Islamabad E-8; Lahore | | 4 years
BS Hospitality and Tourism Management | Islamabad E-8 | | 4 years
BS Maritime Business and Management | Karachi | | 4 years
BS Business and Information Technology | Lahore | | 4 years
BS Computer Science | Islamabad E-8; Islamabad H-11; Karachi; Lahore | | 4 years
BS Artificial Intelligence | Islamabad E-8; Islamabad H-11; Karachi; Lahore | | 4 years
BS Information Technology | Islamabad E-8; Karachi; Lahore | | 4 years
BS Computational Mathematics with Artificial Intelligence | Islamabad E-8 | | 4 years
BS Robotics and Intelligent Systems | Islamabad H-11; Karachi | | 4 years
Bachelor of Software Engineering | Islamabad H-11; Karachi | | 4 years
Bachelor of Computer Engineering | Islamabad H-11; Karachi | | 4 years
Bachelor of Electrical Engineering | Islamabad H-11; Karachi | | 4 years
BS Environmental Science | Islamabad H-11; Karachi | | 4 years
BS Geology | Islamabad H-11 | | 4 years
BS Geophysics | Islamabad H-11 | | 4 years
BS Geosciences | Karachi | | 4 years
BS Remote Sensing and GIS | Islamabad H-11; Karachi | | 4 years
BS Coastal and Marine Sciences | Karachi | | 4 years
BS Psychology | Islamabad E-8; Islamabad H-11; Karachi; Lahore | | 4 years
BS Psychology (Clinical Psychology) | Islamabad E-8; Islamabad H-11; Karachi; Lahore | | 4 years | Clinical Psychology
BS International Relations | Islamabad E-8; Karachi | | 4 years
BS Development Studies | Islamabad E-8; Karachi | | 4 years
BS English | Islamabad E-8; Karachi; Lahore | | 4 years
Bachelor in Social Sciences | Islamabad E-8; Karachi | | 4 years
BS Media and Communication Studies | Islamabad E-8; Karachi | | 4 years
BS Islamic Studies | Islamabad E-8; Karachi | | 4 years
LLB | Islamabad E-8 | | 4 years | Bachelor of Laws
MBBS | Health Sciences, Karachi | | 5 years
BDS | Health Sciences, Karachi | | 4 years
Doctor of Physical Therapy | Health Sciences, Karachi | | 5 years | Physical Therapy
BS Nursing | Health Sciences, Karachi; Health Sciences, Islamabad | | 4 years
BS Biotechnology | Health Sciences, Karachi | | 4 years
BS Medical Laboratory Technology | Health Sciences, Karachi | | 4 years
BS Molecular Medicine | Health Sciences, Karachi | | 4 years
BS Human Nutrition and Dietetics | Health Sciences, Karachi | | 4 years
BS Public Health | Health Sciences, Karachi; Health Sciences, Islamabad | | 4 years`, list);
  bahria.add("admission", "Undergraduate programmes", {
    scope: "Undergraduate programmes (test rules only)", tests: ["BUET", "SAT"],
    method: "Applicants with a qualifying SAT score, or a BUET passed in the last year, do not have to sit the test again. We could not confirm minimum marks or merit weights.",
  }, ex("during the last one year", "SAT"));
  bahria.add("test", "BUET", {
    name: "BUET", usedFor: "Undergraduate programmes", format: "100 multiple-choice questions, no negative marking. Figures are questions.",
    sections: sec(["Business, media, maritime, social sciences and law", "Verbal 50, General Knowledge 20, Quantitative 15, Analytical 15"], ["Computer Science and engineering", "Verbal 30, Mathematics 30, Quantitative 15, Analytical 15, Physics 10"], ["Medical and allied", "Verbal 25, Physics 25, Chemistry 25, Biology 25"]),
    syllabusUrl: P + "4663", pastPapers: "Bahria lists its own sample and mock papers on the programme page. We found no official past papers.",
  }, test("Verbal", "Quantitative", "Analytical"));
  bahria.add("fee", "Computing and engineering 2026-27", {
    programmes: "Computing and engineering", year: "Fall 2026 and Spring 2027", category: "National students",
    items: it(["Computer Science", 185071, T], ["Artificial Intelligence", 176109, T], ["Information Technology", 154791, T], ["Software Engineering", 180328, T], ["Electrical Engineering", 175310, T], ["Computer Engineering", 165880, T], ["Robotics and Intelligent Systems", 141512, T], ["Admission fee", 33000, "once"], ["Caution money (refundable)", 25000, "once"]),
    detail: "Totals are for the first semester: tuition plus miscellaneous charges.",
  }, fee("185,071", "176,109", "154,791", "180,328", "175,310", "165,880", "141,512", "33,000", "25,000"));
  bahria.add("fee", "Business, social sciences and law 2026-27", {
    programmes: "Business, social sciences, media and law", year: "Fall 2026 and Spring 2027", category: "National students",
    items: it(["BBA, Islamabad", 189200, T], ["BBA, Lahore and Karachi", 170984, T], ["Accounting & Finance", 178256, T], ["Economics, Islamabad", 162362, T], ["Business Analytics, Karachi and Lahore", 119000, T], ["Supply Chain Management", 144884, T], ["Hospitality & Tourism", 252000, T], ["Psychology, Islamabad E-8 and Karachi", 174944, T], ["International Relations, Islamabad", 131428, T], ["English, Islamabad and Karachi", 110841, T], ["Media Studies, Islamabad", 140336, T], ["LLB", 213560, T], ["Admission fee", 33000, "once"]),
  }, fee("189,200", "170,984", "178,256", "162,362", "119,000", "144,884", "252,000", "174,944", "131,428", "110,841", "140,336", "213,560"));
  bahria.add("fee", "Earth and health sciences 2026-27", {
    programmes: "Earth, environment and health sciences (not MBBS or BDS)", year: "Fall 2026 and Spring 2027", category: "National students",
    items: it(["Environmental Science", 105488, T], ["Geology, Geophysics, Geosciences", 122642, T], ["Remote Sensing & GIS", 108182, T], ["Public Health", 145011, T], ["Nursing, Karachi", 137306, T], ["Nursing, Islamabad", 214065, T], ["Biotechnology, Karachi", 130158, T], ["Medical Laboratory Technology", 131550, T], ["Doctor of Physical Therapy", 219722, T], ["Molecular Medicine", 125640, T]),
  }, fee("105,488", "122,642", "108,182", "145,011", "137,306", "214,065", "130,158", "131,550", "219,722", "125,640"));
  [["Advance merit scholarship for board toppers", "Merit", "Advance Merit Scholarship"], ["BU entrance test based scholarship", "Merit", "Entrance Test Based"], ["Cambridge System Outstanding Performer scholarship", "Merit", "Cambridge System Outstanding"], ["Merit scholarship for batch toppers", "Merit", "Batch Toppers"]].forEach(([name, kind, look]) =>
    bahria.add("scholarship", name, { name, provider: "Bahria University", kind, status: "Available through university admission", url: P + "4661" }, sch(look), "Named on the university's list. Amounts and rules are on its scholarship site and still need checking."));
  bahria.add("scholarship", "BU financial assistance and study loan", { name: "BU Financial Assistance Scholarship and Student Study Loan", provider: "Bahria University", kind: "Need-based", status: "Recurring scheme, dates not announced", url: P + "4661" }, sch("Financial Assistance Scholarship", "Study Loan"));
}

// ── IIUI ──
const iiui = uni("iiui");
{
  const O = "International Islamic University Islamabad";
  const home = src(O, "https://www.iiu.edu.pk/", "IIUI website");
  const elig = src(O, "https://admission.iiu.edu.pk/programes", "Programs Offered, Spring 2027");
  const fee = src(O, "https://www.iiu.edu.pk/fee-structure/pakistani-students/", "Fee Structure, Pakistani Students 2026-27");
  iiui.add("university", "IIUI", {
    name: "International Islamic University, Islamabad", short: "IIUI", city: "Islamabad", province: "Islamabad", sector: "Public", founded: "November 1980", hec: true,
    website: "https://www.iiu.edu.pk", admissionUrl: "https://admission.iiu.edu.pk", address: "Sector H-10, Islamabad",
    about: "Federal public university with separate male and female campuses. Combines Islamic studies and Shariah law with engineering, computing, business, sciences and social sciences.",
    coverage: "Full", gaps: ["Merit formula", "Last date to apply for Spring 2027", "Deans and heads of department", "Graduate employment rate"],
  }, [home("November 11,1980"), elig("Sector H-10")]);
  iiui.add("campus", "Islamabad campus (H-10)", { name: "Islamabad campus (H-10)", city: "Islamabad", province: "Islamabad", detail: "Male and female students study on separate campuses." }, elig("Male & Female", "H-10"));
  iiui.programmes(`
BBA
BS Accounting and Finance
BS Business Analytics
BS Project Management
BS Digital Marketing
BS Public Policy and E-Governance
BS Bioinformatics
BS Computer Science
BS Information Technology
BS Software Engineering
BS Economics
BS Economics and Finance
BS Economics with Data Science
BS Islamic Banking and Finance
BS Electrical Engineering
BS Civil Engineering
BS Mechanical Engineering
BS Computer Engineering
BS Artificial Intelligence Engineering Technology | | | | Intelligence Engineering Technology
BS Cybersecurity Engineering
BS Civil Engineering Technology
BS Electrical Engineering Technology
BS Mechanical Engineering Technology
BS Education (Educational Leadership and Management) | | | | Educational Leadership and Management
BS Education (English Language Teaching) | | | | English Language Teaching
BS History
BS Anthropology
BS International Relations
BS Media and Communication Studies
BS Pakistan Studies
BS Political Science
BS Psychology
BS Sociology
BS Persian
BS Physics
BS Environmental Sciences
BS Environmental Sustainability and Climate Change | | | | Climate Change
BS Statistics
BS Mathematics
BS Computational Mathematics and Artificial Intelligence | | | | Computational Mathematics
BS Statistical Data Science
BS Biology
BS Biotechnology | | | | Bio-Technology
BS Microbiology
BS Food Science and Technology
BS Biochemistry
BS Chemistry
LLB | | | 5 years
BA/LLB (Hons) Shariah and Law | | | | Shariah & Law
BS Usuluddin (Islamic Studies) | | | | Usuluddin
BS Arabic
BS Translation and Interpretation
BS English
BS Urdu`, fee, { campuses: ["Islamabad"] });
  iiui.add("admission", "Science, business, social science and language programmes", {
    scope: "Science, business, social science and language programmes", cycle: "Spring 2027", minInter: "50%",
    subjects: "Any group for business, social sciences and languages. Biology-based programmes need Pre-Medical, Mathematics needs Mathematics as a major subject or ICS, and Physics needs Physics.",
    applicationFee: "Rs 2,000 for up to five programmes",
  }, elig("minimum 50% marks", "Rs. 2,000", "five (05) degree programs"));
  iiui.add("admission", "Shariah and Law", { scope: "BA/LLB (Hons) Shariah & Law, 5 years", cycle: "Spring 2027", minInter: "50%", tests: ["LAT"], applicationFee: "Rs 2,000 for up to five programmes" }, elig("Shariah & Law (5 Years)", "LAT"));
  iiui.add("fee", "Computing, engineering and business 2026-27", {
    programmes: "Computing, engineering and business", year: "2026-27 (from Spring 2027)", category: "Pakistani students",
    items: it(["BBA, Accounting & Finance", 104700, T], ["Business Analytics, Digital Marketing, Project Management", 65100, T], ["Computer Science, IT, Software Engineering", 94980, T], ["Bioinformatics", 92685, T], ["Electrical, Mechanical, Computer Engineering", 102900, T], ["Civil Engineering", 133500, T], ["Engineering Technology, Cybersecurity Engineering", 75255, T], ["Extra charges at admission", 16500, "once"]),
    detail: "The Rs 16,500 at admission includes a Rs 7,000 refundable library security.",
  }, fee("104,700", "65,100", "94,980", "92,685", "102,900", "133,500", "75,255", "16,500"));
  iiui.add("fee", "Sciences, social sciences, law and languages 2026-27", {
    programmes: "Sciences, social sciences, law and languages", year: "2026-27 (from Spring 2027)", category: "Pakistani students",
    items: it(["Economics group", 52050, T], ["Education", 53400, T], ["History, Anthropology, Media, Political Science, Sociology", 53400, T], ["International Relations, Psychology", 56370, T], ["Physics", 77160, T], ["Environmental Sciences", 80400, T], ["Mathematics, Statistics", 53400, T], ["Computational Mathematics & AI, Statistical Data Science", 88500, T], ["Biology, Biotechnology, Microbiology, Food Science, Biochemistry", 92685, T], ["Chemistry", 90400, T], ["LLB (5 years)", 98720, T], ["BA/LLB Shariah & Law", 49300, T], ["English", 57855, T], ["Arabic, Urdu, Usuluddin", 32700, T], ["Extra charges at admission", 16500, "once"]),
  }, fee("52,050", "53,400", "56,370", "77,160", "80,400", "88,500", "90,400", "98,720", "49,300", "57,855", "32,700"));
  iiui.add("fee", "Hostel 2026-27", {
    programmes: "Hostel (all programmes)", campus: "Islamabad", year: "2026-27", category: "Hostel residents",
    items: it(["Hostel fee, range shown in the university's tables", "6,600 to 18,000", "per month"], ["Hostel processing fee", 2800, "once"]),
    detail: "The table has several room and student categories. Check the page for the one that applies to you.",
  }, fee("6,600", "18,000", "2,800"));
}

// ── IST ── site could not be read, so only the HEC listing is recorded
const ist = uni("ist");
ist.add("university", "IST", {
  name: "Institute of Space Technology", short: "IST", city: "Islamabad", province: "Islamabad", sector: "Public", hec: true, website: "https://www.ist.edu.pk",
  about: "Listed by HEC. Its website could not be read by our tools, so programmes, criteria, fees and dates are not shown here yet.", coverage: "Listing only",
  gaps: ["Programmes, admission criteria, fees, scholarships and dates"],
}, src("Higher Education Commission", "https://www.hec.gov.pk/english/universities/pages/recognised.aspx", "HEC Recognised Universities and DAIs")("Institute of Space Technology"));

export default [air, bahria, iiui, ist].flatMap((u) => u.records);
