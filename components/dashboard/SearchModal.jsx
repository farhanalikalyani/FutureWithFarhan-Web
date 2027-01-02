import { useEffect, useMemo, useState } from "react";
import { Modal, View, Text, TextInput, Pressable, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress } from "../ui/Cards";
import { NAV_GROUPS, routeFor } from "../nav/navItems";
import { getUniversityIndex } from "../../firebase/universities";
import { getNotesList, getPapersList, getScholarshipNames } from "../../firebase/content";
import { getPracticeQuestions } from "../../firebase/exam";
import { EXAM_GUIDES } from "../../constants/examGuides";
import { PREP_EXAMS } from "../../constants/prepExams";
import { TEST_SERIES } from "../../constants/testSeries";
import { PAGES as UNI_PAGES } from "../uni/ui";
import { useAuth } from "../../context/AuthContext";
import { matchesQuery, programmeDirectory, todayIso } from "../../utils/uniExplorer";

const MAX = 6; // results of one kind
const KINDS = ["University", "Exam guide", "Test", "Scholarship", "Note", "Paper", "Programme"];

// Known without any request: exam guides and the full-length tests.
const FIXED = [
  ...EXAM_GUIDES.map((g) => {
    const exams = PREP_EXAMS.filter((e) => e.guide === g.name);
    return { kind: "Exam guide", key: "g" + g.name, label: g.name + " guide", desc: `Pattern, subjects and tips${exams.length > 1 ? ` for ${exams.map((e) => e.name).join(", ")}` : ""}`, text: [g.name, g.desc, "exam guide syllabus pattern", ...exams.map((e) => e.name)].join(" "), icon: "information-circle", color: "#3B82F6", route: "/exam-detail?name=" + encodeURIComponent(g.name) };
  }),
  ...TEST_SERIES.map((t) => ({ kind: "Test", key: "t" + t.key, label: t.name, desc: `${t.count} full-length tests, written by FWF`, text: [t.name, t.exam, "full length mock test past paper"].join(" "), icon: "timer", color: "#F7652A", route: "/papers?exam=" + encodeURIComponent(t.exam) })),
];
const INNER_DESC = {
  programmes: "Every degree, and where it is offered", admissions: "Minimum marks, entry tests, merit formulas and dates",
  scholarships: "What each university offers", fees: "Tuition fees and help with paying them",
  faculty: "Teachers and research", careers: "Jobs by degree",
};
// Pages inside Universities that have no place of their own in the menu.
const INNER_PAGES = UNI_PAGES.filter((p) => !["index", "compare"].includes(p.id))
  .map((p) => ({ name: "uni-" + p.id, label: p.id === "scholarships" ? "University Scholarships" : p.label, desc: INNER_DESC[p.id] || "", icon: p.icon.replace("-outline", ""), route: p.path, group: "Universities", color: "#3B82F6" }));

// Everything that is loaded. Each list is kept in memory by its loader, so
// opening search again does not read it again.
function contentOf({ unis, notes, papers, scholarships }) {
  return [
    ...FIXED,
    ...scholarships.map((x) => ({ kind: "Scholarship", key: "s" + x.id, label: x.name, desc: ["Scholarship", x.organization, x.deadline && `${x.deadline < todayIso() ? "closed on" : "until"} ${x.deadline}`].filter(Boolean).join(", "), text: [x.name, x.organization, x.type, "scholarship"].join(" "), icon: "ribbon", color: "#B7791F", route: "/scholarships?search=" + encodeURIComponent(x.name) })),
    ...papers.filter((p) => p.online).map((p) => ({ kind: "Paper", key: "e" + p.id, label: p.title, desc: ["Practice paper", p.category, p.year].filter(Boolean).join(", "), text: [p.title, p.category, p.year, "paper"].join(" "), icon: "archive", color: "#B7791F", route: "/exam-start?paper=" + encodeURIComponent(p.id) })),
    ...unis.map((u) => ({ kind: "University", key: "u" + u.uniId, label: u.name, desc: [u.short, u.city].filter(Boolean).join(", "), text: [u.name, u.short, u.city, ...(u.campuses || [])].join(" "), icon: "business", color: "#3B82F6", route: "/universities/profile?id=" + encodeURIComponent(u.uniId) })),
    ...programmeDirectory(unis).map((d) => ({ kind: "Programme", key: "p" + d.key, label: d.name, desc: "Degree programme", text: d.name, icon: "school", color: "#14B8A6", route: "/universities/programmes?key=" + encodeURIComponent(d.key) })),
    ...notes.map((n) => ({ kind: "Note", key: "n" + n.id, label: n.title, desc: ["Note", n.category].filter(Boolean).join(", "), text: [n.title, n.subject, n.category].join(" "), icon: "document-text", color: "#20A779", route: "/note?id=" + encodeURIComponent(n.id) })),
  ];
}

