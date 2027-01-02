import { findPrepExam } from "../../constants/prepExams";
import { TEST_SERIES } from "../../constants/testSeries";

// What FWF really has for an exam. Nothing is listed that would open an empty page.
export function examTools(id) {
  const e = findPrepExam(id);
  if (!e) return [];
  const tests = TEST_SERIES.filter((t) => t.exam === id).reduce((n, t) => n + t.count, 0);
  return [
    e.practice && { id: "mcqs", label: "Practice questions", desc: e.shared ? `${e.shared} questions: same subjects` : "With explanations", icon: "help-circle-outline", color: "#8B5CF6", route: "/mcqs" },
    e.profileId && { id: "simulator", label: "Mock test", desc: "Timed, like the real test", icon: "timer-outline", color: "#F7652A", route: "/simulator" },
    { id: "notes", label: "Notes", desc: "Short notes and formulas", icon: "document-text-outline", color: "#20A779", route: "/notes" },
    tests > 0 && { id: "papers", label: "Past papers", desc: `${tests} full-length tests for ${e.name}, written by FWF`, icon: "archive-outline", color: "#B7791F", route: "/papers" },
    { id: "guide", label: "Exam guide", desc: "Pattern, subjects and tips", icon: "information-circle-outline", color: "#3B82F6", route: `/exam-detail?name=${encodeURIComponent(e.guide)}` },
  ].filter(Boolean);
}
