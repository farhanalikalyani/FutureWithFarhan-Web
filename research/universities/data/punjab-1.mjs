// Batch 2a: LUMS, GIKI, UET Taxila, UET Lahore, FCCU
import { uni, src, d, w, it, sec } from "../kit.mjs";

const T = "total per semester";

// ── LUMS ──
const lums = uni("lums");
{
  const O = "Lahore University of Management Sciences";
  const A = "https://admission.lums.edu.pk/";
  const contact = src(O, "https://lums.edu.pk/contact-us", "Contact Us");
  const list = src(O, A + "undergraduate-programmes", "Undergraduate Programmes");
  const test = src(O, A + "testing-admissions", "Testing for Admissions");
  const dates = src(O, A + "critical-dates-all-programmes", "Critical Dates, All Programmes");
  const aid = src(O, "https://financial-aid.lums.edu.pk/financial-aid-options-fa", "Financial Aid Options");
  const nop = src(O, "https://nop.lums.edu.pk/", "National Outreach Programme");
  const dean = src(O, "https://sbasse.lums.edu.pk/sbasse-deans-office", "SBASSE Dean's Office");
  const jobs = src(O, "https://csod10.lums.edu.pk/placement-market-insights", "Placement and Market Insights", { status: "reported" });
  const aidUrl = "https://financial-aid.lums.edu.pk/financial-aid-options-fa";
  lums.add("university", "LUMS", {
    name: "Lahore University of Management Sciences", short: "LUMS", city: "Lahore", province: "Punjab", sector: "Private", hec: true,
    website: "https://lums.edu.pk", admissionUrl: "https://admission.lums.edu.pk", phone: "+92 42 111 11 5867 ext. 2177", address: "DHA, Lahore Cantt. 54792",
    about: "Private not-for-profit university in Lahore with schools of business, humanities and social sciences, science and engineering, law, and education.",
    coverage: "Partial", gaps: ["Tuition and hostel fees (the fee page could not be read)", "Minimum marks for each programme", "Weights used in the admission decision: LUMS does not publish a simple aggregate formula"],
  }, contact("54792", "2177"));
  lums.add("campus", "Lahore campus", { name: "Lahore campus", city: "Lahore", province: "Punjab" }, contact("Lahore Cantt"));
  lums.programmes(`
BSc Accounting and Finance | | Suleman Dawood School of Business
BSc Management Science | | Suleman Dawood School of Business
BSc Economics | | School of Humanities and Social Sciences
BSc Politics and Economics | | School of Humanities and Social Sciences
BSc Anthropology and Sociology | | School of Humanities and Social Sciences | | Anthropology
BSc Political Science | | School of Humanities and Social Sciences
BSc Economics and Mathematics | | School of Humanities and Social Sciences
BSc Psychology | | School of Humanities and Social Sciences
BA English | | School of Humanities and Social Sciences
BA History | | School of Humanities and Social Sciences
BA Comparative Literature and Creative Arts | | School of Humanities and Social Sciences
BSc Economics, Data and Computer Science | | School of Humanities and Social Sciences
BS Biology | | School of Science and Engineering
BS Chemistry | | School of Science and Engineering
BS Chemical Engineering | | School of Science and Engineering
BS Computer Science | | School of Science and Engineering
BS Electrical Engineering | | School of Science and Engineering
BS Mathematics | | School of Science and Engineering
BS Physics | | School of Science and Engineering
BA-LL.B | | School of Law | | Law
BSc Educational Psychology | | School of Education | | Educational Psychology`, list, { campuses: ["Lahore"] });
  lums.add("admission", "Undergraduate programmes", {
    scope: "All undergraduate programmes", cycle: "Fall 2027", tests: ["SAT", "ACT", "LCAT", "LAT"],
    subjects: "Differs by school. Law applicants also need the HEC Law Admission Test (LAT).",
    method: "LUMS reviews academic record and test score together and does not publish a fixed aggregate formula.",
    process: "Apply on the online admission portal and submit one accepted test score.",
  }, test("SAT", "ACT", "LCAT"));
  lums.add("test", "LCAT", {
    name: "LCAT", usedFor: "LUMS undergraduate programmes, as an alternative to SAT or ACT", format: "LUMS Common Admission Test. We could not confirm the section weights.",
    syllabusUrl: A + "testing-admissions", pastPapers: "We found no official past papers.",
  }, test("LCAT"));
  lums.add("cycle", "Fall 2027", {
    name: "Fall 2027 undergraduate admissions", url: A + "critical-dates-all-programmes",
    dates: [d("Online application deadline (5 pm)", "apply", "", "2027-01-27"), d("Documents and fee", "other", "2027-01-28", "2027-01-28"), d("Financial aid application", "other", "", "2027-02-26"), d("LCAT", "test", "2027-03-21", "2027-03-21"), d("Last ACT date accepted", "test", "", "2027-04-10"), d("Admission decisions", "result", "2027-04-15", "2027-07-30"), d("Classes start", "classes", "2027-08-23", "", true)],
  }, dates("January 27, 2027", "January 28, 2027", "February 26, 2027", "March 21, 2027", "April 10, 2027", "April 15, 2027", "July 30, 2027", "August 23, 2027"));
  lums.add("scholarship", "National Outreach Programme", {
    name: "National Outreach Programme (NOP)", provider: "LUMS", kind: "Need-based", eligibility: "High-achieving students with financial need from across Pakistan.", coverage: "Full support for those selected",
    procedure: "Fill in the NOP online application, then the LUMS admission and financial aid applications.", deadline: "23 February 2027", deadlineDate: "2027-02-23", status: "Currently accepting applications", url: "https://nop.lums.edu.pk/",
  }, nop("23, 2027", "Apply Now"));
  lums.add("scholarship", "LUMS Undergraduate Merit Scholarships", { name: "Undergraduate Merit Scholarships", provider: "LUMS", kind: "Merit", eligibility: "Top applicants, chosen at admission.", coverage: "100 scholarships", status: "Available through university admission", url: aidUrl }, aid("100 Undergraduate Merit Scholarships"));
  lums.add("scholarship", "Sekha Scholarship", { name: "Sekha Scholarship", provider: "LUMS", kind: "Merit", eligibility: "FSc top-10 position holders admitted to the School of Science and Engineering.", coverage: "100% tuition waiver", covers: "Tuition", status: "Available through university admission", url: aidUrl }, aid("Sekha Scholarship (100% tuition waiver)", "top 10 position holders"));
  lums.add("scholarship", "LUMS PHEC Honhaar", { name: "LUMS PHEC Honhaar Scholarship", provider: "Punjab Higher Education Commission", kind: "Provincial", eligibility: "High-achieving students with limited financial resources.", status: "Recurring scheme, dates not announced", url: aidUrl }, aid("Honhaar"));
  lums.add("scholarship", "PEEF at LUMS", { name: "PEEF at LUMS", provider: "Punjab Educational Endowment Fund", kind: "Provincial", eligibility: "Set by PEEF.", status: "Recurring scheme, dates not announced", url: aidUrl }, aid("Punjab Educational Endowment Fund"));
  lums.add("faculty", "Dr. Walther Schwarzacher", { name: "Dr. Walther Schwarzacher", role: "Dean, Syed Babar Ali School of Science and Engineering", interests: "Physics", url: "https://sbasse.lums.edu.pk/sbasse-deans-office" }, dean("Schwarzacher"));
  lums.add("stat", "Graduates employed within six months", {
    label: "Graduates employed within six months", value: "85%", period: "Graduating year not stated on the page", reportedBy: "LUMS", independent: false,
    definition: "From LUMS alumni surveys taken at six months and one year. The page does not say how many graduates replied.", detail: "The same page says 10% went on to further studies.",
  }, jobs("85%", "10%"), "Check with LUMS before publishing: the page repeats sample-looking alumni quotes and does not name the graduating class.");
}