export default function SearchModal({ visible, onClose, onSelect }) {
  const [q, setQ] = useState("");
  const { user } = useAuth();
  const menu = useMemo(
    () => NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, route: routeFor(i.name), group: g.title, color: g.color }))),
    []
  );
  const [content, setContent] = useState({ items: [], loading: false, failed: false });
  useEffect(() => {
    if (!visible) return undefined;
    let on = true;
    setContent((c) => ({ ...c, loading: true }));
    Promise.allSettled([getUniversityIndex(), getNotesList(), getPapersList(), getScholarshipNames()]).then((all) => {
      if (!on) return;
      const [unis, notes, papers, scholarships] = all.map((r) => (r.status === "fulfilled" && r.value) || []);
      setContent({ items: contentOf({ unis, notes, papers, scholarships }), loading: false, failed: all.some((r) => r.status === "rejected") });
    });
    return () => { on = false; };
  }, [visible]);

  // Questions stay on the server, so it does the looking, once the student stops typing.
  const [questions, setQuestions] = useState(null); // { term, total, topics, failed }
  useEffect(() => {
    const term = q.trim();
    if (!visible || !user || term.length < 3) { setQuestions(null); return undefined; }
    let on = true;
    const timer = setTimeout(() => {
      getPracticeQuestions({ search: term })
        .then((r) => on && setQuestions({ term, total: r.total, topics: [...new Set(r.questions.map((x) => x.topic).filter(Boolean))].slice(0, 3) }))
        .catch(() => on && setQuestions({ term, total: 0, topics: [], failed: true }));
    }, 450);
    return () => { on = false; clearTimeout(timer); };
  }, [q, visible, user]);

  const term = q.trim();
  const asking = !!user && term.length >= 3 && questions?.term !== term;
  const { list: results, cut } = useMemo(() => {
    const t = term.toLowerCase();
    if (!t) return { list: menu, cut: false };
    // A page whose name matches comes first, then content, then pages that only mention the words.
    const pages = [...menu, ...INNER_PAGES];
    const named = pages.filter((i) => i.label.toLowerCase().includes(t));
    const mentioned = pages.filter((i) => !named.includes(i) && (i.desc.toLowerCase().includes(t) || i.group.toLowerCase().includes(t)));
    const matches = t.length < 2 ? [] : (content.items.length ? content.items : FIXED).filter((i) => matchesQuery(i.text, t));
    const found = KINDS.flatMap((k) => matches.filter((i) => i.kind === k).slice(0, MAX));
    const mcqs = questions?.term === term && questions.total > 0 ? [{
      key: "q", label: `${questions.total.toLocaleString()} practice ${questions.total === 1 ? "question" : "questions"} about "${term}"`,
      desc: questions.topics.length ? "MCQs in " + questions.topics.join(", ") : "MCQs with explanations",
      icon: "help-circle", color: "#8B5CF6", route: "/mcqs?search=" + encodeURIComponent(term),
    }] : [];
    return { list: [...named, ...mcqs, ...found, ...mentioned], cut: matches.length > found.length };
  }, [term, menu, content, questions]);
  const busy = content.loading || asking;

  const close = () => { setQ(""); onClose(); };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={s.backdrop} onPress={close} accessibilityLabel="Close search">
        <Pressable style={s.sheet} onPress={() => {}}>
          <View style={s.inputRow}>
            <Ionicons name="search-outline" size={18} color={Colors.textSecondary} />
            <TextInput
              autoFocus
              value={q}
              onChangeText={setQ}
              placeholder="Search notes, MCQs, universities..."
              placeholderTextColor={Colors.textMuted}
              style={s.input}
              accessibilityLabel="Search FWF"
            />
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close" style={({ focused }) => [focused && focusRing, webPress]}>
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView style={{ maxHeight: 360 }} keyboardShouldPersistTaps="handled">
            {results.length === 0 && !busy && !content.failed && !questions?.failed && <Text style={s.none}>Nothing matches "{term}". Try one word, such as a subject, university or exam.</Text>}
            {!!term && busy && <Text style={s.none} accessibilityLiveRegion="polite">Searching...</Text>}
            {results.map((i) => (
              <Pressable
                key={i.key || i.name}
                onPress={() => { setQ(""); onSelect(i); }}
                accessibilityRole="button"
                accessibilityLabel={`${i.label}. ${i.desc}`}
                style={({ hovered, focused }) => [s.row, hovered && { backgroundColor: Colors.cream }, focused && focusRing, webPress]}
              >
                <View style={[s.icon, { backgroundColor: i.color + "1A" }]}>
                  <Ionicons name={i.icon + "-outline"} size={18} color={i.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>{i.label}</Text>
                  <Text style={s.desc} numberOfLines={2}>{i.desc}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              </Pressable>
            ))}
            {cut && <Text style={s.none}>Only the first {MAX} of each kind are shown. Type more to narrow it down.</Text>}
            {!!term && !busy && (content.failed || questions?.failed) && <Text style={s.none}>Some results could not load. Check your internet and search again.</Text>}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,38,48,0.45)", alignItems: "center", paddingTop: 80, paddingHorizontal: 16 },
  sheet: { width: "100%", maxWidth: 520, backgroundColor: Colors.white, borderRadius: 20, padding: 12 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: Colors.background, borderRadius: 14, paddingHorizontal: 14, height: 48, marginBottom: 8 },
  input: { flex: 1, fontFamily: Fonts.regular, fontSize: 14, color: Colors.textPrimary, height: 44 },
  none: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, padding: 16, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10, borderRadius: 12 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  label: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  desc: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
});