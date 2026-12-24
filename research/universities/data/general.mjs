// National records: tests, scholarships, labour statistics and career guides.
import { uni, src, sec, d } from "../kit.mjs";

const g = uni("general");

// ── MDCAT ──
const PMDC = "Pakistan Medical and Dental Council";
const mdcat = src(PMDC, "https://pmdc.pk/Documents/Others/Public Notice Regarding Opening of Online Registration Portal for MDCAT-2026.pdf".replace(/ /g, "%20"), "Public Notice, MDCAT 2026");
const ext = src(PMDC, "https://pmdc.pk/Documents/Others/Notification -Timelines Extension for Admission 2026-27 (1388).pdf".replace(/ /g, "%20"), "Timelines Extension for Admission 2026-27", { published: "2026-12-24" });
g.add("test", "MDCAT", {
  name: "MDCAT", usedFor: "MBBS and BDS at every medical and dental college in Pakistan", format: "Paper-based test of 180 multiple-choice questions with no negative marking. Numbers below are questions.",
  sections: sec(["All candidates", "Biology 81, Chemistry 45, Physics 36, English 9, Logical Reasoning 9"]), fee: "Rs 9,000 (2026)", syllabusUrl: "https://pmdc.pk",
  pastPapers: "We found no past papers published by PMDC. Papers shared online are recalled by students.",
}, mdcat("180 MCQs with no negative marking", "Chemistry 45", "Physics 36", "PKR 9,000"));
g.add("cycle", "MDCAT 2026 and medical admission 2026-27", {
  name: "MDCAT 2026 and medical admission 2026-27", detail: "The 2026 test is over. These are PMDC's extended last dates for colleges to finish admission. Each province sets its own application dates.",
  dates: [d("MDCAT 2026", "test", "2026-08-16", "2026-08-16"), d("Private medical colleges finish admission", "other", "", "2027-02-28"), d("Private dental colleges finish admission", "other", "", "2027-03-31")], url: "https://pmdc.pk",
}, [mdcat("16th August 2026"), ext("28February2O27", "3l March 2O27")]);

// ── Government scholarships ──
const HEC = "Higher Education Commission";
const NBS = "https://www.hec.gov.pk/english/scholarshipsgrants/NBS/Pages/default.aspx";
const EHS = "https://www.hec.gov.pk/english/scholarshipsgrants/Ehsaas/Pages/default.aspx";
g.add("scholarship", "HEC Need Based Scholarships", {
  name: "HEC Need Based Scholarships", provider: HEC, kind: "Government", eligibility: "Undergraduates in financial need at participating public universities.",
  procedure: "Apply through the financial aid office of your university after admission.", status: "Recurring scheme, dates not announced", url: NBS,
}, src(HEC, NBS, "HEC Need Based Scholarships")("HEC Need Based Scholarships"));
g.add("scholarship", "BISP Scholarships for Undergraduates", {
  name: "BISP Scholarships for Undergraduates", provider: "HEC and Benazir Income Support Programme", kind: "Government", eligibility: "Undergraduates from low-income families at participating public universities.",
  procedure: "Watch the HEC page and your university's financial aid office for the next phase.", status: "Recurring scheme, dates not announced", url: EHS,
}, src(HEC, EHS, "BISP Scholarships for Undergraduates")("BISP Scholarships for Undergraduates", "lowest income quint"));

// ── National labour statistics ──
const LFS = src("Pakistan Bureau of Statistics", "https://www.pbs.gov.pk/wp-content/uploads/2020/07/LFS-2024-25-Annual-Report.pdf", "Labour Force Survey 2024-25, Annual Report");
const def = "Unemployed means without work, available and looking for work, as the survey defines it. National figure: it is not about one university or one degree field.";
g.add("stat", "Unemployment rate, all education levels", { label: "Unemployment rate, all education levels", value: "7.1%", period: "2024-25", reportedBy: "Pakistan Bureau of Statistics", independent: true, definition: def, detail: "Men 6.0%, women 10.5%." }, LFS("Total 77.2 5.9 83.1 96.5 179.6 7.1", "22.7 7.1 6.0 10.5"));
g.add("stat", "Unemployment rate, degree holders", { label: "Unemployment rate, degree holders", value: "10.9%", period: "2024-25", reportedBy: "Pakistan Bureau of Statistics", independent: true, definition: def, detail: "Men 7.0%, women 24.1%. Degree holders have a higher rate than the national average, and the gap for women is large." }, LFS("10.9", "24.1"));
g.add("stat", "Unemployment rate, Master's and above", { label: "Unemployment rate, Master's and above", value: "11.7%", period: "2024-25", reportedBy: "Pakistan Bureau of Statistics", independent: true, definition: def, detail: "Men 6.5%, women 24.0%." }, LFS("11.7", "24.0"));

