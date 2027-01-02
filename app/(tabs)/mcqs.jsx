import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, TextInput, Platform } from "react-native";
import { useState, useEffect, useRef } from "react";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { addBookmark, removeBookmark, getUserBookmarks } from "../../firebase/bookmarks";
import { getPracticeQuestions, checkPracticeAnswer, examErrorMessage } from "../../firebase/exam";
import MathText from "../../components/exam/MathText";
import Protected from "../../components/ui/Protected";
import SignInPrompt from "../../components/ui/SignInPrompt";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, shadowSm } from "../../components/ui/Cards";
import { notify } from "../../utils/notify";
import { useExamFilter } from "../../utils/prep";
import { findPrepExam } from "../../constants/prepExams";

// Practice uses the Exam Simulator's question bank. Answers stay on the server
// and are checked one at a time (functions/exam/practice.js).
const CATEGORIES = [
  { label: "All", tag: null },
  { label: "MDCAT", tag: "MDCAT" },
  { label: "ECAT", tag: "ECAT" },
  { label: "NUST NET", tag: "NET" },
  { label: "NTS", tag: "NAT" },
  { label: "FAST", tag: "FAST" },
  { label: "CSS", tag: "CSS" },
  { label: "PPSC", tag: "PPSC" },
  { label: "General", tag: "ALL" },
];
const toCategory = (id) => findPrepExam(id)?.practice || null;
const DIFF_COLOR = { easy: Colors.success, hard: Colors.error };
const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;

