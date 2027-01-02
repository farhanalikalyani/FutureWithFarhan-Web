// The menus. `path` is set when a page is not simply /name.
// On a computer, `main` pages always show, the pages of an area open under it
// while the student is there, and the rest sit under "More tools".
// On a phone the five tabs show, and each area lists its own pages.
export const NAV_GROUPS = [
  {
    id: "overview", title: "Overview", color: "#173746",
    items: [
      { name: "index", label: "Home", icon: "home", desc: "Your dashboard", main: true },
      { name: "progress", label: "My Progress", icon: "trending-up", desc: "Overall and subject progress, weak topics and weekly report" },
      { name: "notifications", label: "Announcements", icon: "notifications", desc: "News and updates from the FWF team" },
    ],
  },
  {
    id: "learn", title: "Study Material", color: "#20A779", hub: "learn", icon: "book", desc: "Notes, past papers, videos and exam guides",
    items: [
      { name: "notes", label: "Notes", icon: "document-text", desc: "Study notes by exam and subject" },
      { name: "papers", label: "Past Papers", icon: "archive", desc: "Full-length tests and practice papers" },
      { name: "videos", label: "Videos", icon: "play-circle", desc: "Video lectures" },
      { name: "exams", label: "Exam Guides", icon: "information-circle", desc: "Pattern, subjects and tips for each exam" },
    ],
  },
  {
    id: "practice", title: "Practice & Tests", color: "#8B5CF6", hub: "practice", icon: "create", desc: "Questions, timed tests, mistakes and results",
    items: [
      { name: "simulator", label: "Mock Tests", icon: "timer", desc: "Timed tests in the Exam Simulator, by exam" },
      { name: "mcqs", label: "Practice Questions", icon: "help-circle", desc: "MCQs with explanations, one at a time" },
      { name: "mistakes", label: "Mistake Notebook", icon: "journal", desc: "Re-try questions you got wrong" },
      { name: "results", label: "Results", icon: "stats-chart", desc: "Every test you have taken" },
    ],
  },
  {
    id: "explore", title: "Universities", color: "#3B82F6",
    items: [
      { name: "universities", label: "Universities", icon: "business", desc: "Degrees, admissions, fees and scholarships", main: true },
      { name: "compare", path: "/universities/compare", label: "Compare Universities", icon: "git-compare", desc: "Up to four, side by side", main: true },
      { name: "merit", label: "Merit Calculator", icon: "calculator", desc: "Your aggregate by university formula", main: true },
      { name: "scholarships", label: "Scholarships", icon: "ribbon", desc: "Funding opportunities" },
      { name: "opportunities", label: "Opportunities", icon: "star", desc: "Competitions and internships" },
    ],
  },
  {
    id: "growth", title: "Community & Guidance", color: "#F7652A",
    items: [
      { name: "community", label: "Community", icon: "people", desc: "Discussions with other students" },
      { name: "career", label: "Career Guidance", icon: "briefcase", desc: "Roadmaps and interview prep" },
      { name: "motivation", label: "Daily Motivation", icon: "sunny", desc: "A short quote when you need a push" },
      { name: "feedback", label: "Feedback & Contact", icon: "chatbox-ellipses", desc: "Suggest, request, contribute notes or email us" },
    ],
  },
  {
    id: "personal", title: "My Tools", color: "#64748B",
    items: [
      { name: "planner", label: "Planner", icon: "calendar", desc: "Study plan, tasks, timer and exam dates" },
      { name: "bookmarks", label: "Saved Resources", icon: "bookmark", desc: "Items you saved" },
      { name: "locker", label: "Locker", icon: "lock-closed", desc: "Your academic documents" },
      { name: "profile", label: "Profile & Settings", icon: "person", desc: "Your exams, details and settings" },
    ],
  },
];

const ALL = NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, color: g.color, group: g.title })));
const item = (name) => ALL.find((i) => i.name === name);
const area = (id) => {
  const g = NAV_GROUPS.find((x) => x.id === id);
  return { name: g.hub, label: g.title, icon: g.icon, desc: g.desc, children: g.items };
};

export const SIDEBAR_MAIN = [
  item("index"), area("learn"), area("practice"), item("universities"), item("compare"),
  item("merit"), item("progress"), item("notifications"), item("profile"),
];
export const SIDEBAR_MORE = ["planner", "scholarships", "opportunities", "community", "career", "bookmarks", "locker", "feedback"].map(item);

export const MOBILE_TABS = [
  { name: "index", label: "Home", icon: "home" },
  { name: "learn", label: "Study", icon: "book" },
  { name: "practice", label: "Practice", icon: "create" },
  { name: "universities", label: "Universities", icon: "business" },
  { name: "profile", label: "Profile", icon: "person" },
];

// Screens that count as "learning" for Continue Learning
export const LEARNING_ROUTES = [
  "notes", "papers", "videos", "exams", "simulator", "mcqs", "mocktests", "mistakes",
  "universities", "merit", "scholarships", "career",
];

const GROUP_TO_TAB = { overview: "index", learn: "learn", practice: "practice", explore: "universities", growth: "index", personal: "profile" };
// /mocktests shows the simulator. Old links and saved visits still use it.
const ALIAS = { mocktests: "simulator" };

export function resolveMobileTab(routeName) {
  const name = ALIAS[routeName] || routeName;
  if (MOBILE_TABS.some((t) => t.name === name)) return name;
  const group = NAV_GROUPS.find((g) => g.items.some((i) => i.name === name));
  return group ? GROUP_TO_TAB[group.id] : null;
}

// The menu item for a screen. The comparison is a page inside Universities.
export function menuName(routeName, pathname) {
  if (routeName === "universities" && /\/compare\/?$/.test(pathname || "")) return "compare";
  return ALIAS[routeName] || routeName;
}

export function findItem(name) {
  return item(ALIAS[name] || name) || null;
}

export function routeFor(name) {
  if (name === "index") return "/(tabs)";
  return findItem(name)?.path || "/" + name;
}