// ── GIKI ──
const giki = uni("giki");
{
  const O = "Ghulam Ishaq Khan Institute of Engineering Sciences and Technology";
  const B = "https://giki.edu.pk/";
  const U = B + "admissions/admissions-undergraduates/";
  const home = src(O, B, "GIK Institute website");
  const list = src(O, B + "Programs/", "Programs");
  const elig = src(O, U + "eligibility-criteria/", "Eligibility Criteria");
  const main = src(O, U, "Undergraduate Admissions");
  const fee = src(O, U + "ugrad-fees-and-expenses/", "Undergraduate Fees and Expenses");
  const sch = src(O, U + "scholarships-fa/", "Scholarships and Financial Assistance");
  const syl = src(O, B + "syllabus", "Admission Test Syllabus");
  giki.add("university", "GIKI", {
    name: "Ghulam Ishaq Khan Institute of Engineering Sciences & Technology", short: "GIKI", city: "Topi, Swabi", province: "Khyber Pakhtunkhwa", sector: "Private", founded: "1993", hec: true,
    website: "https://giki.edu.pk", admissionUrl: U, phone: "(0938) 281026", email: "ugadmissions@giki.edu.pk", address: "Topi, District Swabi, Khyber Pakhtunkhwa",
    about: "Private residential institute focused on engineering, computing and management sciences.",
    coverage: "Full", gaps: ["Dates for the 2027 intake (the 2026 cycle is closed)", "Fees for 2026-27 (the page shows 2025-26)", "Graduate employment rate"],
  }, [main("Topi, District Swabi"), main("ugadmissions@giki.edu.pk")]);
  giki.add("campus", "Topi campus", { name: "Topi campus", city: "Topi, Swabi", province: "Khyber Pakhtunkhwa", detail: "Residential campus." }, main("Topi, District Swabi"));
  giki.programmes(`
BS Artificial Intelligence
BS Computer Engineering
BS Computer Science
BS Cyber Security
BS Chemical Engineering
BS Civil Engineering
BS Data Science
BS Electrical Engineering
BS Engineering Sciences
BS Management Sciences
BS Materials Engineering | | | | Materials
BS Mechanical Engineering
BS Software Engineering`, list, { campuses: ["Topi"] });
  const f = w(["GIKI admission test", 85], ["SSC or O-level", 15]);
  giki.add("admission", "Engineering programmes", { scope: "Engineering programmes", cycle: "2026 (closed)", minInter: "60% overall, and 60% each in Mathematics and Physics", subjects: "Mathematics and Physics at HSSC.", tests: ["GIKI test"], formula: f }, [elig("60%"), elig("85%", "15%")]);
  giki.add("admission", "Computing programmes", { scope: "Computing programmes", cycle: "2026 (closed)", minInter: "60% overall, and 60% each in Mathematics and Physics", subjects: "Mathematics, Physics and any third subject.", tests: ["GIKI test"], formula: f }, [elig("60%"), elig("85%", "15%")]);
  giki.add("admission", "Management Sciences", { scope: "BS Management Sciences", cycle: "2026 (closed)", minInter: "60%", subjects: "Any group.", tests: ["GIKI test"], formula: f }, [elig("60%", "Management"), elig("85%", "15%")]);
  giki.add("test", "GIKI test", { name: "GIKI test", usedFor: "All undergraduate programmes", format: "The institute publishes the syllabus and sample papers. We could not confirm the current section weights.", syllabusUrl: B + "syllabus", sampleUrl: B + "syllabus", pastPapers: "Official sample papers are on the syllabus page." }, syl("Sample"));
  giki.add("cycle", "Fall 2026", {
    name: "Undergraduate admissions 2026", detail: "This cycle is over. The 2027 dates were not published when we checked.", url: U,
    dates: [d("Applications", "apply", "2026-03-15", "2026-06-15"), d("Financial assistance documents", "other", "", "2026-06-20"), d("Admission test", "test", "2026-07-06", "2026-07-10"), d("Merit list", "result", "2026-07-21", "2026-07-21"), d("Classes start", "classes", "2026-08-31", "")],
  }, main("15-Mar-2026", "15-June-2026", "20-June-2026", "July 6 – 10, 2026", "July 21, 2026", "August 31, 2026"));
  giki.add("fee", "Engineering and computing 2025-26", {
    programmes: "Engineering and computing", campus: "Topi", year: "2025-26 (latest published)", category: "National students", perSemester: 470000,
    items: it(["Tuition and accommodation", 470000, "per semester"], ["Tuition and accommodation", 940000, "per year"], ["Admission fee", 75000, "once"], ["Security deposit (refundable)", 40000, "once"]),
    detail: "Includes accommodation, so it is not directly comparable with tuition-only fees. A 5% administrative charge applies when you pay by semester.",
  }, fee("470,000", "940,000", "75,000", "40,000"));
  giki.add("fee", "Management Sciences 2025-26", {
    programmes: "Management Sciences", campus: "Topi", year: "2025-26 (latest published)", category: "National students", perSemester: 412500,
    items: it(["Tuition and accommodation", 412500, "per semester"], ["Tuition and accommodation", 825000, "per year"], ["Admission fee", 75000, "once"], ["Security deposit (refundable)", 40000, "once"]),
    detail: "Includes accommodation.",
  }, fee("412,500", "825,000"));
  [
    ["GIK Merit Scholarship", "GIK Institute", "Merit", "Top 18 in engineering and top 2 in management on merit", "Full", "20 awards", "Merit"],
    ["Top Female Scholarship", "GIK Institute", "Merit", "Top 10 female students", "Full", "10 awards", "Female"],
    ["GIK Financial Assistance", "GIK Institute", "Need-based", "Need-cum-merit", "Full or partial", "40 awards", "Financial Assistance"],
    ["Ihsan Trust at GIKI", "Ihsan Trust", "Need-based", "Students in financial need", "Partial tuition", "40 awards", "Ihsan"],
    ["CMEEF at GIKI", "Khyber Pakhtunkhwa government", "Provincial", "KP domicile, family income below Rs 1.2 million", "Full", "4 seats", "CMEEF"],
    ["CM Honhaar at GIKI", "Government of Punjab", "Provincial", "Punjab domicile, family income below Rs 500,000", "Full", "15 awards", "Honhaar"],
    ["PEEF at GIKI", "Punjab Educational Endowment Fund", "Provincial", "Punjab domicile, family income below Rs 720,000", "Full", "10 awards", "PEEF"],
    ["Sindh scholarship at GIKI", "Government of Sindh", "Provincial", "Sindh domicile, family income below Rs 1.2 million", "Full", "5 awards", "Sindh"],
    ["GIKI Alumni Scholarship", "GIKI alumni", "Alumni or donor", "Students from the second year onwards", "Set by the donor", "30 awards", "Alumni"],
  ].forEach(([name, provider, kind, eligibility, coverage, n, look]) => giki.add("scholarship", name, {
    name, provider, kind, eligibility, coverage: `${coverage} (${n} in 2025-26)`, procedure: "Apply for financial assistance with the admission application and send the documents by the deadline for that year.",
    status: "Available through university admission", url: U + "scholarships-fa/",
  }, sch(look)));
  giki.add("faculty", "Dr. Arbab Abdur Rahim", { name: "Dr. Arbab Abdur Rahim", role: "Dean, Associate Professor", url: B + "faculty/" }, src(O, B + "faculty/", "Faculty")("Arbab Abdur"));
}

