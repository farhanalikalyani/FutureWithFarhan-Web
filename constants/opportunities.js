// Student opportunities, taken only from the organiser's own page (`source`).
// Before adding or changing one, read that page and update CHECKED. Never guess a
// date: use `when` instead. `node scripts/opportunities-check.mjs` compares the
// facts below with the live pages.
//
// opens / closes: ISO dates for applications. starts: first day of the event.
// when: "rolling"   taken all year
//       "unstated"  open, but the page gives no closing date
//       "recurring" last round is over and the next dates are not announced
export const CHECKED = "2026-12-25";

export const TYPES = ["Competition", "Internship", "Research & projects", "Exchange", "Conference", "Volunteering"];
export const LEVELS = [
  ["school", "School (Matric / O Level)"],
  ["college", "College (FSc / A Level)"],
  ["university", "University student"],
  ["graduate", "Graduate"],
];

export const OPPORTUNITIES = [
  // In Pakistan
  {
    id: "umt-techverse-2027", type: "Competition", title: "UMT TechVerse 2027", org: "University of Management and Technology, Lahore",
    levels: ["university"], place: "Lahore", closes: "2026-12-27", starts: "2027-01-04", dates: "4 to 10 January 2027",
    about: "Student technology festival with coding, web, machine learning, cyber security, robotics and gaming competitions, plus workshops.",
    who: "Students from universities across Pakistan. Some modules are for undergraduates only.",
    cost: "PKR 1,000 to 3,000, depending on the module. Workshops and panel talks are free but need registration.",
    source: "https://www.umttechverse.com/register",
  },
  {
    id: "ucp-taakra-2027", type: "Competition", title: "UCP TAAKRA 2027", org: "University of Central Punjab, Lahore",
    levels: ["school", "college", "university"], place: "Lahore", closes: "2027-01-15", starts: "2027-02-03", dates: "3 to 7 February 2027",
    about: "Five days of competitions in tech, sports, arts, literature, life sciences and business.",
    who: "Anyone enrolled in an educational institution who has a valid CNIC.",
    cost: "PKR 2,500 per person per competition until 5 January 2027, then PKR 3,500 until 15 January.",
    source: "https://www.ucptaakra.com/", more: "https://www.ucptaakra.com/faqs",
  },
  {
    id: "lumun-2027", type: "Conference", title: "LUMUN 23 (Model United Nations)", org: "Lahore University of Management Sciences (LUMS)",
    levels: ["school", "college", "university"], place: "Lahore", when: "unstated", starts: "2027-01-04", dates: "4 to 7 January 2027",
    about: "Model UN conference with committee debate and negotiation. Committees are now given out as paid registrations arrive.",
    who: "O Level, Matric, A Level, FSc and university students, alone or in delegations of 2 to 10.",
    cost: "Private delegate PKR 9,500. Delegation PKR 9,000 plus PKR 8,000 per delegate. Accommodation and socials are extra.",
    source: "https://lumun.lums.edu.pk/register",
  },
  {
    id: "opf-civil-2026", type: "Internship", title: "OPF Internship for Civil Engineers", org: "Overseas Pakistanis Foundation",
    levels: ["graduate"], place: "Islamabad", closes: "2026-12-29",
    about: "Internship at the OPF Head Office with a monthly stipend and a completion certificate.",
    who: "Fresh BSc or BE Civil Engineering graduates. Only residents of Islamabad and Rawalpindi are called for interview.",
    cost: "Paid. The notice does not state the stipend amount.",
    source: "https://opf.org.pk/jobs/internship-opportunity-for-fresh-graduates-civil-engineers-overseas-pakistanis-foundation/",
  },
  {
    id: "opf-csr-2026", type: "Internship", title: "OPF Internship for Children of Overseas Pakistanis", org: "Overseas Pakistanis Foundation",
    levels: ["graduate"], place: "Islamabad and regional offices", closes: "2026-12-31",
    about: "Six-month internship that can be extended up to two years. Fields: management sciences, IT, law, finance, accounting, audit and economics.",
    who: "Children of overseas Pakistanis with 16 or more years of education, CGPA 2.7, and a result announced within the last two years.",
    cost: "Paid: from PKR 35,000 a month.",
    source: "https://opf.org.pk/jobs/internship-program-overseas-pakistanis-foundation-csr/",
  },
  {
    id: "cm-it-internship", type: "Internship", title: "Chief Minister IT Internship Program (pre-registration)", org: "Government of the Punjab with PITB, P@SHA and PSEB",
    levels: ["graduate"], place: "Punjab", when: "unstated",
    about: "Paid placements for IT graduates in IT companies. The site is taking pre-registrations.",
    who: "Punjab domicile and CNIC address, 16 years of education in an IT-related field, graduated in the last four years, unemployed.",
    cost: "Paid: PKR 50,000 a month.",
    source: "https://cmitinterns.punjab.gov.pk/",
  },
  {
    id: "tcf-office", type: "Internship", title: "TCF Office Internships", org: "The Citizens Foundation (TCF)",
    levels: ["university"], place: "Karachi, Lahore, Islamabad", when: "rolling",
    about: "Work on projects of the education non-profit in one of its offices.",
    who: "University students from any discipline.",
    cost: "The page does not mention a fee or a stipend. Ask before you apply.",
    source: "https://www.tcf.org.pk/volunteer/",
  },
  {
    id: "tcf-summer-camp", type: "Volunteering", title: "TCF Summer Camp", org: "The Citizens Foundation (TCF)",
    levels: ["school", "college", "university"], place: "TCF schools across Pakistan", when: "recurring", last: "The 2026 camp ran 4 to 17 June. Applications closed on 17 April 2026.",
    about: "Two weeks of games, crafts and drama with primary school students.",
    who: "Volunteers aged 15 to 23.",
    source: "https://www.tcf.org.pk/volunteer/",
  },
  {
    id: "icpc-topi", type: "Competition", title: "ICPC Asia Topi Regional", org: "GIK Institute with ICPC",
    levels: ["university"], place: "Online round, then on site", when: "recurring", last: "Registration for the 2026 online round was 23 August to 30 September 2026. The round was on 24 and 25 October.",
    about: "Pakistan's route into the International Collegiate Programming Contest, a team programming competition.",
    who: "University teams.",
    source: "https://giki.edu.pk/icpc/",
  },
  {
    id: "global-ugrad", type: "Exchange", title: "Global UGRAD-Pakistan", org: "United States Educational Foundation in Pakistan (USEFP)",
    levels: ["university"], place: "United States", when: "recurring", last: "The programme page shows applications as closed.",
    about: "Exchange programme in the United States for Pakistani undergraduates.",
    who: "Pakistani citizens aged 18 to 24, enrolled in a bachelor's degree in Pakistan, in their 3rd or 4th semester. All subjects.",
    source: "https://www.usefp.org/scholarships/global-ugrad.cfm",
  },
  // International, open to students in Pakistan
  {
    id: "cern-summer-2027", type: "Research & projects", title: "CERN Summer Student Programme 2027", org: "CERN",
    levels: ["university"], place: "Geneva, Switzerland", closes: "2027-01-21", starts: "2027-06-14", dates: "Two months from 14 June 2027",
    about: "Work on a scientific or technical project and attend lectures by CERN scientists. The call covers member and non-member states.",
    who: "Bachelor's or master's students in physics, engineering, computing or a related field, with at least three years of university completed by summer.",
    cost: "Funded: 94 CHF a day, health insurance, and travel support depending on your circumstances.",
    source: "https://careers.cern/jobs/cern-summer-student-programme-2026-member-and-non-member-state/",
  },
  {
    id: "cern-openlab-2027", type: "Research & projects", title: "CERN openlab Summer Student Programme 2027", org: "CERN openlab",
    levels: ["university"], place: "Geneva, Switzerland", closes: "2027-01-21", starts: "2027-06-21", dates: "Two months from 21 June 2027",
    about: "The computing version of the CERN summer programme: an IT project with a CERN team, plus lectures.",
    who: "Bachelor's or master's students in IT, computer science or a related field, with at least three years of university completed by summer.",
    cost: "Funded: 94 CHF a day, health insurance, and travel support depending on your circumstances.",
    source: "https://careers.cern/jobs/cern-openlab-summer-student-programme-2027/",
  },
  {
    id: "gsoc-2027", type: "Research & projects", title: "Google Summer of Code 2027", org: "Google",
    levels: ["university", "graduate"], place: "Online", opens: "2027-03-15", closes: "2027-03-30", starts: "2027-05-24", dates: "Coding starts 24 May 2027",
    about: "Write code for an open source organisation with a mentor. The list of organisations comes out on 18 February 2027.",
    who: "Aged 18 or over, and a student or new to open source.",
    cost: "Pays a stipend when you pass the evaluations.",
    source: "https://developers.google.com/open-source/gsoc/timeline", more: "https://developers.google.com/open-source/gsoc/faq",
  },
  {
    id: "kaust-vsrp", type: "Research & projects", title: "KAUST Visiting Student Research Program", org: "King Abdullah University of Science and Technology",
    levels: ["university"], place: "Saudi Arabia", when: "rolling", dates: "2 to 6 months, on dates you choose",
    about: "Research internship on a project led by KAUST faculty in science, technology, engineering or mathematics.",
    who: "Third-year or later undergraduates and master's students with a GPA of 3.5 out of 4, plus IELTS 6.5 or an equivalent.",
    cost: "Funded: tuition, housing, return flights and USD 1,000 a month. No application fee.",
    source: "https://vsrp.kaust.edu.sa/",
  },
  {
    id: "imagine-cup-2027", type: "Competition", title: "Microsoft Imagine Cup 2027", org: "Microsoft for Startups",
    levels: ["university", "graduate"], place: "Online application", closes: "2027-02-28",
    about: "Startup competition for software products, with a separate Student Startup category.",
    who: "Founders aged 18 or over with a registered company founded on or after 2 November 2024. An idea alone is not enough.",
    cost: "Your product must already run on at least 10 Azure services, with at least USD 1 of use on each, by 28 February.",
    source: "https://imaginecup.microsoft.com/support/faq",
  },
  {
    id: "hult-prize-2027", type: "Competition", title: "EF Hult Prize", org: "Hult Prize Foundation",
    levels: ["university"], place: "Online registration", when: "unstated",
    about: "Startup competition for student teams. Confirm your campus round before you register, because the page gives no closing date.",
    who: "Teams of 2 to 4. Every member must be 18 by 28 February 2027.",
    source: "https://www.hultprize.org/register",
  },
  {
    id: "zoryan-essay-2027", type: "Competition", title: "Zoryan Institute Student Essay Contest 2027", org: "Zoryan Institute, Canada",
    levels: ["school", "college"], place: "Online", closes: "2027-04-12",
    about: "Essay of 750 to 1,000 words in English on a topic of your choice about genocide or human rights. The winner receives CAD 1,000.",
    who: "Students in Grades 9 to 12. The page names no country limit, so confirm with the organiser.",
    source: "https://zoryaninstitute.org/?p=8609",
  },
  {
    id: "purple-comet-2027", type: "Competition", title: "Purple Comet! Math Meet 2027", org: "Purple Comet",
    levels: ["school", "college"], place: "Online", opens: "2027-02-01", closes: "2027-04-15", starts: "2027-04-06", dates: "6 to 15 April 2027",
    about: "Team mathematics competition with middle school and high school levels.",
    who: "Teams of 1 to 6 school students from any country, under 20, with an adult supervisor who registers the team.",
    cost: "Free.",
    source: "https://purplecomet.org/", more: "https://purplecomet.org/rules",
  },
  {
    id: "breakthrough-junior", type: "Competition", title: "Breakthrough Junior Challenge", org: "Breakthrough Prize Foundation",
    levels: ["school", "college"], place: "Online", when: "recurring", last: "The 2026 round ran from 11 May to 15 September 2026.",
    about: "Explain a science idea in a video of two minutes or less, in English. The top prize is a USD 250,000 scholarship.",
    who: "Aged 13 to 18. Individual entries only.",
    source: "https://breakthroughjuniorchallenge.org/", more: "https://breakthroughjuniorchallenge.org/rules",
  },
  {
    id: "john-locke-essay", type: "Competition", title: "John Locke Institute Global Essay Prize", org: "John Locke Institute",
    levels: ["school", "college"], place: "Online", when: "recurring", last: "Registration for the 2026 prize is closed.",
    about: "Essay prize with ten subjects, including economics, history, law, philosophy, politics, and science and technology.",
    who: "Students from any country.",
    cost: "Free to enter.",
    source: "https://www.johnlockeinstitute.com/essay-competition",
  },
  {
    id: "commonwealth-writing", type: "Competition", title: "The Queen's Commonwealth Writing Competition", org: "Royal Commonwealth Society",
    levels: ["school", "college"], place: "Online", when: "recurring", last: "The 2026 competition is closed.",
    about: "International writing competition for schools, run since 1883. It was called the Essay Competition before 2026.",
    who: "Young people across the Commonwealth. Check the age groups when the next round opens.",
    source: "https://www.royalcwsociety.org/essay-competition",
  },
  {
    id: "oist-internship", type: "Research & projects", title: "OIST Research Internship", org: "Okinawa Institute of Science and Technology",
    levels: ["university"], place: "Okinawa, Japan", when: "recurring", last: "The last deadline was 15 October 2026.",
    about: "Research placement of 4 to 6 months.",
    who: "Undergraduate and master's students interested in a PhD.",
    source: "https://www.oist.jp/admissions",
  },
  {
    id: "outreachy", type: "Internship", title: "Outreachy Internships", org: "Software Freedom Conservancy",
    levels: ["university", "graduate"], place: "Online", when: "recurring", last: "The current round runs from December 2026 to March 2027. Dates for the May 2027 round are not posted.",
    about: "Three-month remote internship in open source: programming, research, design, documentation and more.",
    who: "People who face under-representation or bias in the technology industry of their country.",
    cost: "Paid: USD 7,000 in total.",
    source: "https://www.outreachy.org/",
  },
];

// Works out the state on a given day (YYYY-MM-DD), so a passed date is never shown as open.
export function statusOf(o, today) {
  if (o.closes && o.closes < today) return "closed";
  if (o.when === "recurring") return "recurring";
  if (!o.closes && o.starts && o.starts <= today) return "closed";
  if (o.opens && o.opens > today) return "upcoming";
  return "open";
}

export const daysLeft = (iso, today) => Math.round((Date.parse(iso) - Date.parse(today)) / 86400000);

const RANK = { open: 0, upcoming: 1, recurring: 2, closed: 3 };
export function sortOpportunities(list, today) {
  const date = (o) => (statusOf(o, today) === "upcoming" ? o.opens : o.closes) || (o.when === "unstated" && o.starts) || "9999";
  return [...list].sort((a, b) => RANK[statusOf(a, today)] - RANK[statusOf(b, today)] || date(a).localeCompare(date(b)) || a.title.localeCompare(b.title));
}
