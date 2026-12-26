export const NAV_GROUPS = [
  {
    id: "overview", title: "Overview", color: "#173746",
    items: [
      { name: "index", label: "Home", icon: "home", desc: "Your dashboard" },
      { name: "notifications", label: "Alerts", icon: "notifications", desc: "Announcements and updates" },
    ],
  },
  {
    id: "learn", title: "Learn", color: "#20A779",
    items: [
      { name: "notes", label: "Notes", icon: "document-text", desc: "Study notes by exam and subject" },
      { name: "papers", label: "Past Papers", icon: "archive", desc: "Previous exam papers by year" },
      { name: "videos", label: "Videos", icon: "play-circle", desc: "Video lectures" },
      { name: "exams", label: "Exams", icon: "book", desc: "Exam categories and guides" },
    ],
  },
  {
    id: "practice", title: "Practice", color: "#8B5CF6",
    items: [
      { name: "simulator", label: "Exam Simulator", icon: "timer", desc: "Exam-style NET, ECAT, MDCAT, FAST and NTS papers" },
      { name: "mcqs", label: "MCQs", icon: "help-circle", desc: "Practice questions with explanations" },
      { name: "mocktests", label: "Tests", icon: "clipboard", desc: "Timed mock tests from the question bank" },
      { name: "mistakes", label: "Mistake Notebook", icon: "journal", desc: "Re-try questions you got wrong" },
    ],
  },
  {
    id: "explore", title: "Explore", color: "#3B82F6",
    items: [
      { name: "universities", label: "Universities", icon: "business", desc: "University Explorer: degrees, admissions, fees and scholarships" },
      { name: "merit", label: "Merit Calculator", icon: "calculator", desc: "Aggregate by university formula" },
      { name: "scholarships", label: "Scholarships", icon: "ribbon", desc: "Funding opportunities" },
      { name: "opportunities", label: "Opportunities", icon: "star", desc: "Competitions and internships" },
    ],
  },
  {
    id: "growth", title: "Growth", color: "#F7652A",
    items: [
      { name: "career", label: "Career Guidance", icon: "briefcase", desc: "Roadmaps and interview prep" },
      { name: "community", label: "Community", icon: "people", desc: "Discussions with other students" },
      { name: "feedback", label: "Feedback & Contact", icon: "chatbox-ellipses", desc: "Suggest, request, contribute notes or email us" },
    ],
  },
  {
    id: "personal", title: "Personal", color: "#64748B",
    items: [
      { name: "progress", label: "My Progress", icon: "trending-up", desc: "Weekly report, weak topics and next steps" },
      { name: "planner", label: "Planner", icon: "calendar", desc: "Study plan, tasks, timer and exam dates" },
      { name: "results", label: "Results", icon: "stats-chart", desc: "Track your test performance" },
      { name: "bookmarks", label: "Saved Resources", icon: "bookmark", desc: "Items you saved" },
      { name: "locker", label: "Locker", icon: "lock-closed", desc: "Your academic documents" },
      { name: "profile", label: "Profile", icon: "person", desc: "Your details and settings" },
    ],
  },
];

export const MOBILE_TABS = [
  { name: "index", label: "Home", icon: "home" },
  { name: "learn", label: "Learn", icon: "book" },
  { name: "practice", label: "Practice", icon: "create" },
  { name: "universities", label: "Universities", icon: "business" },
  { name: "profile", label: "Profile", icon: "person" },
];

// Screens that count as "learning" for Continue Learning
export const LEARNING_ROUTES = [
  "notes", "papers", "videos", "exams", "simulator", "mcqs", "mocktests", "mistakes",
  "universities", "merit", "scholarships", "career",
];

const GROUP_TO_TAB = {
  overview: "index",
  learn: "learn",
  practice: "practice",
  explore: "universities",
  personal: "profile",
};

export function resolveMobileTab(routeName) {
  if (MOBILE_TABS.some((t) => t.name === routeName)) return routeName;
  const group = NAV_GROUPS.find((g) => g.items.some((i) => i.name === routeName));
  return group ? GROUP_TO_TAB[group.id] || null : null;
}

export function findItem(name) {
  for (const g of NAV_GROUPS) {
    const hit = g.items.find((i) => i.name === name);
    if (hit) return { ...hit, color: g.color, group: g.title };
  }
  return null;
}

export function routeFor(name) {
  return name === "index" ? "/(tabs)" : "/" + name;
}