// ── UET Taxila ──
const taxila = uni("uet-taxila");
{
  const O = "University of Engineering and Technology, Taxila";
  const B = "https://admissions.uettaxila.edu.pk/";
  const list = src(O, B + "ProgramsOffered.php", "Programs Offered");
  const elig = src(O, B + "Admission_Eligibility.php", "Admission Eligibility");
  const sched = src(O, B + "Schedule.php", "Important Dates");
  const proc = src(O, B + "ProcedureAndRequirements.php", "Procedure and Requirements");
  const home = src(O, "https://www.uettaxila.edu.pk", "UET Taxila website");
  taxila.add("university", "UET Taxila", {
    name: "University of Engineering and Technology, Taxila", short: "UET Taxila", city: "Taxila", province: "Punjab", sector: "Public", hec: true,
    website: "https://www.uettaxila.edu.pk", admissionUrl: B, phone: "+92-51-9047400", address: "Taxila, Punjab",
    about: "Public engineering university near Rawalpindi. Also offers computing, engineering technology, mathematics and physics.",
    coverage: "Partial", gaps: ["Fees", "Scholarships", "Exact dates for Spring 2027 (the site only says registration is open)", "Deans and heads of department", "Graduate employment rate"],
  }, home("Taxila"));
  taxila.add("campus", "Taxila main campus", { name: "Taxila main campus", city: "Taxila", province: "Punjab" }, home("Taxila"));
  taxila.programmes(`
BSc Civil Engineering
BSc Environmental Engineering
BSc Electrical Engineering
BSc Electronic Engineering | | | | Electronic
BSc Mechanical Engineering
BSc Industrial Engineering | | | | Industrial
BSc Software Engineering
BSc Computer Engineering
BSc Telecommunication Engineering | | | | Telecommunication
BSc Mechatronics Engineering | | | | Mechatronics
BS Computer Science
BS Mathematics
BS Physics
BSc Cyber Security Engineering Technology | | | | Cyber Security`, list, { campuses: ["Taxila"] });
  taxila.programmes(`
BS Artificial Intelligence Engineering Technology
BS Robotics and Artificial Intelligence`, elig, { campuses: ["Taxila"] });
  taxila.add("admission", "Engineering programmes", {
    scope: "Engineering programmes", minInter: "60%", tests: ["ECAT", "TCAT"], formula: w(["HSSC Part I", 50], ["TCAT or ECAT", 33], ["SSC", 17]),
  }, elig("60%", "50%", "33%", "17%"));
  taxila.add("admission", "Mathematics and Physics", { scope: "BS Mathematics and BS Physics", formula: w(["HSSC Part I", 70], ["SSC", 30]), method: "No entry test in this formula." }, elig("70%", "30%"));
  taxila.add("admission", "Application fee", { scope: "Application fee (all programmes)", applicationFee: "Rs 4,000 on one part of the page; Rs 1,450 to 1,700 on another" }, { ...proc("4000/-"), status: "conflict" }, "The procedure page shows two different fee instructions. Confirm the amount on the challan before paying.");
  taxila.add("cycle", "Fall 2026", {
    name: "Fall 2026 admissions", detail: "This cycle is over. The site says Spring 2027 registration is open but gave no dates when we checked.", url: B + "Schedule.php",
    dates: [d("Application forms open", "apply", "2026-05-04", ""), d("First merit list", "result", "2026-06-04", "2026-06-04"), d("Classes start", "classes", "2026-08-31", "")].map((x) => (x.kind === "apply" ? { ...x, kind: "other" } : x)),
  }, sched("May, 2026", "June, 2026", "August, 2026", "Spring 2027"));
}

