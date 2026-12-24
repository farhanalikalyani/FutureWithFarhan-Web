// Batch 4 and 5: Khyber Pakhtunkhwa, Balochistan, Gilgit-Baltistan, AJK
import { uni, src, w, sec } from "../kit.mjs";

const HEC = src("Higher Education Commission", "https://www.hec.gov.pk/english/universities/pages/recognised.aspx", "HEC Recognised Universities and DAIs");

// ── UET Peshawar ──
const uetp = uni("uet-peshawar");
{
  const O = "University of Engineering and Technology, Peshawar";
  const home = src(O, "https://www.uetpeshawar.edu.pk/", "UET Peshawar website");
  const PDF = "https://www.uetpeshawar.edu.pk/wp-content/uploads/2026/08/UG-Prospectus-2026-27-17-08-2026.pdf";
  const pros = src(O, PDF, "Undergraduate Prospectus 2026-27", { published: "2026-08-17" });
  uetp.add("university", "UET Peshawar", {
    name: "University of Engineering & Technology, Peshawar", short: "UET Peshawar", city: "Peshawar", province: "Khyber Pakhtunkhwa", sector: "Public", founded: "1952 as a college, 1980 as a university", hec: true,
    website: "https://www.uetpeshawar.edu.pk", admissionUrl: PDF, phone: "(+92-91) 9216796-8", address: "Peshawar",
    about: "Main public engineering university of Khyber Pakhtunkhwa, with campuses in Peshawar, Nowshera, Abbottabad and Bannu.", coverage: "Full",
    gaps: ["Fees by programme", "Dates for the 2027 intake", "Graduate employment rate"],
  }, [home("9216796"), pros("University in 1980")]);
  [["Peshawar campus", "Peshawar"], ["Nowshera campus", "Nowshera"], ["Abbottabad campus", "Abbottabad"], ["Bannu campus", "Bannu"]].forEach(([name, city]) => uetp.add("campus", name, { name, city, province: "Khyber Pakhtunkhwa" }, pros(city + " Campus")));
  uetp.programmes(`
BSc Civil Engineering | Peshawar; Nowshera; Bannu
BSc Agricultural Engineering | Peshawar
BSc Mining Engineering | Peshawar
BSc Electrical Engineering | Peshawar; Nowshera; Bannu
BSc Electronics Engineering | Abbottabad
BSc Computer Systems Engineering | Peshawar
BSc Software Engineering | Peshawar; Abbottabad
BS Computer Science | Peshawar; Nowshera; Abbottabad; Bannu
BSc Mechanical Engineering | Peshawar; Nowshera
BSc Mechatronics Engineering | Peshawar
BSc Chemical Engineering | Peshawar
BSc Industrial Engineering | Peshawar; Nowshera
BSc Energy Engineering | Peshawar
Bachelor of Architecture | Peshawar; Abbottabad
Bachelor of Interior Design
BS Mathematics (specialisation in AI) | Peshawar | | | BS Mathematics (with specialization in AI)`, pros);
  uetp.add("admission", "Engineering programmes", { scope: "Engineering programmes", cycle: "2026-27", minInter: "60% unadjusted marks", subjects: "Mathematics, Physics and Chemistry. Computer Science and Pre-Medical students may enter some programmes under extra conditions.", tests: ["ETEA"], formula: w(["ETEA test", 50], ["Intermediate Part I (adjusted)", 40], ["SSC", 10]) }, pros("60% unadjusted marks", "10% weightage to SSC Marks", "40% weightage to marks in Part-I", "50% weightage to Entrance Test Marks"));
  uetp.add("admission", "Computer Science and Mathematics", { scope: "BS Computer Science and BS Mathematics", cycle: "2026-27", formula: w(["Intermediate Part I", 60], ["SSC", 40]), method: "No entry test in this formula." }, pros("40% weightage to SSC Marks", "60% weightage to Intermediate Part-I"));
  uetp.add("admission", "Architecture", { scope: "Bachelor of Architecture", cycle: "2026-27", tests: ["ETEA"], formula: w(["Intermediate Part I (adjusted)", 40], ["Entrance test", 35], ["Interview", 15], ["SSC", 10]), interview: "Yes, 15% of the merit" }, pros("35% weightage to Entrance Test Marks", "15% weightage to Interview Marks"));
  uetp.add("admission", "Interior Design", { scope: "Bachelor of Interior Design", cycle: "2026-27", formula: w(["HSSC", 40], ["Drawing test", 30], ["SSC", 10], ["Creative writing and general knowledge", 10], ["Interview", 10]), interview: "Yes, 10% of the merit" }, pros("30% weightage to Drawing test Marks", "40% weightage to HSSC Marks"));
  uetp.add("test", "ETEA", { name: "ETEA", usedFor: "Engineering at UET Peshawar and other KP universities", format: "Multiple-choice test run by the Educational Testing and Evaluation Agency for the KP government. Numbers below are questions out of 100, no negative marking.", sections: sec(["Engineering", "Physics 40, Mathematics 35, English 15, Chemistry or Computer Science 10"]), pastPapers: "We found no official past papers." }, pros("ETEA"));
  uetp.add("scholarship", "UET Peshawar free ship", { name: "Free ship and fee concession", provider: "UET Peshawar", kind: "Tuition waiver", eligibility: "Deserving students who do not already receive aid from another source.", coverage: "Tuition fee", covers: "Tuition", procedure: "Recommended by the Scholarship Award Committee.", status: "Available through university admission", url: "https://www.uetpeshawar.edu.pk/scholarships-awards/" }, pros("Freeship in tuition fee", "Scholarship Award Committee"));
}