// ── Career guides ── written by FWF. No salaries or placement rates.
const fwf = { title: "FWF career guide", url: "", org: "Future With Farhan", published: "", accessed: "2026-12-25", status: "guidance", check: [] };
const NOTE = "General guidance from FWF, not official statistics. Conditions differ by city, employer and year.";
const career = (field, title, x) => g.add("career", title, { field, ...x, limits: `${x.limits ? x.limits + " " : ""}${NOTE}` }, fwf);

career("computing", "Computing and software", {
  roles: ["Software developer", "Data analyst", "Data or machine learning engineer", "Cyber security analyst", "Quality assurance engineer", "Cloud or DevOps engineer", "Product or UX designer"],
  industries: ["Software houses", "Banks and fintech", "Telecom", "E-commerce", "Health technology", "Government IT"],
  government: "IT boards, NADRA, federal and provincial IT departments, defence organisations", private: "Software exporters, start-ups, banks, telecom companies", international: "Remote contracts, relocation for skilled developers, graduate study",
  higherEducation: "MS in Computer Science, Data Science, AI or Cyber Security", certifications: "Cloud (AWS, Azure, Google), networking (CCNA), security (Security+)",
  skills: ["Programming", "Data structures", "Databases", "Git", "Problem solving", "Clear written English"], growth: "Junior developer, senior developer, team lead, then architect or engineering manager",
  market: "Work is available locally and remotely, and freelancing is common. Entry-level roles are competitive, and a portfolio of real projects often matters more than the degree title. AI tools are changing junior work, so strong fundamentals are worth more than one framework.",
});
career("engineering", "Engineering", {
  roles: ["Design engineer", "Site or project engineer", "Maintenance engineer", "Quality engineer", "Production engineer", "Energy or power engineer"],
  industries: ["Construction", "Power and energy", "Manufacturing", "Oil and gas", "Automotive", "Telecom", "Consulting"],
  government: "WAPDA, distribution companies, NHA, public works, defence organisations", private: "Contractors, consultants, factories, renewable energy companies", international: "Gulf construction and energy projects, graduate study",
  higherEducation: "MS in a specialisation, or an MBA for management roles", certifications: "PEC registration (needed to practise as an engineer), then PMP or software such as AutoCAD, Revit and SolidWorks",
  skills: ["Mathematics and physics", "Design software", "Project planning", "Safety", "Report writing", "Teamwork"], growth: "Trainee engineer, engineer, senior engineer, then project manager. Professional Engineer status with experience",
  market: "Hiring follows construction, energy and factory investment, so it rises and falls. Trainee positions are competitive in every branch. Solar, energy efficiency and automation are growing areas.",
  limits: "Choose a PEC-accredited programme: without it you cannot register as an engineer.",
});
career("health", "Medicine and health sciences", {
  roles: ["Doctor", "Dentist", "Pharmacist", "Nurse", "Physical therapist", "Medical laboratory scientist", "Nutritionist", "Public health officer"],
  industries: ["Hospitals", "Clinics", "Pharmaceutical companies", "Laboratories", "NGOs", "Medical education"],
  government: "Provincial health departments, teaching hospitals, armed forces medical services", private: "Private hospitals, pharmacies, diagnostic laboratories, pharma companies", international: "Licensing exams such as PLAB or UKMLA, USMLE, Gulf exams and NCLEX for nurses",
  higherEducation: "FCPS, MD or MS for doctors; MPhil or MPH for other health graduates", certifications: "Registration with PMDC, the Pharmacy Council, or the Nursing and Midwifery Council",
  skills: ["Patient communication", "Clinical reasoning", "Careful record keeping", "Ethics", "Working under pressure"], growth: "House job, medical officer, postgraduate training, consultant",
  market: "Doctors face strong competition for training seats and city jobs. Nursing and some allied health fields have wide demand at home and abroad.",
  limits: "Check that the college is recognised by the right council before you accept a seat.",
});
career("business", "Business, accounting and finance", {
  roles: ["Accountant", "Financial analyst", "Marketing executive", "Human resources officer", "Supply chain officer", "Business analyst", "Entrepreneur"],
  industries: ["Banks", "Consumer goods", "Audit firms", "Retail and e-commerce", "Telecom", "Consulting"],
  government: "State Bank, FBR, SECP, public sector companies, CSS", private: "Banks, multinational companies, audit firms, start-ups", international: "Gulf finance roles, shared service centres, graduate study",
  higherEducation: "MBA, MS Finance, MS Supply Chain", certifications: "CA, ACCA, CMA, CFA, digital marketing certificates",
  skills: ["Excel and data analysis", "Communication", "Accounting basics", "Presentation", "Negotiation"], growth: "Trainee or officer, assistant manager, manager, then head of department",
  market: "There are many graduates, so internships and a professional qualification make a clear difference. Analytics, supply chain and digital marketing are growing.",
});
career("sciences", "Mathematics, physics, chemistry and statistics", {
  roles: ["Teacher or lecturer", "Laboratory analyst", "Statistician", "Data analyst", "Quality control officer", "Researcher"],
  industries: ["Education", "Pharmaceuticals", "Chemicals", "Banks and insurance", "Research organisations"],
  government: "Education departments, PAEC, PCSIR, Bureau of Statistics", private: "Schools and academies, pharma and chemical companies, analytics teams", international: "Funded MS and PhD positions",
  higherEducation: "MS or PhD, which most research and university jobs require", certifications: "B.Ed for teaching; actuarial exams for mathematicians; Python or R",
  skills: ["Analytical thinking", "Laboratory methods", "Statistics", "Programming", "Scientific writing"], growth: "Lecturer or analyst, then senior researcher or professor with a PhD",
  market: "Pure science jobs are limited at BS level. Adding programming, statistics or a teaching qualification opens many more options.",
});
career("life", "Biology, biotechnology and microbiology", {
  roles: ["Laboratory technologist", "Quality control officer", "Research assistant", "Biology teacher", "Regulatory affairs officer"],
  industries: ["Pharmaceuticals", "Diagnostics", "Food testing", "Agriculture biotechnology", "Education"],
  government: "NIH, NIBGE, PARC, forensic laboratories, health departments", private: "Pharma companies, diagnostic laboratories, food companies", international: "Funded MS and PhD positions",
  higherEducation: "MS or PhD, needed for most research careers", certifications: "Laboratory quality (ISO 17025), good manufacturing practice, bioinformatics tools",
  skills: ["Laboratory techniques", "Data analysis", "Careful documentation", "Scientific writing"], growth: "Analyst or technologist, senior analyst, laboratory manager or researcher",
  market: "Entry-level laboratory jobs are competitive. Bioinformatics and quality assurance skills help graduates stand out.",
});
career("agriculture", "Agriculture and food sciences", {
  roles: ["Agriculture officer", "Food technologist", "Quality assurance officer", "Seed or crop specialist", "Farm manager"],
  industries: ["Seed and fertiliser", "Food processing", "Dairy and livestock", "Agri-technology", "NGOs"],
  government: "Provincial agriculture departments, food authorities, PARC", private: "Fertiliser, seed and food companies, own farm or business", international: "Funded graduate study, food safety roles",
  higherEducation: "MSc (Hons) or PhD in a crop, soil or food specialisation", certifications: "Food safety (HACCP, ISO 22000)",
  skills: ["Field work", "Quality testing", "Sales", "Data recording", "Farm economics"], growth: "Field or quality officer, area manager, then technical or production head",
  market: "Food processing and food safety are growing. Many field jobs include sales targets and work outside big cities.",
});
career("earth", "Environment, geology and geography", {
  roles: ["Environmental officer", "GIS analyst", "Geologist", "Climate or disaster risk officer", "Health and safety officer"],
  industries: ["Consulting", "Mining", "Oil and gas", "Construction", "NGOs"],
  government: "Environmental protection agencies, Geological Survey, SUPARCO, NDMA", private: "Environmental consultants, mining and energy companies", international: "Climate projects, graduate study",
  higherEducation: "MS in Environmental Science, GIS or Geology", certifications: "GIS software, NEBOSH or IOSH safety certificates",
  skills: ["GIS", "Field survey", "Report writing", "Data analysis"], growth: "Field or GIS officer, specialist, then project manager",
  market: "GIS and climate work is growing, often on fixed-term projects. Geology hiring depends on mining and energy investment.",
});
career("social", "Social sciences and international relations", {
  roles: ["Civil servant", "Policy or research officer", "NGO programme officer", "Counsellor (with further training)", "Human resources officer", "Teacher"],
  industries: ["Government", "NGOs", "Research organisations", "Education", "Media"],
  government: "CSS and provincial services, planning departments", private: "NGOs, think tanks, survey companies, schools", international: "UN agencies, scholarships for graduate study",
  higherEducation: "MPhil or MS. Clinical psychology needs supervised postgraduate training", certifications: "Monitoring and evaluation, SPSS or Stata",
  skills: ["Research methods", "Writing", "Statistics", "Interviewing", "Public speaking"], growth: "Officer, senior officer, then programme or policy manager",
  market: "Many students aim for CSS, where seats are very few, so plan a second route. Data and research skills improve chances in NGOs and policy work.",
});
career("law", "Law", {
  roles: ["Advocate", "Corporate counsel", "Judge or prosecutor", "Legal researcher", "Compliance officer"],
  industries: ["Law firms", "Courts", "Banks and companies", "NGOs"],
  government: "Judiciary, prosecution, law departments", private: "Law chambers, corporate legal teams, tax practice", international: "LLM abroad, international organisations",
  higherEducation: "LLM", certifications: "Bar enrolment after the Law GAT and training period",
  skills: ["Reading and drafting", "Argument", "Research", "Negotiation", "Urdu and English"], growth: "Trainee, advocate of lower courts, High Court, then Supreme Court",
  market: "The first years in practice are often low-paid. Corporate, tax and technology law are growing.",
  limits: "Check that the Pakistan Bar Council recognises the law college.",
});
career("media", "Media and communication", {
  roles: ["Journalist", "Content writer", "Video producer", "Social media manager", "Public relations officer"],
  industries: ["News media", "Digital agencies", "Advertising", "NGOs", "Corporate communication"],
  government: "Information departments, public relations offices, state media", private: "Channels, agencies, brands, own digital channel", international: "Remote content work, graduate study",
  higherEducation: "MS in Media Studies or Development Communication", certifications: "Digital marketing, video editing",
  skills: ["Writing", "Editing", "Camera and design tools", "Audience data", "Fact checking"], growth: "Reporter or executive, producer or manager, then editor or head of content",
  market: "Traditional newsrooms are shrinking while digital content is growing. A public portfolio matters more than grades.",
});
career("design", "Architecture, art and design", {
  roles: ["Architect", "Interior designer", "Graphic designer", "UX or UI designer", "Product designer", "Animator"],
  industries: ["Architecture firms", "Construction", "Advertising", "Software", "Fashion and textiles"],
  government: "Development authorities, public works", private: "Design studios, software houses, own practice", international: "Remote design work, graduate study",
  higherEducation: "Master's in Architecture, Urban Design or Interaction Design", certifications: "PCATP registration for architects",
  skills: ["Drawing", "Design software", "Client communication", "Time management"], growth: "Junior designer, senior designer, then studio lead or own practice",
  market: "Digital and product design offers remote work. Architecture takes longer to establish and follows the construction market.",
  limits: "Architects must register with PCATP, so choose a recognised programme.",
});
career("humanities", "Languages, history and Islamic studies", {
  roles: ["Teacher or lecturer", "Translator", "Content writer", "Editor", "Civil servant", "Museum or archive officer"],
  industries: ["Education", "Publishing", "Media", "Government"],
  government: "Education departments, CSS, archives", private: "Schools, academies, publishers, content companies", international: "Language teaching, translation, graduate study",
  higherEducation: "MPhil or PhD for university teaching", certifications: "TESOL or CELTA, B.Ed",
  skills: ["Writing", "Editing", "Teaching", "Research", "Second language"], growth: "Teacher or writer, then senior teacher, editor or lecturer",
  market: "Teaching is the main route. Writing, translation and digital skills add freelance options, though AI tools are changing routine writing work.",
});
career("education", "Education and teaching", {
  roles: ["School teacher", "Subject specialist", "Curriculum developer", "School administrator", "Education technology specialist"],
  industries: ["Schools", "NGOs", "Education technology", "Publishing"],
  government: "Provincial education departments", private: "Private school systems, academies, online tutoring", international: "Teaching in the Gulf, graduate study",
  higherEducation: "MPhil Education or Educational Leadership", certifications: "B.Ed, teaching licence where your province requires one",
  skills: ["Lesson planning", "Classroom management", "Assessment", "Communication", "Digital teaching"], growth: "Teacher, head of department, then principal",
  market: "Jobs are widely available but pay varies greatly between schools. Government posts are competitive and depend on recruitment rounds.",
});

export default g.records;