// ── UET Lahore ──
const uet = uni("uet-lahore");
{
  const O = "University of Engineering and Technology, Lahore";
  const hist = src(O, "https://uet.edu.pk/about-uet/history/historic-profile/", "Historic Profile");
  const ecat = src(O, "https://ecat.uet.edu.pk", "ECAT");
  uet.add("university", "UET Lahore", {
    name: "University of Engineering & Technology, Lahore", short: "UET Lahore", city: "Lahore", province: "Punjab", sector: "Public", founded: "1921 (as Mughalpura Technical College)", hec: true,
    website: "https://uet.edu.pk", admissionUrl: "https://admission.uet.edu.pk/", address: "Lahore",
    about: "Public engineering university. It runs the ECAT, which other engineering universities in Punjab also use.",
    coverage: "Partial", gaps: ["Programme list from the university's own site (see the PEC list under accreditation)", "Minimum marks and merit formula", "Fees and scholarships", "Dates for the 2027 ECAT", "Graduate employment rate"],
  }, hist("1921"));
  uet.add("campus", "Lahore main campus", { name: "Lahore main campus", city: "Lahore", province: "Punjab" }, hist("Lahore"));
  uet.add("test", "ECAT", { name: "ECAT", usedFor: "Engineering admission at UET Lahore and other participating universities", format: "Combined entry test run by UET Lahore. We could not confirm the paper pattern on the official site.", fee: "Rs 3,000 (2026)", syllabusUrl: "https://ecat.uet.edu.pk", pastPapers: "We found no official past papers." }, ecat("3000"));
  uet.add("cycle", "ECAT Fall 2026", {
    name: "Second ECAT, Fall 2026", detail: "This cycle is over. The 2027 dates were not published when we checked.", url: "https://ecat.uet.edu.pk",
    dates: [d("Last date to register", "apply", "", "2026-06-13"), d("ECAT", "test", "2026-06-16", "2026-06-21"), d("Result", "result", "2026-06-30", "2026-06-30")],
  }, ecat("Jun 13, 2026", "Jun 16, 2026 -- Jun 21, 2026", "Jun 30, 2026"));
}

