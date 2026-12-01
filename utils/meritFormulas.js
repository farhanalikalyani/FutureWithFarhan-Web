// Weights are percentages and add up to 100.
// Taken from published guides, not from official notices. Confirm on each site.
export const CHECKED_ON = "November 2026";

export const FORMULAS = [
  {
    id: "nust", name: "NUST", full: "NUST Entry Test (NET)", color: "#173746", icon: "construct-outline",
    site: "https://ugadmissions.nust.edu.pk", status: "checked", statusText: "Matches several current guides",
    note: "NET carries 75%. FSc means Part I marks. NET is a 200-question test, so the total is 200. Change it if your paper differs.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 10, total: 1100 },
      { key: "fsc", label: "FSc Part I", weight: 15, total: 550 },
      { key: "test", label: "NET score", weight: 75, total: 200 },
    ],
  },
  {
    id: "uet", name: "UET Lahore", full: "ECAT, UET Lahore", color: "#10B981", icon: "settings-outline",
    site: "https://uet.edu.pk", status: "checked", statusText: "Matches several current guides",
    note: "This is UET Lahore's formula. Other universities that accept ECAT use different weights.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 17, total: 1100 },
      { key: "fsc", label: "FSc", weight: 50, total: 1100 },
      { key: "test", label: "ECAT score", weight: 33, total: 400 },
    ],
  },
  {
    id: "fast", name: "FAST-NUCES", full: "FAST test, NTS NAT or SAT", color: "#8B5CF6", icon: "code-slash-outline",
    site: "https://www.nu.edu.pk", status: "checked", statusText: "Matches several current guides",
    note: "The test can be the FAST test or NTS NAT (out of 100) or SAT (out of 1600). Change the total for the one you took.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 10, total: 1100 },
      { key: "fsc", label: "FSc", weight: 40, total: 1100 },
      { key: "test", label: "Entry test", weight: 50, total: 100 },
    ],
  },
  {
    id: "giki", name: "GIKI", full: "GIKI admission test", color: "#14B8A6", icon: "flash-outline",
    site: "https://giki.edu.pk", status: "checked", statusText: "Test weight is on GIKI's site; the 10/5 split is from guides",
    note: "The admission test carries 85%. The other 15% is reported as HSSC Part I 10% plus SSC 5%. Enter the total marks printed on your test result.",
    parts: [
      { key: "test", label: "Admission test score", weight: 85, total: null },
      { key: "fsc", label: "HSSC Part I", weight: 10, total: 550 },
      { key: "ssc", label: "Matric (SSC)", weight: 5, total: 1100 },
    ],
  },
  {
    id: "ned", name: "NED", full: "NED pre-admission test", color: "#3B82F6", icon: "school-outline",
    site: "https://www.neduet.edu.pk", status: "single", statusText: "From one source. Confirm before relying on it",
    note: "Reported revised 2025/26 formula: FSc 40%, entry test 60%. Matric is not part of the aggregate.",
    parts: [
      { key: "fsc", label: "FSc", weight: 40, total: 1100 },
      { key: "test", label: "Entry test", weight: 60, total: 100 },
    ],
  },
  {
    id: "mdcat", name: "MDCAT", full: "MBBS and BDS (PMDC)", color: "#EF4444", icon: "medical-outline",
    site: "https://pmdc.pk", status: "checked", statusText: "Matches several current guides",
    note: "MDCAT is out of 180. Some provinces and universities adjust weights in a given year, so check the current admission notice.",
    parts: [
      { key: "ssc", label: "Matric (SSC)", weight: 10, total: 1100 },
      { key: "fsc", label: "FSc", weight: 40, total: 1100 },
      { key: "test", label: "MDCAT score", weight: 50, total: 180 },
    ],
  },
  {
    id: "iba", name: "IBA Karachi", full: "IBA aptitude test or SAT", color: "#6366F1", icon: "briefcase-outline",
    site: "https://admissions.iba.edu.pk", status: "none", statusText: "No confirmed formula", parts: null,
    info: "I could not confirm a published weightage formula for IBA. Some guides quote 40% academics and 60% test, others differ, so I have not built a calculator that might mislead you. Check IBA's own admission pages.",
  },
  {
    id: "lums", name: "LUMS", full: "LUMS admissions", color: "#F59E0B", icon: "business-outline",
    site: "https://lums.edu.pk", status: "none", statusText: "No simple formula found", parts: null,
    info: "I did not find a simple published aggregate formula for LUMS, so there is nothing reliable to calculate. Check the LUMS admissions page for the current process.",
  },
  {
    id: "aku", name: "Aga Khan University", full: "AKU admissions", color: "#EC4899", icon: "heart-outline",
    site: "https://www.aku.edu", status: "none", statusText: "No confirmed formula", parts: null,
    info: "I could not confirm a published formula for AKU, which runs its own admission process. Check the AKU admissions page.",
  },
];