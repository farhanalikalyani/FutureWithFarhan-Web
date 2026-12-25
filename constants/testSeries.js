// Full-length tests that are the same for every student: Test 1, Test 2, ...
//
// The list lives in the app, so opening the Past Papers page costs no database
// reads for it. Each test is one document in "pastPapers" (id from seriesId)
// holding question ids only. Add tests with Admin > Past Papers > Import first,
// then raise "count" here.
// The papers are written by FWF in the official pattern. They are not official
// past papers, and the pages must keep saying so.
const S = (key, exam, name, profileId, variantId, count) => ({ key, exam, name, profileId, variantId, count });

export const TEST_SERIES = [
  S("net-eng", "NET", "NUST NET: Engineering and Computing", "nust-net", "engineering", 20),
  S("net-bio", "NET", "NUST NET: Applied Sciences (Biology)", "nust-net", "applied-sciences", 20),
  S("net-bus", "NET", "NUST NET: Business and Social Sciences", "nust-net", "business", 10),
  S("net-sci", "NET", "NUST NET: Natural Sciences", "nust-net", "natural-sciences", 10),
  S("ecat-mpc", "ECAT", "UET ECAT: Pre-Engineering", "uet-ecat", "mpc", 20),
  S("ecat-cs", "ECAT", "UET ECAT: Computer Science", "uet-ecat", "mpcs", 20),
  S("ecat-bio", "ECAT", "UET ECAT: Biology, Physics, Chemistry", "uet-ecat", "bpc", 10),
  S("mdcat", "MDCAT", "MDCAT", "pmdc-mdcat", "2025", 20),
  S("fast-cs", "FAST", "FAST: Computing and Engineering", "fast-nu", "cs-engg", 20),
  S("fast-bus", "FAST", "FAST: Business", "fast-nu", "business", 10),
  S("nat-ie", "NTS", "NTS NAT-IE: Pre-Engineering", "nts-nat", "ie", 20),
  S("nat-im", "NTS", "NTS NAT-IM: Pre-Medical", "nts-nat", "im", 20),
  S("nat-ics", "NTS", "NTS NAT-ICS: Computer Science", "nts-nat", "ics", 20),
  S("nat-icom", "NTS", "NTS NAT-ICOM: Commerce", "nts-nat", "icom", 10),
  S("comsats-ie", "COMSATS", "COMSATS: Pre-Engineering", "comsats-nat", "ie", 20),
  S("comsats-im", "COMSATS", "COMSATS: Pre-Medical", "comsats-nat", "im", 20),
  S("comsats-ics", "COMSATS", "COMSATS: Computer Science", "comsats-nat", "ics", 20),
  S("pieas-eng", "PIEAS", "PIEAS: Pre-Engineering", "pieas-test", "pre-eng", 20),
  S("pieas-med", "PIEAS", "PIEAS: Pre-Medical", "pieas-test", "pre-med", 10),
  S("pieas-ics", "PIEAS", "PIEAS: Computer Science", "pieas-test", "ics", 10),
  S("air-eng", "Air", "Air University: Pre-Engineering", "air-cbt", "pre-eng", 20),
  S("air-ics", "Air", "Air University: Computer Science", "air-cbt", "ics", 10),
  S("air-med", "Air", "Air University: Pre-Medical", "air-cbt", "pre-med", 10),
  S("bahria-cs", "Bahria", "Bahria: Computer Science and Engineering", "bahria-buet", "cs-eng", 20),
  S("bahria-bus", "Bahria", "Bahria: Business, Media, Social Sciences and Law", "bahria-buet", "business", 20),
  S("bahria-med", "Bahria", "Bahria: Medical and Allied", "bahria-buet", "medical", 10),
  S("etea-eng", "ETEA", "ETEA: Engineering", "etea-eng", "chem", 20),
];

export const seriesId = (key, n) => `fwf-${key}-${String(n).padStart(2, "0")}`;
export const isSeriesId = (id) => /^fwf-[a-z-]+-\d\d$/.test(String(id || ""));

// The entry test each university uses, for links from its profile page.
export const UNI_TESTS = {
  nust: "NET", fast: "FAST", comsats: "COMSATS", pieas: "PIEAS", air: "Air", bahria: "Bahria",
  "uet-lahore": "ECAT", "uet-taxila": "ECAT", "uet-peshawar": "ETEA", kemu: "MDCAT", dow: "MDCAT", kmu: "MDCAT",
};
