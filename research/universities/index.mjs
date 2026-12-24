// Loads every research file in data/.
import { readdirSync } from "node:fs";
import { src } from "./kit.mjs";

// The name each university has on HEC's list of recognised universities. It is
// added as a source to every main record, because that record says "HEC recognised".
const hec = src("Higher Education Commission", "https://www.hec.gov.pk/english/universities/pages/recognised.aspx", "HEC Recognised Universities and DAIs");
export const HEC_NAMES = {
  nust: "National University of Sciences & Technology", fast: "National University of Computer & Emerging Sciences", comsats: "COMSATS University", qau: "Quaid-i-Azam University",
  pieas: "Pakistan Institute of Engineering & Applied Sciences", air: "Air University", bahria: "Bahria University", iiui: "International Islamic University",
  lums: "Lahore University of Management Sciences", giki: "Ghulam Ishaq Khan Institute", "uet-taxila": "University of Engineering & Technology, Taxila",
  "uet-lahore": "University of Engineering & Technology, Lahore", fccu: "Forman Christian College", pu: "University of the Punjab", "gcu-lahore": "Government College University, Lahore",
  bzu: "Bahauddin Zakariya University", lcwu: "Lahore College for Women University", kemu: "King Edward Medical University", ned: "NED University", iba: "Institute of Business Administration",
  habib: "Habib University", aku: "Aga Khan University", ku: "University of Karachi", dow: "Dow University of Health Sciences",
  "uet-peshawar": "University of Engineering & Technology Khyber Pakhtunkhwa", kmu: "Khyber Medical University",
};

export async function loadRecords() {
  const dir = new URL("./data/", import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith(".mjs")).sort();
  const records = (await Promise.all(files.map((f) => import(new URL(f, dir)).then((m) => m.default)))).flat();
  return records.map((r) => (r.type === "university" && HEC_NAMES[r.uniId] ? { ...r, sources: [...r.sources, hec(HEC_NAMES[r.uniId])] } : r));
}
