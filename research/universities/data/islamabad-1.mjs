// Batch 1a: NUST, FAST-NUCES, COMSATS, QAU, PIEAS
import { uni, src, d, w, it, sec } from "../kit.mjs";

// ── NUST ──
const nust = uni("nust");
{
  const O = "National University of Sciences and Technology";
  const B = "https://nust.edu.pk/admissions/";
  const about = src(O, "https://nust.edu.pk/about-us/nust-at-a-glance/", "NUST Today");
  const list = src(O, B + "undergraduates/list-of-ug-programmes-and-institutions/", "List of UG Programmes and Institutions");
  const elig = src(O, B + "undergraduates/eligibility-criteria-for-ug-programmes/", "Eligibility Criteria for UG Programmes");
  const merit = src(O, B + "undergraduates/merit-criteria-for-admission-on-net-basis/", "Merit Criteria for Admission on NET Basis");
  const net = src(O, B + "undergraduates/subjects-included-in-net-with-weightings/", "Subjects Included in NET with Weightings");
  const dates = src(O, B + "undergraduates/dates-to-remember/", "Dates to Remember");
  const netFee = src(O, B + "undergraduates/ug-admission-application-processing-fee/", "UG Admission Application Processing Fee");
  const fee = src(O, B + "fee-structure/undergraduate-financial-matters/", "Undergraduate Financial Matters 2026-27");
  const need = src(O, B + "scholarships/need-based-financial-aid/", "Need Based Financial Aid");
  const ug = src(O, B + "scholarships/financial-assistance-for-undergraduate-students/", "Financial Assistance for Undergraduate Students");
  const loan = src(O, B + "scholarships/interest-free-loan-ihsan-trust/", "Interest Free Loan, Ihsan Trust");
  const cdc = src(O, "https://cdc.nust.edu.pk", "NUST Career Development Center");
  const home = src(O, "https://nust.edu.pk", "NUST website");

  nust.add("university", "NUST", {
    name: "National University of Sciences & Technology", short: "NUST", city: "Islamabad", province: "Islamabad", sector: "Public",
    founded: "March 1991", hec: true, website: "https://nust.edu.pk", admissionUrl: "https://ugadmissions.nust.edu.pk",
    phone: "+92-51-111-11-6878", address: "Sector H-12, Islamabad",
    about: "Public science and technology university with its main campus in Islamabad and constituent colleges in Rawalpindi, Risalpur, Karachi and Quetta.",
    coverage: "Full",
    gaps: ["Names of deans and department heads", "Hostel charges", "Graduate employment rate"],
  }, [about("March 1991"), home("H-12")]);
  [["Islamabad main campus (H-12)", "Islamabad", "Islamabad", "SEECS, SMME, SCEE, SCME, NBS, S3H, SADA, SNS, ASAB, SINES, USPCAS-E and other schools."],
    ["College of Electrical & Mechanical Engineering", "Rawalpindi", "Punjab", "Constituent college (CoEME)."],
    ["Military College of Signals", "Rawalpindi", "Punjab", "Constituent college (MCS)."],
    ["Military College of Engineering", "Risalpur", "Khyber Pakhtunkhwa", "Constituent college (MCE)."],
    ["College of Aeronautical Engineering", "Risalpur", "Khyber Pakhtunkhwa", "Constituent college (CAE)."],
    ["Pakistan Navy Engineering College", "Karachi", "Sindh", "Constituent college (PNEC)."],
    ["NUST Balochistan Campus", "Quetta", "Balochistan", "Constituent campus (NBC)."],
  ].forEach(([name, city, province, detail]) => nust.add("campus", name, { name, city, province, detail }, list(city)));
  nust.programmes(`
BE Mechanical Engineering | Islamabad (SMME); Rawalpindi (CoEME); Karachi (PNEC) | | | Mechanical
BE Electrical Engineering | Islamabad (SEECS); Rawalpindi (CoEME); Rawalpindi (MCS); Karachi (PNEC) | | | Electrical
BE Mechatronics Engineering | Rawalpindi (CoEME) | | | Mechatronics
BE Civil Engineering | Islamabad (SCEE); Risalpur (MCE); Quetta (NBC) | | | Civil
BE Chemical Engineering | Islamabad (SCME) | | | Chemical
BE Metallurgy and Materials Engineering | Islamabad (SCME) | | | Metallurgy
BE Avionics Engineering | Risalpur (CAE) | | | Avionics
BE Aerospace Engineering | Islamabad (SMME); Risalpur (CAE) | | | Aerospace
BE Environmental Engineering | Islamabad (SCEE) | | | Environmental
BE Geoinformatics Engineering | Islamabad (SCEE) | | | Geoinformatics
BE Naval Architecture and Marine Engineering | Karachi (PNEC) | | | Naval Architecture
BE Software Engineering | Rawalpindi (MCS); Islamabad (SEECS) | | | Software
BE Computer Engineering | Rawalpindi (CoEME); Islamabad (SEECS) | | | Computer
BE Information Security | Rawalpindi (MCS)
BE Energy Engineering | Islamabad (USPCAS-E) | | | USPCAS-E
BS Computer Science | Islamabad (SEECS); Quetta (NBC); Karachi (PNEC)
BS Data Science | Islamabad (SEECS)
BS Bioinformatics | Islamabad (SINES)
BS Artificial Intelligence | Islamabad (SEECS); Quetta (NBC)
BS Robotics and Artificial Intelligence | Islamabad (SMME); Rawalpindi (CoEME) | | | Robotics
Bachelor of Business Administration | Islamabad (NBS) | | | Business
BS Accounting and Finance | Islamabad (NBS) | | | Accounting
BS Tourism and Hospitality Management | Islamabad (NBS) | | | Tourism
BS Economics | Islamabad (S3H)
BS Mass Communication | Islamabad (S3H)
BS Psychology | Islamabad (S3H)
BS Liberal Arts and Humanities | Islamabad (S3H) | | | Liberal Arts
Bachelor of Public Administration | Islamabad (JSPPL)
LLB | Islamabad (NLS)
BS International Relations | Islamabad (CIPS)
Bachelor of Architecture | Islamabad (SADA) | | | Architecture
Bachelor of Industrial Design | Islamabad (SADA)
BS Mathematics | Islamabad (SNS)
BS Physics | Islamabad (SNS)
BS Chemistry | Islamabad (SNS)
BS Biotechnology | Islamabad (ASAB)
BS Agriculture | Islamabad (ASAB)
BS Food Science and Technology | Islamabad (ASAB) | | | Food Science
BS Environmental Science | Islamabad (SCEE) | | | Environmental Science`, list);
  nust.add("admission", "Engineering programmes", {
    scope: "Engineering programmes", cycle: "2027 entry", minMatric: "60% aggregate", minInter: "60% aggregate (DAE 60%)",
    subjects: "Pre-Engineering or Computer Science group. Pre-Medical students may also apply and must pass an 8-week mathematics course.",
    tests: ["NET", "SAT", "ACT"], formula: w(["NET score", 75], ["HSSC", 15], ["SSC", 10]),
    method: "Merit list on the NET basis. National students with ACT or SAT compete with the same 75/15/10 weights; international students are ranked on ACT or SAT alone.",
    applicationFee: "Rs 5,000 for NET (national applicants)",
  }, [elig("60%"), merit("75%", "10%", "15%"), netFee("5,000")]);
  nust.add("admission", "Computing programmes", {
    scope: "Computing programmes", cycle: "2027 entry", minMatric: "60% aggregate", minInter: "60% aggregate",
    subjects: "Pre-Engineering, ICS, Pre-Medical, or HSSC with Mathematics.",
    tests: ["NET", "SAT", "ACT"], formula: w(["NET score", 75], ["HSSC", 15], ["SSC", 10]), applicationFee: "Rs 5,000 for NET (national applicants)",
  }, [elig("60%"), merit("75%", "10%", "15%")]);
  nust.add("admission", "Other undergraduate programmes", {
    scope: "Business, social sciences, natural and applied sciences, architecture", cycle: "2027 entry", minMatric: "60% aggregate", minInter: "60% aggregate",
    subjects: "Differs by programme. Check the eligibility page for the exact subject group.",
    tests: ["NET", "SAT", "ACT"], formula: w(["NET score", 75], ["HSSC", 15], ["SSC", 10]),
  }, [elig("60%"), merit("75%", "10%", "15%")]);
  nust.add("test", "NET", {
    name: "NET", usedFor: "All NUST undergraduate programmes",
    format: "NUST runs the NET in several series each year. Weightings below are percentages of the paper.",
    sections: sec(["Engineering", "Mathematics 50%, Physics 30%, English 20%"], ["Applied Sciences", "Biology 50%, Chemistry 30%, English 20%"], ["Business and Social Sciences", "Quantitative Mathematics 50%, English 50%"]),
    fee: "Rs 5,000 (international applicants USD 40)", syllabusUrl: B + "undergraduates/subjects-included-in-net-with-weightings/",
    pastPapers: "We found no official NET past papers. Papers shared online are recalled by students, not released by NUST.",
    fwf: "FWF has original NET-style practice questions and a timed simulator. They are written by FWF and are not past papers.",
  }, [net("50%", "30%", "20%"), netFee("5,000", "40")]);
  nust.add("cycle", "Entry 2027", {
    name: "Undergraduate admissions 2027 (tentative)",
    detail: "NUST lists Series 3 registration for February to March 2027 (test April) and Series 4 for April to May 2027 (tests June to July). Exact days were not published when we checked.",
    dates: [
      d("NET Series 1 registration", "apply", "2026-10-04", "2026-11-19", true), d("NET Series 1 test", "test", "2026-11-17", "2026-12-01", true),
      d("NET Series 2 registration", "apply", "2026-12-13", "2027-01-17", true), d("NET Series 2 test, Islamabad (from)", "test", "2027-01-23", "", true),
      d("NET Series 2 test, Karachi", "test", "2027-03-13", "2027-03-16", true), d("NET Series 2 test, Quetta", "test", "2027-03-20", "2027-03-22", true),
      d("ACT/SAT basis applications", "apply", "2027-05-04", "2027-07-25", true),
    ], url: B + "undergraduates/dates-to-remember/",
  }, dates("17 Jan 2027", "13 Dec 2026", "19 Nov 2026"));
  nust.add("fee", "Engineering, computing and sciences 2026-27", {
    programmes: "Engineering, Computing, Natural Sciences, Applied Sciences", year: "2026-27", category: "National students", perSemester: 221750,
    items: it(["Admission processing (once, non-refundable)", 35000, "once"], ["Security deposit (refundable)", 10000, "once"], ["Tuition", 216750, "per semester"], ["Sports, library, health cover and IT", 5000, "per semester"], ["Summer or repeat course", 11000, "per credit hour"]),
    detail: "Per semester figure is tuition plus the Rs 5,000 miscellaneous charge. NUST says fees may be revised.",
  }, fee("216,750", "35,000", "10,000", "5,000", "11,000"));
  nust.add("fee", "Architecture, social sciences and business 2026-27", {
    programmes: "Architecture, Social Sciences, Business Studies", year: "2026-27", category: "National students", perSemester: 307950,
    items: it(["Admission processing (once, non-refundable)", 35000, "once"], ["Security deposit (refundable)", 10000, "once"], ["Tuition", 302950, "per semester"], ["Sports, library, health cover and IT", 5000, "per semester"], ["Harvard Business School licence (BBA, A&F, Tourism)", 15000, "per year"]),
    detail: "Per semester figure is tuition plus the Rs 5,000 miscellaneous charge.",
  }, fee("302,950", "15,000", "5,000"));
  nust.add("fee", "International students 2026-27", {
    programmes: "All undergraduate programmes", year: "2026-27", category: "International students",
    items: it(["Admission processing (once)", "USD 600", "once"], ["Tuition", "USD 5,400", "per year"]),
  }, fee("USD 600", "USD 5,400"));
  nust.add("scholarship", "NUST Need Based Financial Aid", {
    name: "NUST Need Based Financial Aid", provider: "NUST", kind: "Need-based", eligibility: "Undergraduate and Masters students admitted on merit whose families cannot meet the cost.",
    financial: "Judged on family income and assets given in the form.", coverage: "Partial or full academic expenses for part or all of the degree (up to 4 years for undergraduates)",
    covers: "Academic expenses; also tuition deferment, interest-free loans and instalments (not for first-semester dues)",
    procedure: "Submit the online NUST Need Based Financial Aid Application Form (NFAAF) with the admission application. Applicants must also apply for outside schemes such as PEEF, BEEF, SEEF and CMEEF.",
    status: "Available through university admission", url: B + "scholarships/need-based-financial-aid/",
  }, need("NFAAF", "PEEF"));
  nust.add("scholarship", "NUST merit cash assistance", {
    name: "GPA-based cash assistance", provider: "NUST", kind: "Merit", eligibility: "Enrolled undergraduates with a high GPA.",
    academic: "GPA 3.5 and above", coverage: "Rs 2,000, 2,500 or 3,000 per month depending on GPA band", covers: "Monthly cash",
    status: "Available through university admission", url: B + "scholarships/financial-assistance-for-undergraduate-students/",
  }, ug("2,000", "2,500", "3,000"));
  nust.add("scholarship", "Ihsan Trust loan at NUST", {
    name: "Ihsan Trust interest-free loan", provider: "Ihsan Trust with NUST", kind: "Interest-free loan", eligibility: "NUST students who need help with tuition.",
    status: "Recurring scheme, dates not announced", url: B + "scholarships/interest-free-loan-ihsan-trust/",
  }, loan("Ihsan"));
  nust.add("facility", "Career Development Center", { campus: "Islamabad main campus (H-12)", name: "Career Development Center", kind: "Career office", detail: "Runs a soft-skills programme and student career services.", url: "https://cdc.nust.edu.pk" }, cdc("Soft Skills"));
}