// ── FCCU ──
const fccu = uni("fccu");
{
  const O = "Forman Christian College (A Chartered University)";
  const B = "https://www.fccollege.edu.pk/";
  const home = src(O, B, "FCCU website");
  const adm = src(O, B + "admissions/", "Admissions");
  const bs = src(O, B + "bs-programs/", "BS Programs");
  const aid = src(O, B + "home/financial-aid-scholarships/", "Financial Aid and Scholarships");
  const url = B + "home/financial-aid-scholarships/";
  fccu.add("university", "FCCU", {
    name: "Forman Christian College (A Chartered University)", short: "FCCU", city: "Lahore", province: "Punjab", sector: "Private", hec: true,
    website: "https://www.fccollege.edu.pk", admissionUrl: B + "admissions/", phone: "(92 42) 99231581-8", address: "Ferozepur Road, Lahore 54600",
    about: "Private chartered university in Lahore with a liberal-arts style four-year BS programme.",
    coverage: "Partial", gaps: ["Full list of majors", "Fees (published as images)", "Merit weights", "Graduate employment rate"],
  }, home("Ferozepur Road", "99231581"));
  fccu.add("campus", "Lahore campus", { name: "Lahore campus", city: "Lahore", province: "Punjab" }, home("Lahore"));
  fccu.programmes(`
BS Computer Science
BS Biotechnology`, bs, { campuses: ["Lahore"] });
  fccu.add("admission", "BS programmes", { scope: "BS programmes", cycle: "Spring 2027", tests: ["FEAT"], subjects: "Computer Science needs Mathematics and at least 50% in Intermediate, plus extra mathematics tests. Biotechnology has an extra subject test.", applicationFee: "Rs 4,500", process: "Computer Science was not open for Spring 2027." }, bs("FEAT", "4500", "Minimum 50% marks"));
  fccu.add("test", "FEAT", { name: "FEAT", usedFor: "All BS programmes", format: "Two-hour computer-based test in English and Mathematics. Scores stay valid for 18 months.", fee: "Rs 4,500 application fee", syllabusUrl: B + "bs-programs/", sampleUrl: B + "bs-programs/", pastPapers: "FCCU links official sample papers on its BS programmes page." }, bs("FEAT", "18 months"));
  fccu.add("cycle", "Spring 2027", {
    name: "Spring 2027, January cycle", url: B + "admissions/",
    dates: [d("Application deadline", "apply", "", "2027-01-05"), d("FEAT", "test", "2027-01-07", "2027-01-07", true), d("FEAT retake", "test", "2027-01-08", "2027-01-08", true), d("Merit list", "result", "2027-01-11", "2027-01-11", true)],
  }, bs("Jan 5, 2027", "Jan 7, 2027", "Jan 8, 2027", "Jan 11, 2027"));
  [
    ["Global and Pakistan distinction scholarships", "Merit", "A-level students with a global distinction (100%), a Pakistan distinction (75%) or three A* grades (50%)", "50% to 100% of tuition", "CGPA of 3.75 to continue", "Distinction"],
    ["HSSC position holder scholarship", "Merit", "Position holders in the HSSC examination", "100% of tuition", "", "position"],
    ["T-Score scholarship", "Merit", "T-Score of 69 (25%) or 70 and above (50%)", "25% or 50% of tuition", "CGPA of 3.5 to continue", "T-Score"],
    ["Sports scholarship", "Special category", "Athletes selected by the university", "Up to 50%", "", "Sports"],
  ].forEach(([name, kind, eligibility, coverage, academic, look]) => fccu.add("scholarship", "FCCU " + name, { name, provider: "FCCU", kind, eligibility, coverage, academic, covers: "Tuition", status: "Available through university admission", url }, aid(look)));
  void adm;
}

void T; void sec;
export default [lums, giki, taxila, uet, fccu].flatMap((u) => u.records);