export default function MCQsScreen() {
  const { user, loading: authLoading } = useAuth();
  const insets = useSafeAreaInsets();
  // ?subject=Physics opens practice filtered to one subject (from recommendations and the planner).
  const params = useLocalSearchParams();
  const [mcqs, setMcqs] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  // A link to one subject ("practise Physics") or one search looks through every exam.
  const [category, setCategory, examKnown] = useExamFilter(params.subject || params.search ? () => null : toCategory, "All", params.exam);
  const [subject, setSubject] = useState(typeof params.subject === "string" ? params.subject : "All");
  // Another exam may not have the subject that was chosen before.
  useEffect(() => { setSubject(typeof params.subject === "string" ? params.subject : "All"); }, [params.subject, category]);
  // ?search=vectors opens the questions found by the search on Home.
  const linked = typeof params.search === "string" ? params.search : "";
  const [search, setSearch] = useState("");
  useEffect(() => { setSearch(linked); }, [linked]);
  const [selected, setSelected] = useState({});
  const [revealed, setRevealed] = useState({}); // id -> { correct, correctOption, explanation }
  const [checking, setChecking] = useState({});
  const [loadError, setLoadError] = useState("");
  const [subjects, setSubjects] = useState(["All"]);
  const [total, setTotal] = useState(0);
  const [next, setNext] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const request = useRef(0);

  // Questions come a page at a time; the server does the filtering.
  useEffect(() => {
    if (!examKnown) return undefined; // one request, for the right exam
    const t = setTimeout(loadMCQs, search ? 350 : 0);
    return () => clearTimeout(t);
  }, [category, subject, search, user, examKnown]);
  useEffect(() => {
    if (user) getUserBookmarks(user.uid, "mcq").then((bms) => setSavedIds(new Set(bms.map((b) => b.itemId)))).catch(() => {});
  }, [user]);

  function chooseCategory(cat) {
    setSelected({});
    setRevealed({});
    setSubject("All");
    setCategory(cat);
  }

  const page = (from) => getPracticeQuestions({
    tag: (CATEGORIES.find((c) => c.label === category) || {}).tag || null,
    label: subject === "All" ? null : subject, search, from,
  });

  async function loadMCQs() {
    const mine = ++request.current; // only the newest request may fill the list
    if (!user) { setLoading(false); return; }
    setLoading(true);
    setLoadError("");
    try {
      const r = await page(0);
      if (mine !== request.current) return;
      setMcqs(r.questions);
      setTotal(r.total);
      setNext(r.next);
      setSubjects(["All", ...r.subjects]);
    } catch (e) {
      if (mine === request.current) setLoadError(examErrorMessage(e));
    } finally {
      if (mine === request.current) setLoading(false);
    }
  }

  async function loadMore() {
    if (loadingMore || next == null) return;
    const mine = request.current;
    setLoadingMore(true);
    try {
      const r = await page(next);
      if (mine !== request.current) return;
      setMcqs((p) => [...p, ...r.questions]);
      setNext(r.next);
    } catch (e) {
      notify("Questions could not load", examErrorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  }

  async function toggleBookmark(mcq) {
    if (!user) { notify("Sign in required", "Please sign in to save MCQs."); return; }
    const isSaved = savedIds.has(mcq.id);
    const next = new Set(savedIds);
    if (isSaved) next.delete(mcq.id);
    else next.add(mcq.id);
    setSavedIds(next);
    try {
      if (isSaved) await removeBookmark(user.uid, mcq.id);
      else await addBookmark(user.uid, { id: mcq.id, type: "mcq", title: mcq.statement?.slice(0, 80) || "MCQ", category: mcq.subjectLabel || "" });
    } catch (e) {
      setSavedIds(savedIds);
    }
  }

  // The server checks the answer and records it in today's activity.
  async function handleAnswer(id, optionId) {
    if (revealed[id] || checking[id]) return;
    setSelected((p) => ({ ...p, [id]: optionId }));
    setChecking((p) => ({ ...p, [id]: true }));
    try {
      const res = await checkPracticeAnswer(id, optionId);
      setRevealed((p) => ({ ...p, [id]: res }));
    } catch (e) {
      setSelected((p) => { const n = { ...p }; delete n[id]; return n; });
      notify("Answer not checked", examErrorMessage(e));
    } finally {
      setChecking((p) => { const n = { ...p }; delete n[id]; return n; });
    }
  }

  const score = Object.values(revealed).filter((r) => r.correct).length;

  const answered = Object.keys(revealed).length;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={[styles.header, { paddingTop: insets.top + 28 }]}>
        <View style={styles.inner}>
          <Text style={styles.headerTitle} accessibilityRole="header">Practice MCQs</Text>
          <Text style={styles.headerSubtitle}>Test your understanding with instant feedback and explanations</Text>
          {answered > 0 && (
            <View style={styles.scoreRow}>
              <View style={styles.scoreBox}>
                <Text style={styles.scoreText}>Session Score: {score}/{answered} ({Math.round((score / answered) * 100)}%)</Text>
              </View>
              <Pressable
                onPress={() => { setSelected({}); setRevealed({}); }}
                accessibilityRole="button"
                accessibilityLabel="Reset session answers"
                style={({ focused }) => [styles.resetBtn, focused && focusRing, webPress]}
              >
                <Ionicons name="refresh-outline" size={14} color="#FFFFFF" />
                <Text style={styles.resetText}>Reset</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search questions or subjects..."
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
            accessibilityLabel="Search MCQs"
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} accessibilityRole="button" accessibilityLabel="Clear search" style={webPress}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </Pressable>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {CATEGORIES.map(({ label: cat }) => (
            <Pressable
              key={cat}
              style={({ hovered, focused }) => [
                styles.catChip,
                category === cat && styles.catChipActive,
                hovered && category !== cat && { backgroundColor: Colors.hover },
                focused && focusRing,
                webPress,
              ]}
              onPress={() => chooseCategory(cat)}
              accessibilityRole="button"
              accessibilityState={{ selected: category === cat }}
            >
              <Text style={[styles.catText, category === cat && styles.catTextActive]}>{cat}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {(subjects.length > 2 || subject !== "All") && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.subScroll}>
            {subjects.map((sub) => (
              <Pressable
                key={sub}
                style={({ hovered, focused }) => [
                  styles.subChip,
                  subject === sub && styles.subChipActive,
                  hovered && subject !== sub && { backgroundColor: Colors.hover },
                  focused && focusRing,
                  webPress,
                ]}
                onPress={() => setSubject(sub)}
                accessibilityRole="button"
                accessibilityState={{ selected: subject === sub }}
              >
                <Text style={[styles.subText, subject === sub && styles.subTextActive]}>{sub}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {!user && !authLoading ? (
          <SignInPrompt icon="help-circle-outline" title="Log in to practise" text="Accounts are free, and your progress is saved." />
        ) : loading ? (
          <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} />
        ) : loadError ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Questions could not load</Text>
            <Text style={styles.emptySubtitle}>{loadError}</Text>
          </View>
        ) : mcqs.length === 0 ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="help-circle-outline" size={38} color={Colors.orange} />
            </View>
            <Text style={styles.emptyTitle}>No MCQs Found</Text>
            <Text style={styles.emptySubtitle}>Questions added to this category will appear here</Text>
          </View>
        ) : (
          <Protected seed={category + subject}>
          <Text style={styles.count}>{total.toLocaleString()} questions</Text>
          {mcqs.map((mcq, index) => {
            const isSaved = savedIds.has(mcq.id);
            return (
              <View key={mcq.id} style={[styles.mcqCard, shadowSm]}>
                <View style={styles.mcqTop}>
                  <View style={styles.qNumBadge}>
                    <Text style={styles.qNum}>Q{index + 1}</Text>
                  </View>
                  <View style={styles.mcqMeta}>
                    <Text style={styles.mcqMetaText}>{mcq.subjectLabel} • {mcq.topic}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      {mcq.difficulty ? (
                        <Text style={[styles.diffText, { color: DIFF_COLOR[mcq.difficulty] || Colors.warning }]}>
                          {mcq.difficulty.charAt(0).toUpperCase() + mcq.difficulty.slice(1)}
                        </Text>
                      ) : null}
                      <Pressable
                        onPress={() => toggleBookmark(mcq)}
                        accessibilityRole="button"
                        accessibilityLabel={isSaved ? "Remove bookmark" : "Save MCQ"}
                        style={({ focused }) => [styles.bmBtn, focused && focusRing, webPress]}
                      >
                        <Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={18} color={isSaved ? Colors.orange : Colors.textMuted} />
                      </Pressable>
                    </View>
                  </View>
                </View>

                {mcq.sourceType === "sample" ? <Text style={styles.sampleTag}>FWF sample question (for testing)</Text> : null}
                <MathText style={styles.question}>{mcq.statement}</MathText>

                {(mcq.options || []).map((opt) => {
                  const isSelected = selected[mcq.id] === opt.id;
                  const result = revealed[mcq.id];
                  const isRevealed = !!result;
                  const isCorrect = isRevealed && opt.id === result.correctOption;

                  let bg = Colors.background;
                  let border = Colors.border;
                  let color = Colors.textPrimary;

                  if (isRevealed) {
                    if (isCorrect) { bg = Colors.success + "15"; border = Colors.success; color = Colors.success; }
                    else if (isSelected) { bg = Colors.error + "15"; border = Colors.error; color = Colors.error; }
                  }

                  return (
                    <Pressable
                      key={opt.id}
                      style={({ hovered, focused }) => [
                        styles.option,
                        { backgroundColor: bg, borderColor: border },
                        !isRevealed && hovered && { borderColor: Colors.orange },
                        focused && focusRing,
                        webPress,
                      ]}
                      onPress={() => handleAnswer(mcq.id, opt.id)}
                      disabled={isRevealed || !!checking[mcq.id]}
                      accessibilityRole="button"
                      accessibilityLabel={`Option ${opt.id}: ${opt.text}`}
                    >
                      <View style={[styles.optLetter, { borderColor: border, backgroundColor: (isSelected || (isRevealed && isCorrect)) ? border : "transparent" }]}>
                        <Text style={[styles.optLetterText, { color: (isSelected || (isRevealed && isCorrect)) ? "#FFFFFF" : color }]}>
                          {opt.id}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}><MathText style={[styles.optText, { color }]}>{opt.text}</MathText></View>
                      {isSelected && checking[mcq.id] ? <ActivityIndicator size="small" color={Colors.orange} /> : null}
                      {isRevealed && isCorrect && <Ionicons name="checkmark-circle" size={18} color={Colors.success} />}
                      {isRevealed && isSelected && !isCorrect && <Ionicons name="close-circle" size={18} color={Colors.error} />}
                    </Pressable>
                  );
                })}

                {revealed[mcq.id] && revealed[mcq.id].explanation ? (
                  <View style={styles.explanationBox}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
                      <Ionicons name="bulb-outline" size={16} color={Colors.info} />
                      <Text style={styles.explanationTitle}>Explanation</Text>
                    </View>
                    <MathText style={styles.explanationText}>{revealed[mcq.id].explanation}</MathText>
                  </View>
                ) : null}
              </View>
            );
          })}
          {next != null && (
            <Pressable onPress={loadMore} disabled={loadingMore} accessibilityRole="button" style={({ focused }) => [styles.more, focused && focusRing, webPress]}>
              {loadingMore ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.moreText}>Load more questions</Text>}
            </Pressable>
          )}
          </Protected>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingBottom: 24, paddingHorizontal: 20 },
  inner: { maxWidth: 1120, width: "100%", alignSelf: "center" },
  headerTitle: { color: "#FFFFFF", fontSize: 26, fontFamily: Fonts.headingBold },
  headerSubtitle: { color: "rgba(255,255,255,0.78)", fontSize: 14, fontFamily: Fonts.regular, marginTop: 4 },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12, flexWrap: "wrap" },
  scoreBox: { backgroundColor: "rgba(255,255,255,0.18)", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6 },
  scoreText: { color: "#FFFFFF", fontSize: 13, fontFamily: Fonts.bold },
  resetBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: Colors.action, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  resetText: { color: "#FFFFFF", fontSize: 12, fontFamily: Fonts.semiBold },
  body: { maxWidth: 1120, width: "100%", alignSelf: "center", padding: 16, paddingBottom: 32 },
  searchRow: {
    flexDirection: "row", alignItems: "center", backgroundColor: Colors.white,
    borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: 14, height: 48, marginBottom: 14, gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: Fonts.regular, color: Colors.textPrimary },
  catScroll: { marginBottom: 10 },
  catChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border, marginRight: 8,
  },
  catChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catText: { fontSize: 13, fontFamily: Fonts.medium, color: Colors.textSecondary },
  catTextActive: { color: "#FFFFFF" },
  subScroll: { marginBottom: 16 },
  subChip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14,
    backgroundColor: Colors.cream, borderWidth: 1, borderColor: Colors.creamBorder, marginRight: 8,
  },
  subChipActive: { backgroundColor: Colors.action, borderColor: Colors.action },
  subText: { fontSize: 12, fontFamily: Fonts.medium, color: Colors.primary },
  subTextActive: { color: "#FFFFFF" },
  emptyBox: { alignItems: "center", paddingVertical: 60 },
  emptyIconWrap: {
    width: 72, height: 72, borderRadius: 20, backgroundColor: Colors.orangeSoft,
    alignItems: "center", justifyContent: "center", marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontFamily: Fonts.headingBold, color: Colors.textPrimary },
  emptySubtitle: { fontSize: 14, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 6, textAlign: "center" },
  mcqCard: {
    backgroundColor: Colors.white, borderRadius: 18, padding: 16, marginBottom: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  mcqTop: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  qNumBadge: { width: 32, height: 32, borderRadius: 9, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center", marginRight: 10 },
  qNum: { color: "#FFFFFF", fontSize: 12, fontFamily: Fonts.bold },
  mcqMeta: { flex: 1, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  mcqMetaText: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textSecondary },
  diffText: { fontSize: 12, fontFamily: Fonts.semiBold },
  bmBtn: { padding: 4, borderRadius: 6 },
  question: { fontSize: 15, fontFamily: Fonts.semiBold, color: Colors.textPrimary, marginBottom: 14, lineHeight: 22 },
  option: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 12, borderWidth: 1.5, gap: 10, marginBottom: 8 },
  optLetter: { width: 28, height: 28, borderRadius: 8, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  optLetterText: { fontSize: 13, fontFamily: Fonts.bold },
  optText: { flex: 1, fontSize: 14, fontFamily: Fonts.regular, textAlign: "left" },
  sampleTag: { alignSelf: "flex-start", fontSize: 11, fontFamily: Fonts.semiBold, color: Colors.warning, marginBottom: 6 },
  explanationBox: { marginTop: 12, backgroundColor: Colors.info + "10", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: Colors.info + "30" },
  explanationTitle: { fontSize: 13, fontFamily: Fonts.semiBold, color: Colors.info },
  count: { fontSize: 13, fontFamily: Fonts.medium, color: Colors.textSecondary, marginBottom: 10 },
  more: { backgroundColor: Colors.primary, borderRadius: 12, height: 46, alignItems: "center", justifyContent: "center", marginVertical: 12 },
  moreText: { color: "#FFFFFF", fontSize: 14, fontFamily: Fonts.semiBold },
  explanationText: { fontSize: 13, fontFamily: Fonts.regular, color: Colors.textPrimary, lineHeight: 20 },
});