// ── FAST-NUCES ──
const fast = uni("fast");
{
  const O = "National University of Computer and Emerging Sciences";
  const B = "https://www.nu.edu.pk/";
  const hist = src(O, B + "University/History", "History");
  const contact = src(O, B + "home/ContactUs", "Contact Us");
  const list = src(O, B + "Degree-Programs", "Degree Programs");
  const elig = src(O, B + "Admissions/EligibilityCriteria", "Eligibility Criteria");
  const test = src(O, B + "Admissions/TestPattern", "Test Pattern");
  const sched = src(O, B + "Admissions/Schedule", "Admission Schedule");
  const fee = src(O, B + "Admissions/FeeStructure", "Fee Structure");
  const sch = src(O, B + "Admissions/Scholarship", "Financial Assistance and Scholarships");
  const place = src(O, B + "Services/PlacementOffice", "Career Services Office");
  const dcs = src(O, "https://isb.nu.edu.pk/NEW/Academics/Faculty-DCS.php", "Faculty, Department of Computer Science, Islamabad");
  const url = B + "Admissions/";
  fast.add("university", "FAST-NUCES", {
    name: "National University of Computer and Emerging Sciences", short: "FAST-NUCES", city: "Islamabad", province: "Islamabad", sector: "Private",
    founded: "July 2000 (federal charter)", hec: true, website: "https://www.nu.edu.pk", admissionUrl: url + "HowToApply", phone: "051 111-128-128", address: "A.K. Brohi Road, H-11/4, Islamabad (Islamabad campus)",
    about: "Private university with a federal charter. Known mainly for computing, and also offers engineering and business degrees. Programmes differ by campus.",
    coverage: "Full", gaps: ["Hostel and transport charges", "Graduate employment rate", "Heads of most departments"],
  }, [hist("July 01, 2000"), contact("H-11/4")]);
  [["Islamabad", "Islamabad"], ["Lahore", "Punjab"], ["Karachi", "Sindh"], ["Peshawar", "Khyber Pakhtunkhwa"], ["Chiniot-Faisalabad", "Punjab"], ["Multan", "Punjab"]]
    .forEach(([c, province]) => fast.add("campus", c + " campus", { name: c + " campus", city: c, province }, contact(c)));
  fast.programmes(`
Bachelor of Business Administration | Chiniot-Faisalabad; Islamabad; Lahore
BS Accounting and Finance | Islamabad; Lahore
BS Artificial Intelligence | Chiniot-Faisalabad; Islamabad; Karachi; Lahore; Multan; Peshawar
BS Business Analytics | Chiniot-Faisalabad; Islamabad; Karachi; Lahore; Multan
BS Civil Engineering | Lahore
BS Computer Engineering | Chiniot-Faisalabad; Islamabad; Karachi; Lahore; Peshawar
BS Computer Science | Chiniot-Faisalabad; Islamabad; Karachi; Lahore; Multan; Peshawar
BS Cyber Security | Islamabad; Karachi; Lahore
BS Data Science | Islamabad; Karachi; Lahore
BS Electrical Engineering | Chiniot-Faisalabad; Islamabad; Karachi; Lahore
BS Financial Technology | Chiniot-Faisalabad; Islamabad; Karachi; Lahore
BS Software Engineering | Chiniot-Faisalabad; Islamabad; Karachi; Lahore; Multan; Peshawar`, list);
  fast.add("admission", "Engineering programmes", {
    scope: "Engineering programmes", minMatric: "60%", minInter: "60%", subjects: "Pre-Engineering or ICS.", tests: ["FAST test", "SAT", "NTS NAT"],
    formula: w(["HSSC", 50], ["Admission test", 33], ["SSC", 17]), applicationFee: "Rs 3,000",
  }, [elig("33%", "50%", "17%", "60%"), fee("3,000")]);
  fast.add("admission", "Computing programmes", {
    scope: "Computing programmes", minMatric: "60%", minInter: "50%", subjects: "Mathematics at HSSC. Pre-Medical students need additional mathematics.", tests: ["FAST test", "SAT", "NTS NAT"],
    formula: w(["Admission test", 50], ["HSSC", 40], ["SSC", 10]), applicationFee: "Rs 3,000",
  }, [elig("50%", "40%", "10%", "60%"), fee("3,000")]);
  fast.add("admission", "Business programmes", {
    scope: "BBA, Accounting & Finance, Business Analytics, Financial Technology", minMatric: "60%", minInter: "50%", subjects: "Any subject group.", tests: ["FAST test", "SAT", "NTS NAT"],
    formula: w(["Admission test", 50], ["HSSC", 40], ["SSC", 10]), applicationFee: "Rs 3,000",
  }, [elig("50%", "40%", "10%", "60%"), fee("3,000")]);
  fast.add("test", "FAST test", {
    name: "FAST test", usedFor: "All undergraduate programmes", format: "Computer-based multiple choice with negative marking. Figures are percentages of the paper.",
    sections: sec(["Computing and Engineering", "Advanced Mathematics 50%, Basic Mathematics 20%, Analytical Skills & IQ 20%, English 10%"], ["Business", "Basic Mathematics 50%, Analytical Skills & IQ 25%, Essay Writing 15%, English 10%"]),
    fee: "Rs 3,000 application fee", syllabusUrl: url + "TestPattern",
    pastPapers: "We found no official FAST past papers.", fwf: "FWF offers FAST-style practice in the Exam Simulator. It is written by FWF.",
  }, test("Adv. Math", "Basic Math", "Essay Writing"));
  fast.add("cycle", "Spring 2027", {
    name: "Spring 2027 admissions (tentative)", url: url + "Schedule",
    dates: [d("Submit application", "apply", "2026-12-04", "2027-01-02", true), d("Admission test", "test", "2027-01-09", "2027-01-09", true), d("Merit list", "result", "2027-01-11", "2027-01-11", true), d("Admission formalities", "other", "2027-01-13", "2027-01-15", true), d("Classes start", "classes", "2027-01-18", "", true)],
  }, sched("2027"));
  fast.add("fee", "All undergraduate programmes 2026-27", {
    programmes: "All undergraduate programmes", year: "2026-27", category: "National students", perCredit: 12000,
    items: it(["Admission fee (once)", 30000, "once"], ["Security deposit (refundable)", 20000, "once"], ["Tuition", 12000, "per credit hour"], ["Student activities", 2500, "per semester"]),
    detail: "FAST charges by credit hour, so the semester total depends on the courses taken. For example, 16 credit hours would be 16 × Rs 12,000 = Rs 192,000 plus Rs 2,500. That example is our arithmetic, not a published total.",
  }, fee("12,000", "30,000", "20,000", "2,500"));
  fast.add("scholarship", "FAST merit scholarship", {
    name: "Merit scholarship for board and campus toppers", provider: "FAST-NUCES", kind: "Merit", eligibility: "Top three position holders of each examination board in the year of admission, and the top three on each campus merit list.",
    academic: "Semester GPA of 3.0 or higher to continue", coverage: "Tuition for up to 8 semesters", covers: "Tuition only", procedure: "Awarded on the admission merit list.",
    status: "Available through university admission", url: url + "Scholarship",
  }, sch("Top Three", "3.0", "8 semesters"));
  fast.add("scholarship", "FAST study loan", {
    name: "Interest-free study loan", provider: "FAST-NUCES", kind: "Interest-free loan", eligibility: "Bright students who cannot afford the fee.", covers: "Tuition only",
    procedure: "Submit the loan form from the scholarship page.", status: "Available through university admission", url: url + "Scholarship",
  }, sch("interest-free study loans"));
  fast.add("scholarship", "Sindh Endowment Board at FAST", {
    name: "Sindh Government Endowment Board scholarship", provider: "Government of Sindh", kind: "Provincial", eligibility: "Sindh students at FAST. Check the page for the domicile rules.",
    status: "Recurring scheme, dates not announced", url: url + "Scholarship",
  }, sch("Sindh Gov"));
  fast.add("faculty", "Dr. Muhammad Arshad Islam", { name: "Dr. Muhammad Arshad Islam", role: "Head of Department, Computer Science, Islamabad campus", qualification: "PhD, University of Konstanz", url: "https://isb.nu.edu.pk/NEW/Academics/Faculty-DCS.php" }, dcs("Arshad Islam", "Konstanz"));
  fast.add("facility", "Career Services Office", { campus: "All campuses", name: "Career Services Office", kind: "Career office", detail: "Links students with employers for jobs and internships.", url: B + "Services/PlacementOffice" }, place("Career Services"));
}