// ── KMU ──
const kmu = uni("kmu");
{
  const O = "Khyber Medical University";
  const home = src(O, "https://www.kmu.edu.pk/", "KMU website");
  const list = src(O, "https://kmu.edu.pk/programs?level=undergraduate", "Undergraduate Programs");
  kmu.add("university", "KMU", {
    name: "Khyber Medical University", short: "KMU", city: "Peshawar", province: "Khyber Pakhtunkhwa", sector: "Public", hec: true, website: "https://www.kmu.edu.pk", admissionUrl: "https://www.kmu.edu.pk/", phone: "+92 91 9217703", address: "Peshawar",
    about: "Public health sciences university. It also publishes the MBBS and BDS merit lists for Khyber Pakhtunkhwa.", coverage: "Partial",
    gaps: ["Criteria and merit formula (the MBBS page says details will be published soon)", "Fees and scholarships", "Dates", "Graduate employment rate"],
  }, home("9217703", "Merit List MBBS/BDS Admission 2026"));
  kmu.add("campus", "Peshawar campus", { name: "Peshawar campus", city: "Peshawar", province: "Khyber Pakhtunkhwa", detail: "Has institutes and affiliated colleges in other cities of the province." }, home("Peshawar"));
  kmu.programmes(`
MBBS
BDS
BS Anaesthesia
BS Audiology
BS Cardiac Perfusion
BS Cardiology`, list, { field: "health" });
  kmu.programmes(`
Doctor of Physical Therapy | | | | DPT
Doctor of Pharmacy (Pharm-D) | | | | Pharm-D
BS Speech and Language Pathology | | | | BS SLP`, home, { field: "health" });
}

// ── Listing only: sites could not be read ──
const listed = [
  ["uop", "University of Peshawar", "University of Peshawar", "Peshawar", "Khyber Pakhtunkhwa", "https://www.uop.edu.pk", "University of Peshawar"],
  ["buitems", "Balochistan University of Information Technology, Engineering & Management Sciences", "BUITEMS", "Quetta", "Balochistan", "https://www.buitms.edu.pk", "BUITEMS"],
  ["uob", "University of Balochistan", "University of Balochistan", "Quetta", "Balochistan", "https://uob.edu.pk", "University of Balochistan"],
  ["kiu", "Karakoram International University", "KIU", "Gilgit", "Gilgit-Baltistan", "https://www.kiu.edu.pk", "Karakurum International University"],
  ["ajk", "University of Azad Jammu & Kashmir", "UAJK", "Muzaffarabad", "Azad Jammu & Kashmir", "https://www.ajku.edu.pk", "University of Azad Jammu"],
].map(([id, name, short, city, province, website, look]) => {
  const u = uni(id);
  u.add("university", short, { name, short, city, province, sector: "Public", hec: true, website, about: "Listed by HEC. We have not been able to check its own website yet, so details are not shown here.", coverage: "Listing only", gaps: ["Programmes, admission criteria, fees, scholarships and dates"] }, HEC(look));
  return u;
});

export default [uetp, kmu, ...listed].flatMap((u) => u.records);
