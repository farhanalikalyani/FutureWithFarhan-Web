// Single source of truth for every destination in the app.
// Every route here is a file inside app/(tabs).
export const NAV_GROUPS = [
  {
    id: "overview", title: "Overview", color: "#173B6C",
    items: [
      { name: "index", label: "Home", icon: "home", desc: "Your dashboard" },
      { name: "notifications", label: "Alerts", icon: "notifications", desc: "Announcements and updates" },
    ],
  },
  {
    id: "learn", title: "Learn", color: "#10B981",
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
      { name: "mcqs", label: "MCQs", icon: "help-circle", desc: "Practice questions with explanations" },
      { name: "mocktests", label: "Mock Tests", icon: "clipboard", desc: "Timed tests from the question bank" },
      { name: "results", label: "My Results", icon: "stats-chart", desc: "Track your test performance" },
      { name: "merit", label: "Merit Calculator", icon: "calculator", desc: "Aggregate by university formula" },
    ],
  },
  {
    id: "discover", title: "Discover", color: "#3B82F6",
    items: [
      { name: "universities", label: "Universities", icon: "business", desc: "Explore, compare and plan admissions" },
      { name: "scholarships", label: "Scholarships", icon: "ribbon", desc: "Funding opportunities" },
      { name: "career", label: "Career", icon: "briefcase", desc: "Roadmaps and interview prep" },
      { name: "opportunities", label: "Opportunities", icon: "star", desc: "Competitions and workshops" },
    ],
  },
  {
    id: "tools", title: "Tools", color: "#F97316",
    items: [
      { name: "planner", label: "Planner", icon: "calendar", desc: "Tasks, timer, GPA and timetable" },
      { name: "locker", label: "Locker", icon: "lock-closed", desc: "Your academic documents" },
      { name: "bookmarks", label: "Saved", icon: "bookmark", desc: "Items you saved" },
      { name: "mentor", label: "AI Mentor", icon: "sparkles", desc: "Ask for guidance and study plans" },
      { name: "community", label: "Community", icon: "people", desc: "Discussions with other students" },
    ],
  },
  {
    id: "account", title: "Account", color: "#64748B",
    items: [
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

const GROUP_TO_TAB = {
  overview: "index",
  learn: "learn",
  practice: "practice",
  discover: "universities",
  account: "profile",
};

// Which bottom tab should look active for the current route
export function resolveMobileTab(routeName) {
  if (MOBILE_TABS.some((t) => t.name === routeName)) return routeName;
  const group = NAV_GROUPS.find((g) => g.items.some((i) => i.name === routeName));
  return group ? GROUP_TO_TAB[group.id] || null : null;
}

export function routeFor(name) {
  return name === "index" ? "/(tabs)" : "/" + name;
}