// ── COMSATS ──
const comsats = uni("comsats");
{
  const O = "COMSATS University Islamabad";
  const B = "https://www.comsats.edu.pk/";
  const hist = src(O, B + "comsats-history", "History");
  const list = src(O, B + "academic-programs", "Academic Programs");
  const fee = src(O, B + "fee-structure", "Fee Structure, Fall 2025");
  const host = src(O, B + "comsats-hostels", "Hostels and Accommodation");
  const home = src(O, B, "COMSATS University Islamabad website");
  comsats.add("university", "COMSATS", {
    name: "COMSATS University Islamabad", short: "COMSATS", city: "Islamabad", province: "Islamabad", sector: "Public", founded: "1998 (university since April 2018)", hec: true,
    website: "https://www.comsats.edu.pk", admissionUrl: B + "comsats-admissions", phone: "+92-51-9049-5032", address: "Park Road, Tarlai Kalan, Islamabad",
    about: "Federal public university with seven physical campuses and a Virtual Campus. Strong range in computing, engineering, business and sciences.",
    coverage: "Partial", gaps: ["Admission criteria, merit formula and dates (the admission portal could not be read)", "Fees for 2026-27 (the page still shows Fall 2025)", "Which single campus offers some programmes", "Deans and heads of department", "Graduate employment rate"],
  }, [hist("1998", "April 2018"), home("Tarlai Kalan")]);
  [["Islamabad", "Islamabad"], ["Lahore", "Punjab"], ["Abbottabad", "Khyber Pakhtunkhwa"], ["Wah", "Punjab"], ["Attock", "Punjab"], ["Sahiwal", "Punjab"], ["Vehari", "Punjab"]]
    .forEach(([c, province]) => comsats.add("campus", c + " campus", { name: c + " campus", city: c, province }, list(c)));
  comsats.add("campus", "Virtual Campus", { name: "Virtual Campus", detail: "Distance learning." }, list("Virtual"));
  comsats.programmes(`
BS Computer Science | Islamabad; Lahore; Abbottabad; Wah; Attock; Sahiwal; Vehari
BS Cyber Security
BS Data Science
BS Artificial Intelligence | Islamabad; Lahore; Wah; Attock
BS Software Engineering | Islamabad; Lahore; Abbottabad; Wah; Attock; Sahiwal; Vehari
BS Electrical Engineering | Islamabad; Lahore; Abbottabad; Wah; Attock; Sahiwal
BS Computer Engineering | Islamabad; Lahore; Abbottabad; Wah; Attock; Sahiwal
BS Electrical (Electronics) Engineering | Islamabad; Abbottabad | | | Electronics
BS Chemical Engineering
BS Mechanical Engineering | Wah; Sahiwal
BS Civil Engineering | Abbottabad; Wah; Sahiwal
BS Business Administration | Islamabad; Lahore; Abbottabad; Wah; Attock; Sahiwal; Vehari; Virtual | | | Business Administration
BS Business Data Analytics | Islamabad; Lahore; Abbottabad
BS Economics | Islamabad; Lahore; Abbottabad; Vehari
BS Economics with Data Science | Islamabad; Lahore; Vehari
BS Development Studies
BS Auditing and Taxation | | | | Taxation
BS Accounting and Finance | Islamabad; Lahore; Wah; Attock; Sahiwal; Vehari | | | Accounting
BS Psychology | Islamabad; Lahore; Abbottabad; Wah; Virtual
BS Media and Communication Studies | Islamabad; Lahore; Vehari | | | Media
BS English | Islamabad; Lahore; Abbottabad; Attock; Sahiwal; Vehari; Virtual
BS International Relations
BS Mathematics | Islamabad; Lahore; Attock; Sahiwal; Vehari
BS Mathematics with Data Science | Islamabad; Lahore; Sahiwal; Vehari
BS Statistics
BS Chemistry | Islamabad; Lahore
BS Physics | Islamabad; Lahore
BS Bioinformatics | Islamabad; Sahiwal
BS Biosciences | | | | Bio
BS Microbiology
BS Agriculture
BS Food Science and Nutrition | | | | Nutrition
BS Environmental Sciences | Abbottabad; Vehari
BS Geophysics
BS Geology
BS Biochemistry
BS Medical Laboratory Technology | | | | Medical Lab
BS Biotechnology | Abbottabad; Sahiwal; Vehari
Bachelor of Architecture | Islamabad; Lahore
Bachelor of Design | Islamabad; Lahore
Bachelor of Interior Design | Islamabad; Lahore
Bachelor of Fine Arts
Doctor of Pharmacy (Pharm-D) | Lahore; Abbottabad | | | Pharm`, list, {});
  comsats.add("fee", "Undergraduate, Fall 2025", {
    programmes: "All undergraduate programmes", year: "Fall 2025 (latest published)", category: "National students",
    items: it(["Admission fee (once)", 22000, "once"], ["Registration", 7000, "per semester"], ["Computer Science, total", 146000, "total per semester"], ["Engineering, total", 151500, "total per semester"], ["Architecture and Design, total", 167000, "total per semester"], ["Pharmacy, total", 160500, "total per semester"], ["Other programmes, total", 135000, "total per semester"], ["Additional undergraduate course", 6000, "per credit hour"], ["Degree fee", 10000, "once"]),
    detail: "Totals include registration. This is last year's table: ask the campus for the current figure.",
  }, fee("146,000", "151,500", "167,000", "160,500", "135,000", "22,000", "7,000"));
  comsats.add("facility", "Hostels", { campus: "Selected campuses", name: "Hostel accommodation", kind: "Hostel", detail: "Arrangements differ by campus: some have their own hostels, others help students find nearby accommodation. Ask the campus before you rely on it.", url: B + "comsats-hostels" }, host("vary from campus to"));
}

