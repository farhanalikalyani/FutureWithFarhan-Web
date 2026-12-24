// Weights are percentages and add up to 100.
// "checked" formulas were read on the university's own page on the date below;
// University Explorer keeps the source links. Others say what is not confirmed.
export const CHECKED_ON = "December 2026";

export const FORMULAS = [
  {
    id: "nust", name: "NUST", full: "NUST Entry Test (NET)", color: "#173746", icon: "construct-outline",
    site: "https://ugadmissions.nust.edu.pk", status: "checked", statusText: "Read on the university's official page",
    note: "NUST counts NET 75%, HSSC 15% and SSC 10%. If you apply before your final result, enter your Part I marks. NET is a 200-question test, so the total is 200. Change it if your paper differs.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 10, total: 1100 },
      { key: "fsc", label: "FSc (HSSC)", weight: 15, total: 550 },
      { key: "test", label: "NET score", weight: 75, total: 200 },
    ],
  },
  {
    id: "fast", name: "FAST computing", full: "FAST computing and business programmes", color: "#8B5CF6", icon: "code-slash-outline",
    site: "https://www.nu.edu.pk/Admissions/EligibilityCriteria", status: "checked", statusText: "Read on the university's official page",
    note: "Enter the total of the test you took: FAST test 100, NTS NAT 100 or SAT 1600.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 10, total: 1100 },
      { key: "fsc", label: "FSc", weight: 40, total: 1100 },
      { key: "test", label: "Entry test", weight: 50, total: 100 },
    ],
  },
  {
    id: "fast-eng", name: "FAST engineering", full: "FAST engineering programmes", color: "#7C3AED", icon: "hardware-chip-outline",
    site: "https://www.nu.edu.pk/Admissions/EligibilityCriteria", status: "checked", statusText: "Read on the university's official page",
    note: "FAST uses different weights for engineering: marks in FSc count more than the test.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 17, total: 1100 },
      { key: "fsc", label: "FSc", weight: 50, total: 1100 },
      { key: "test", label: "Entry test", weight: 33, total: 100 },
    ],
  },
  {
    id: "giki", name: "GIKI", full: "GIKI admission test", color: "#14B8A6", icon: "flash-outline",
    site: "https://giki.edu.pk/admissions/admissions-undergraduates/eligibility-criteria/", status: "checked", statusText: "Read on the university's official page",
    note: "GIKI counts the admission test 85% and SSC or O Level 15%. FSc marks must meet the minimum but are not part of the aggregate. Enter the total printed on your test result.",
    parts: [
      { key: "test", label: "Admission test score", weight: 85, total: null },
      { key: "ssc", label: "Matric (SSC)", weight: 15, total: 1100 },
    ],
  },
  {
    id: "pieas", name: "PIEAS", full: "All BS programmes (2026 leaflet)", color: "#0E7490", icon: "magnet-outline",
    site: "https://admissions.pieas.edu.pk", status: "checked", statusText: "Read on the university's official page",
    note: "PIEAS uses your percentile in its written test, not your raw marks. Enter the percentile out of 100.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 15, total: 1100 },
      { key: "fsc", label: "FSc Part I", weight: 25, total: 550 },
      { key: "test", label: "Test percentile", weight: 60, total: 100 },
    ],
  },
  {
    id: "qau", name: "QAU", full: "BS programmes, except Pharm-D and LLB", color: "#7F1D1D", icon: "library-outline",
    site: "https://qau.edu.pk/merit-calculator-undergraduate/", status: "checked", statusText: "Read on the university's official page",
    note: "QAU uses marks only, with no entry test, for these programmes.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 30, total: 1100 },
      { key: "fsc", label: "FSc", weight: 70, total: 1100 },
    ],
  },
  {
    id: "air-eng", name: "Air Uni engineering", full: "Air University engineering programmes", color: "#1F6FB2", icon: "airplane-outline",
    site: "https://webdata.au.edu.pk/Pages/Admission/eligibility_criteria.aspx", status: "checked", statusText: "Read on the university's official page",
    note: "For PEC-accredited engineering programmes. Enter the total printed on your test result.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 10, total: 1100 },
      { key: "fsc", label: "FSc", weight: 50, total: 1100 },
      { key: "test", label: "Entry test", weight: 40, total: null },
    ],
  },
  {
    id: "air", name: "Air Uni other", full: "Air University computing, business and other programmes", color: "#3B82F6", icon: "airplane-outline",
    site: "https://webdata.au.edu.pk/Pages/Admission/eligibility_criteria.aspx", status: "checked", statusText: "Read on the university's official page",
    note: "For programmes outside engineering. Enter the total printed on your test result.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 15, total: 1100 },
      { key: "fsc", label: "FSc", weight: 35, total: 1100 },
      { key: "test", label: "Entry test", weight: 50, total: null },
    ],
  },
  {
    id: "uet-taxila", name: "UET Taxila", full: "Engineering programmes", color: "#B45309", icon: "build-outline",
    site: "https://admissions.uettaxila.edu.pk/Admission_Eligibility.php", status: "checked", statusText: "Read on the university's official page",
    note: "UET Taxila accepts its own TCAT or the ECAT. ECAT is out of 400. For TCAT, enter the total printed on your result.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 17, total: 1100 },
      { key: "fsc", label: "FSc Part I", weight: 50, total: 550 },
      { key: "test", label: "TCAT or ECAT score", weight: 33, total: 400 },
    ],
  },
  {
    id: "uet-peshawar", name: "UET Peshawar", full: "Engineering programmes (2026-27)", color: "#15803D", icon: "construct-outline",
    site: "https://www.uetpeshawar.edu.pk", status: "checked", statusText: "Read on the university's official page",
    note: "Uses adjusted Part I marks and the ETEA test. Computer Science and Architecture have their own formulas. Enter the total printed on your ETEA result.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 10, total: 1100 },
      { key: "fsc", label: "FSc Part I", weight: 40, total: 550 },
      { key: "test", label: "ETEA test score", weight: 50, total: null },
    ],
  },
  {
    id: "gcu", name: "GCU Lahore", full: "BS programmes (general)", color: "#4F46E5", icon: "school-outline",
    site: "https://gcu.edu.pk/admissions.php?pg=bs-program", status: "checked", statusText: "Read on the university's official page",
    note: "Some departments also hold a test or interview, and Electrical Engineering has a separate formula.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 20, total: 1100 },
      { key: "fsc", label: "FSc Part I", weight: 80, total: 550 },
    ],
  },
  {
    id: "uet", name: "UET Lahore", full: "ECAT, UET Lahore", color: "#10B981", icon: "settings-outline",
    site: "https://uet.edu.pk", status: "single", statusText: "Not confirmed on the official site. Taken from published guides",
    note: "These weights come from published guides. We could not confirm them on a UET Lahore page, so check the current prospectus.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 17, total: 1100 },
      { key: "fsc", label: "FSc", weight: 50, total: 1100 },
      { key: "test", label: "ECAT score", weight: 33, total: 400 },
    ],
  },
  {
    id: "ned", name: "NED", full: "NED pre-admission test", color: "#3B82F6", icon: "school-outline",
    site: "https://www.neduet.edu.pk", status: "single", statusText: "Not confirmed on the official site. Taken from one source",
    note: "Reported formula: FSc 40%, entry test 60%. We could not confirm it on an NED page, so check the current prospectus.",
    parts: [
      { key: "fsc", label: "FSc", weight: 40, total: 1100 },
      { key: "test", label: "Entry test", weight: 60, total: 100 },
    ],
  },
  {
    id: "mdcat", name: "MDCAT", full: "MBBS and BDS (PMDC)", color: "#EF4444", icon: "medical-outline",
    site: "https://pmdc.pk", status: "single", statusText: "Not confirmed in this year's PMDC notice",
    note: "MDCAT is out of 180. The 10/40/50 weights are the ones commonly published. Each province applies its own admission notice, so check it before relying on this.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 10, total: 1100 },
      { key: "fsc", label: "FSc", weight: 40, total: 1100 },
      { key: "test", label: "MDCAT score", weight: 50, total: 180 },
    ],
  },
  {
    id: "iba", name: "IBA Karachi", full: "IBA aptitude test or SAT", color: "#6366F1", icon: "briefcase-outline",
    site: "https://admissions.iba.edu.pk", status: "none", statusText: "No confirmed formula", parts: null,
    info: "We could not confirm a published weightage formula for IBA. Some guides quote 40% academics and 60% test, others differ, so we have not built a calculator that might mislead you. Check IBA's own admission pages.",
  },
  {
    id: "lums", name: "LUMS", full: "LUMS admissions", color: "#F59E0B", icon: "business-outline",
    site: "https://lums.edu.pk", status: "none", statusText: "No simple formula found", parts: null,
    info: "We did not find a simple published aggregate formula for LUMS, so there is nothing reliable to calculate. Check the LUMS admissions page for the current process.",
  },
  {
    id: "aku", name: "Aga Khan University", full: "AKU admissions", color: "#EC4899", icon: "heart-outline",
    site: "https://www.aku.edu", status: "none", statusText: "No confirmed formula", parts: null,
    info: "We could not confirm a published formula for AKU, which runs its own admission process. Check the AKU admissions page.",
  },
];