// ── QAU ──
const qau = uni("qau");
{
  const O = "Quaid-i-Azam University";
  const B = "https://qau.edu.pk/";
  const home = src(O, B, "Quaid-i-Azam University website");
  const list = src(O, B + "undergraduate-programme-qau/", "Undergraduate Programmes");
  const rules = src(O, B + "rules-regulations-relating-to-bs-program-morning-evening/", "Rules and Regulations, BS Programme");
  const merit = src(O, B + "merit-calculator-undergraduate/", "Merit Calculator, Undergraduate");
  const fee = src(O, B + "bachelor-fee-structure/", "Bachelor Fee Structure");
  const aid = src(O, B + "financial-assistancescholarships/", "Financial Assistance and Scholarships");
  const off = src(O, B + "message-from-the-admissions-office/", "Message from the Admissions Office");
  qau.add("university", "QAU", {
    name: "Quaid-i-Azam University", short: "QAU", city: "Islamabad", province: "Islamabad", sector: "Public", founded: "1967", hec: true,
    website: "https://qau.edu.pk", admissionUrl: B + "message-from-the-admissions-office/", phone: "+92-51 9064 0000", address: "Islamabad",
    about: "Federal public university with a strong base in natural sciences and social sciences.",
    coverage: "Full", gaps: ["Dates for the next undergraduate intake", "Deans and heads of department", "Graduate employment rate"],
  }, home("1967", "9064 0000"));
  qau.add("campus", "Islamabad main campus", { name: "Islamabad main campus", city: "Islamabad", province: "Islamabad" }, home("Islamabad"));
  qau.programmes(`
BS Chemistry
BS Computer Science
BS Electronics
BS Geophysics
BS Information Technology
BS Mathematics
BS Physics
BS Statistics
BS Biochemistry
BS Bioinformatics
BS Biotechnology
BS Botany
BS Environmental Sciences
BS Microbiology
Doctor of Pharmacy (Pharm-D) | | | 5 years | Pharm
BS Zoology
BS Anthropology
BS Archaeology
BS Business Administration | | | | Business
BS Defence and Strategic Studies | | | | Strategic Studies
BS Economics
BS English
BS History
BS International Relations
BS Pakistan Studies
BS Political Science
BS Psychology
BS Public Administration
BS Social Work
BS Sociology
BS Tourism and Hospitality Management | | | | Tourism`, list, { campuses: ["Islamabad"] });
  qau.add("programme", "LLB", { name: "LLB", field: "law", level: "Undergraduate", campuses: ["Islamabad"] }, { ...list("LLB"), status: "conflict" },
    "QAU pages disagree on the length: one describes a 4-year LLB and another a 5-year LLB. Confirm with the School of Law.");
  qau.add("admission", "BS programmes", {
    scope: "BS programmes (except Pharm-D and LLB)", minInter: "50% in HSSC Part I", formula: w(["Intermediate marks", 70], ["Matric marks", 30]),
    method: "QAU's calculator: Merit = (Matric marks / total) × 30 + (Intermediate marks / total) × 70. No entry test appears in this formula.",
    process: "Undergraduate admission usually starts in June.",
  }, [merit("30", "70"), rules("50%")]);
  qau.add("admission", "Doctor of Pharmacy", { scope: "Doctor of Pharmacy (Pharm-D)", minInter: "60% in FSc Pre-Medical", subjects: "FSc Pre-Medical." }, list("60%", "Pharm-D"));
  qau.add("admission", "LLB", { scope: "LLB", tests: ["LAT"], formula: w(["HSSC Part I", 50], ["LAT", 30], ["SSC", 20]) }, [merit("LAT")]);
  const g1 = "BBA, Computer Science, IT, Pharmacy, Law, English, Politics and International Relations";
  qau.add("fee", "Professional group regular, Fall 2026", {
    programmes: g1, year: "Fall 2026", category: "Regular", perSemester: 68490,
    items: it(["Admission charges", 35040, "once"], ["Admission charges, Law/CS/IT", 38040, "once"], ["Admission charges, Pharmacy", 37040, "once"], ["Semester dues", 68490, "per semester"]),
  }, fee("68,490", "35,040", "38,040", "37,040"));
  qau.add("fee", "Professional group self-finance, Fall 2026", { programmes: g1, year: "Fall 2026", category: "Self-finance", perSemester: 142140, items: it(["Semester dues", 142140, "per semester"]) }, fee("142,140"));
  qau.add("fee", "Other BS programmes, Fall 2026", {
    programmes: "Other BS programmes", year: "Fall 2026", category: "Regular and self-finance",
    items: it(["Total at admission, regular", 100600, "first payment"], ["Total at admission, self-finance", 154830, "first payment"]),
    detail: "These are the totals due at admission. They include one-time charges, so later semesters cost less.",
  }, fee("100,600", "154,830"));
  qau.add("scholarship", "QAU financial assistance", {
    name: "Need and merit support through the Office of Student Financial Aid", provider: "QAU, HEC and donors", kind: "Need-based", eligibility: "Enrolled students. Each scheme has its own rules.",
    procedure: "Apply through the Office of Student Financial Aid after admission.", contact: "+92-51-9064-4091", status: "Recurring scheme, dates not announced", url: B + "financial-assistancescholarships/",
  }, aid("9064"));
  void off;
}

// ── PIEAS ──
const pieas = uni("pieas");
{
  const O = "Pakistan Institute of Engineering and Applied Sciences";
  const A = "https://admissions.pieas.edu.pk/Admissions/";
  const about = src(O, "https://www.pieas.edu.pk/about-us.cshtml", "About PIEAS");
  const bs = src(O, A + "BS.html", "BS Admissions");
  const leaf = src(O, A + "Contents/Information%20leaflet%20BS-Programs-Updated_02012026.pdf", "Information Leaflet, BS Programmes 2026", { published: "2026-01-02" });
  const pat = src(O, A + "Contents/WrittenTestPatternforBSPrograms2025.pdf", "Written Test Pattern for BS Programmes");
  const sched = src(O, A + "schedule.html", "Admission Schedule");
  const fee = src(O, A + "Contents/FeeStructure2026.pdf", "Fee Structure 2026");
  const sch = src(O, "https://www.pieas.edu.pk/scholarships/", "Scholarships");
  pieas.add("university", "PIEAS", {
    name: "Pakistan Institute of Engineering & Applied Sciences", short: "PIEAS", city: "Islamabad", province: "Islamabad", sector: "Public",
    founded: "1967 (degree-awarding since April 2000)", hec: true, website: "https://www.pieas.edu.pk", admissionUrl: "https://admissions.pieas.edu.pk", address: "Islamabad",
    about: "Federal public institute focused on engineering and applied sciences. It began in 1967 as the Reactor School.",
    coverage: "Full", gaps: ["Dates for the 2027 intake (the 2026 cycle is closed)", "Graduate employment rate"],
  }, about("1967", "April 2000"));
  pieas.add("campus", "Islamabad campus", { name: "Islamabad campus", city: "Islamabad", province: "Islamabad" }, about("Islamabad"));
  pieas.programmes(`
BS Chemical Engineering | | | | Chemical
BS Computer and Information Sciences | | | | Information Sciences
BS Electrical Engineering | | | | Electrical
BS Mechanical Engineering | | | | Mechanical
BS Metallurgy and Materials Engineering | | | | Materials
BS Physics | | | | Physics`, leaf, { campuses: ["Islamabad"] });
  pieas.add("admission", "BS programmes", {
    scope: "All BS programmes", cycle: "2026 (closed)", minMatric: "60%", minInter: "60%",
    subjects: "Pre-Engineering or ICS for engineering. Pre-Medical students may apply for Computer & Information Sciences and Physics, and for engineering with additional mathematics.",
    tests: ["PIEAS test"], formula: w(["PIEAS written test (percentile)", 60], ["HSSC Part I", 25], ["SSC", 15]),
    applicationFee: "Rs 3,500 (Rs 4,000 with late fee)",
  }, [leaf("60 %"), fee("3,500", "4,000")], "The leaflet prints \"HSC\" for the 15% part; from the context it means Matric (SSC).");
  pieas.add("test", "PIEAS test", {
    name: "PIEAS test", usedFor: "All BS programmes", format: "100 multiple-choice questions in 180 minutes, no negative marking. Numbers below are questions.",
    sections: sec(["Pre-Engineering", "Mathematics 30, Physics 30, Chemistry 30, English 10"], ["Pre-Medical", "Mathematics (SSC) 30, Physics 30, Chemistry 30, English 10"], ["ICS", "Mathematics 30, Physics 30, Computer Science 30, English 10"], ["Science General", "Mathematics 60, Physics (SSC) 30, English 10"]),
    fee: "Rs 3,500", syllabusUrl: A + "Contents/WrittenTestPatternforBSPrograms2025.pdf", pastPapers: "We found no official PIEAS past papers.",
  }, pat("100", "180"));
  pieas.add("cycle", "BS 2026", {
    name: "BS admissions 2026-2030", detail: "This cycle is over. In 2026 the portal opened on 8 February. The 2027 dates were not published when we checked.", url: A + "schedule.html",
    dates: [d("Applications, first test", "apply", "2026-02-08", "2026-04-01"), d("First written test", "test", "2026-04-12", "2026-04-12"), d("Applications, second test", "apply", "2026-04-15", "2026-06-30"), d("Second written test", "test", "2026-07-12", "2026-07-12")],
  }, sched("April 12, 2026", "February 08, 2026", "July 12, 2026"));
  pieas.add("fee", "BS programmes 2026", {
    programmes: "All BS programmes", year: "2026", category: "Regular students", perSemester: 103000, perCredit: 4000,
    items: it(["Admission charges (once)", 35000, "once"], ["Security (refundable)", 25000, "once"], ["Tuition", 4000, "per credit hour"], ["IT services", 15000, "per semester"], ["Student services", 16000, "per semester"], ["Transport (optional)", 25000, "per semester"], ["Hostel", "3,000 to 13,500", "per month"], ["Degree, transcript and convocation", 20000, "once"]),
    detail: "PIEAS works its example on 18 credit hours: Rs 72,000 tuition plus Rs 31,000 services, without accommodation or transport.",
  }, fee("4,000", "35,000", "25,000", "15,000", "16,000", "72,000", "13,500"));
  pieas.add("scholarship", "PIEAS need-based and Qarz-e-Hasna", {
    name: "Need-based scholarships and Qarz-e-Hasna", provider: "PIEAS", kind: "Need-based", eligibility: "Enrolled BS students in financial need.", academic: "GPA of at least 2.67 to continue",
    procedure: "Apply in the first three weeks of the Fall semester.", status: "Recurring scheme, dates not announced", url: "https://www.pieas.edu.pk/scholarships/",
  }, sch("2.67"));
  pieas.add("scholarship", "PIEAS Endowment", {
    name: "Endowment and donor scholarships (ESF, Rizvee-Kidwai)", provider: "PIEAS and donors", kind: "Alumni or donor", eligibility: "Set by each donor.", status: "Recurring scheme, dates not announced", url: "https://www.pieas.edu.pk/scholarships/",
  }, sch("Rizvee"));
  pieas.add("faculty", "Dr. Anila Usman", { name: "Dr. Anila Usman", role: "Rector", url: "https://www.pieas.edu.pk/about-us.cshtml" }, about("Anila Usman"));
  pieas.add("faculty", "Dr. Jamil Ahmed", { name: "Dr. Jamil Ahmed", role: "Pro-Rector", url: "https://www.pieas.edu.pk/about-us.cshtml" }, about("Jamil Ahm"));
  void bs;
}

export default [nust, fast, comsats, qau, pieas].flatMap((u) => u.records);
