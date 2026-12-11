// Result of one attempt: scores computed on the server, plus a full answer
// review. Uses ?id=... so it can be refreshed and bookmarked.
import { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, useWindowDimensions, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { getExamResult, getExamReview, examErrorMessage } from "../firebase/exam";
import { subjectLabel } from "../constants/examProfiles";
import { Colors } from "../constants/colors";
import { Fonts } from "../constants/fonts";
import { focusRing, webPress, shadowSm } from "../components/ui/Cards";
import MathText from "../components/exam/MathText";
import { formatDuration } from "../components/exam/format";

const PAGE = 20;

export default function ExamResult() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user, loading: authLoading } = useAuth();
  const [result, setResult] = useState(null);
  const [review, setReview] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/(auth)/login");
  }, [authLoading, user]);

  useEffect(() => {
    if (!user || !id) return;
    let live = true;
    getExamResult(String(id))
      .then((r) => { if (live) { if (r) setResult(r); else setError("Result not found."); } })
      .catch((e) => { if (live) setError(examErrorMessage(e)); });
    getExamReview(String(id))
      .then((q) => { if (live) setReview(q); })
      .catch(() => { if (live) setReview([]); });
    return () => { live = false; };
  }, [user, id]);

  const filtered = useMemo(() => {
    if (!review) return [];
    return review
      .map((q, i) => ({ ...q, n: i + 1 }))
      .filter((q) => filter === "all" || q.outcome === filter);
  }, [review, filter]);

  if (error) {
    return (
      <View style={st.center}>
        <Text style={st.p}>{error}</Text>
        <Pressable onPress={() => router.replace("/simulator")} style={[st.btn, webPress]}><Text style={st.btnText}>Exam Simulator</Text></Pressable>
      </View>
    );
  }
  if (!result) return <View style={st.center}><ActivityIndicator size="large" color={Colors.primary} /></View>;

  const r = result;
  const narrow = width < 720;
  const submitted = r.submittedAt?.toDate?.();
  const modeLabel = r.mode === "full" ? "Full paper" : r.mode === "subject" ? "Subject test" : `Topic test: ${r.topic}`;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.background }} contentContainerStyle={[st.page, { paddingTop: insets.top + 16 }]}>
      <Pressable onPress={() => router.replace("/simulator")} accessibilityRole="button" style={({ focused }) => [st.back, webPress, focused && focusRing]}>
        <Ionicons name="arrow-back" size={18} color={Colors.textSecondary} />
        <Text style={st.backText}>Exam Simulator</Text>
      </Pressable>

      <Text style={st.kicker}>{modeLabel}{submitted ? ` · ${submitted.toLocaleString()}` : ""}</Text>
      <Text style={st.h1} accessibilityRole="header">{r.profileName}</Text>
      <Text style={st.sub}>{r.variantName}</Text>

      {r.submitReason === "timeout" && <Note icon="time-outline" text="Time ran out, so this exam was submitted automatically." />}
      {r.shortened && (
        <Note icon="information-circle-outline" text={`Shortened paper: the question bank had ${r.totalQuestions + (r.unscorable || 0)} of the ${r.requiredQuestions} questions this paper needs, and the time was reduced to match.`} />
      )}
      {!r.scoringVerified && (
        <Note icon="alert-circle-outline" text="The official marks per question are not published for this exam, so marks use FWF defaults. Percentage and accuracy are the reliable measures." />
      )}
      {r.unscorable > 0 && <Note icon="warning-outline" text={`${r.unscorable} question(s) had no answer key and were left out of the score.`} />}

      <View style={[st.cards, narrow && { flexWrap: "wrap" }]}>
        <Card label="Marks" value={`${r.marksObtained} / ${r.maxMarks}`} big />
        <Card label="Percentage" value={`${r.percentage}%`} big />
        <Card label="Accuracy" value={`${r.accuracy}%`} hint="Correct ÷ attempted" />
        <Card label="Time used" value={formatDuration(r.timeUsedSec)} hint={`of ${Math.round(r.durationMinutes)} min`} />
      </View>

      <View style={[st.panel, shadowSm]}>
        <View style={st.statRow}>
          <Stat label="Questions" value={r.totalQuestions} />
          <Stat label="Attempted" value={r.attempted} />
          <Stat label="Unattempted" value={r.unattempted} />
          <Stat label="Correct" value={r.correct} color={Colors.success} />
          <Stat label="Incorrect" value={r.incorrect} color={Colors.error} />
        </View>
        <Bar parts={[[r.correct, Colors.success], [r.incorrect, Colors.error], [r.unattempted, Colors.border]]} total={r.totalQuestions} />
        <Text style={st.legend}>
          <Text style={{ color: Colors.success }}>■</Text> correct  <Text style={{ color: Colors.error }}>■</Text> incorrect  <Text style={{ color: Colors.textMuted }}>■</Text> unattempted
        </Text>
      </View>

      <Text style={st.h2}>Subject-wise performance</Text>
      <View style={[st.panel, shadowSm, { padding: 0 }]}>
        <View style={[st.tr, st.th]}>
          <Text style={[st.td, { flex: 2 }]}>Section</Text>
          <Text style={st.td}>Correct</Text>
          {!narrow && <Text style={st.td}>Wrong</Text>}
          {!narrow && <Text style={st.td}>Skipped</Text>}
          <Text style={st.td}>Marks</Text>
        </View>
        {(r.sections || []).map((s) => (
          <View key={s.id} style={st.tr}>
            <View style={{ flex: 2, padding: 10 }}>
              <Text style={st.tdText}>{s.name}</Text>
              <Bar parts={[[s.correct, Colors.success], [s.incorrect, Colors.error], [s.total - s.attempted, Colors.border]]} total={s.total} thin />
            </View>
            <Text style={st.td}>{s.correct}/{s.total}</Text>
            {!narrow && <Text style={st.td}>{s.incorrect}</Text>}
            {!narrow && <Text style={st.td}>{s.total - s.attempted}</Text>}
            <Text style={st.td}>{s.marks}/{s.max}</Text>
          </View>
        ))}
      </View>

      <View style={[st.twoCol, narrow && { flexDirection: "column" }]}>
        <Areas title="Weak areas" icon="trending-down" color={Colors.error} items={r.weakAreas} empty="No topic below 50% (topics need at least 2 questions)." />
        <Areas title="Strong areas" icon="trending-up" color={Colors.success} items={r.strongAreas} empty="No topic at 75% or above yet." />
      </View>

      <Text style={st.h2}>Topic-wise performance</Text>
      <View style={[st.panel, shadowSm]}>
        {(r.topics || []).slice().sort((a, b) => a.correct / a.total - b.correct / b.total).map((t) => (
          <View key={t.subject + t.topic} style={st.topicRow}>
            <Text style={st.topicName} numberOfLines={1}>{t.topic} <Text style={st.topicSub}>· {subjectLabel(t.subject)}</Text></Text>
            <View style={{ flex: 1, minWidth: 80 }}>
              <Bar parts={[[t.correct, Colors.success], [t.attempted - t.correct, Colors.error], [t.total - t.attempted, Colors.border]]} total={t.total} thin />
            </View>
            <Text style={st.topicScore}>{t.correct}/{t.total}</Text>
          </View>
        ))}
        {r.difficulty && (
          <View style={{ flexDirection: "row", gap: 16, flexWrap: "wrap", marginTop: 10 }}>
            {["easy", "medium", "hard"].filter((d) => r.difficulty[d]).map((d) => (
              <Text key={d} style={st.topicSub}>
                {d[0].toUpperCase() + d.slice(1)}: {r.difficulty[d].correct}/{r.difficulty[d].total} correct
              </Text>
            ))}
          </View>
        )}
      </View>

      <Pressable
        onPress={() => router.push({ pathname: "/mentor", params: { mode: "analyse", resultId: id } })}
        style={({ focused }) => [st.btn, st.btnGhost, { alignSelf: "flex-start", marginTop: 16 }, webPress, focused && focusRing]}
        accessibilityRole="button"
      >
        <Text style={[st.btnText, { color: Colors.primary }]}>Ask the AI Mentor to analyse this result</Text>
      </Pressable>

      <Text style={st.h2}>Answer review</Text>
      <View style={st.filters}>
        {[["all", "All"], ["incorrect", "Incorrect"], ["unattempted", "Unattempted"], ["correct", "Correct"]].map(([k, label]) => (
          <Pressable
            key={k}
            onPress={() => { setFilter(k); setShown(PAGE); }}
            accessibilityRole="tab"
            accessibilityState={{ selected: filter === k }}
            style={({ focused }) => [st.chip, filter === k && st.chipOn, webPress, focused && focusRing]}
          >
            <Text style={[st.chipText, filter === k && { color: "#FFFFFF" }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {!review ? <ActivityIndicator color={Colors.primary} /> : (
        <>
          {filtered.slice(0, shown).map((q) => (
            <ReviewItem key={q.id} q={q} onExplain={q.outcome === "unscorable" ? null : () => router.push({ pathname: "/mentor", params: { mode: "explain", questionId: q.id, resultId: id } })} />
          ))}
          {filtered.length === 0 && <Text style={st.p}>No questions in this group.</Text>}
          {filtered.length > shown && (
            <Pressable onPress={() => setShown((n) => n + PAGE)} style={({ focused }) => [st.more, webPress, focused && focusRing]} accessibilityRole="button">
              <Text style={st.moreText}>Show more ({filtered.length - shown} left)</Text>
            </Pressable>
          )}
        </>
      )}

      <View style={{ flexDirection: "row", gap: 10, marginTop: 24, flexWrap: "wrap" }}>
        <Pressable
          onPress={() => router.push({ pathname: "/exam-start", params: { profile: r.profileId, variant: r.variantId, mode: r.mode, section: r.sectionId || "", topic: r.topic || "" } })}
          style={({ focused }) => [st.btn, webPress, focused && focusRing]}
          accessibilityRole="button"
        >
          <Text style={st.btnText}>Take this test again</Text>
        </Pressable>
        <Pressable onPress={() => router.replace("/simulator")} style={({ focused }) => [st.btn, st.btnGhost, webPress, focused && focusRing]} accessibilityRole="button">
          <Text style={[st.btnText, { color: Colors.primary }]}>All my attempts</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function Note({ icon, text }) {
  return (
    <View style={st.note}>
      <Ionicons name={icon} size={18} color={Colors.warning} />
      <Text style={st.noteText}>{text}</Text>
    </View>
  );
}

function Card({ label, value, hint, big }) {
  return (
    <View style={[st.card, shadowSm]}>
      <Text style={st.cardLabel}>{label}</Text>
      <Text style={[st.cardValue, big && { fontSize: 26 }]}>{value}</Text>
      {!!hint && <Text style={st.cardHint}>{hint}</Text>}
    </View>
  );
}

function Stat({ label, value, color }) {
  return (
    <View style={{ minWidth: 90 }}>
      <Text style={[st.statValue, color && { color }]}>{value}</Text>
      <Text style={st.statLabel}>{label}</Text>
    </View>
  );
}

function Bar({ parts, total, thin }) {
  return (
    <View style={[st.bar, thin && { height: 6, marginTop: 6 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {total > 0 && parts.map(([n, c], i) => (n > 0 ? <View key={i} style={{ flex: n, backgroundColor: c }} /> : null))}
    </View>
  );
}

function Areas({ title, icon, color, items, empty }) {
  return (
    <View style={[st.panel, shadowSm, { flex: 1 }]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <Ionicons name={icon} size={18} color={color} />
        <Text style={st.h3}>{title}</Text>
      </View>
      {(items || []).length === 0 ? <Text style={st.topicSub}>{empty}</Text> : items.map((t) => (
        <Text key={t.subject + t.topic} style={st.areaItem}>
          {t.topic} <Text style={st.topicSub}>({subjectLabel(t.subject)}) · {t.correct}/{t.total}</Text>
        </Text>
      ))}
    </View>
  );
}

function ReviewItem({ q, onExplain }) {
  const tag = { correct: ["Correct", Colors.success], incorrect: ["Incorrect", Colors.error], unattempted: ["Not attempted", Colors.textMuted], unscorable: ["No answer key", Colors.warning] }[q.outcome];
  return (
    <View style={[st.panel, shadowSm, { marginBottom: 10 }]}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
        <Text style={st.h3}>Question {q.n}</Text>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          <Text style={[st.tag, { color: tag[1], borderColor: tag[1] }]}>{tag[0]}</Text>
          {!!q.difficulty && <Text style={st.tag}>{q.difficulty}</Text>}
          <Text style={st.tag}>{subjectLabel(q.subject)}{q.topic ? ` · ${q.topic}` : ""}</Text>
        </View>
      </View>
      <MathText style={st.qText}>{q.statement}</MathText>
      <View style={{ gap: 6, marginTop: 10 }}>
        {q.options.map((o) => {
          const isCorrect = o.id === q.correct;
          const isMine = o.id === q.selected;
          return (
            <View key={o.id} style={[st.opt, isCorrect && st.optCorrect, isMine && !isCorrect && st.optWrong]}>
              <Text style={st.optLetter}>{o.id}.</Text>
              <View style={{ flex: 1, minWidth: 0 }}><MathText style={st.optText}>{o.text}</MathText></View>
              {isCorrect && <Text style={[st.optTag, { color: Colors.success }]}>Correct answer</Text>}
              {isMine && <Text style={[st.optTag, { color: isCorrect ? Colors.success : Colors.error }]}>Your answer</Text>}
            </View>
          );
        })}
      </View>
      {!!q.explanation && (
        <View style={st.explain}>
          <Text style={st.explainHead}>Explanation</Text>
          <MathText style={st.optText}>{q.explanation}</MathText>
        </View>
      )}
      {!!onExplain && q.outcome !== "correct" && (
        <Pressable onPress={onExplain} style={({ focused }) => [{ marginTop: 10, alignSelf: "flex-start" }, webPress, focused && focusRing]} accessibilityRole="button">
          <Text style={{ color: Colors.primary, fontFamily: Fonts.semiBold }}>Explain step by step with the AI Mentor</Text>
        </Pressable>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: Colors.background, gap: 12 },
  page: { padding: 16, paddingBottom: 48, maxWidth: 980, width: "100%", alignSelf: "center" },
  back: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", marginBottom: 14 },
  backText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary },
  kicker: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSecondary },
  h1: { fontFamily: Fonts.headingBold, fontSize: 24, color: Colors.textPrimary, marginTop: 2 },
  sub: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.orange, marginTop: 2 },
  h2: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary, marginTop: 24, marginBottom: 10 },
  h3: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary },
  p: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary },
  note: { flexDirection: "row", gap: 8, alignItems: "flex-start", backgroundColor: Colors.cream, borderWidth: 1, borderColor: Colors.creamBorder, borderRadius: 12, padding: 10, marginTop: 10 },
  noteText: { flex: 1, fontFamily: Fonts.regular, fontSize: 13, lineHeight: 19, color: Colors.textPrimary },
  cards: { flexDirection: "row", gap: 10, marginTop: 16 },
  card: { flex: 1, minWidth: 140, backgroundColor: Colors.surface, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 14 },
  cardLabel: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSecondary },
  cardValue: { fontFamily: Fonts.headingBold, fontSize: 20, color: Colors.textPrimary, marginTop: 4 },
  cardHint: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  panel: { backgroundColor: Colors.surface, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 14, marginTop: 10, overflow: "hidden" },
  statRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 12 },
  statValue: { fontFamily: Fonts.headingBold, fontSize: 20, color: Colors.textPrimary },
  statLabel: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
  bar: { height: 10, borderRadius: 5, overflow: "hidden", flexDirection: "row", backgroundColor: Colors.track },
  legend: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary, marginTop: 6 },
  tr: { flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderTopColor: Colors.border },
  th: { borderTopWidth: 0, backgroundColor: Colors.tint },
  td: { flex: 1, padding: 10, fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  tdText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  twoCol: { flexDirection: "row", gap: 10, marginTop: 14 },
  areaItem: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.textPrimary, marginBottom: 4 },
  topicRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  topicName: { width: "40%", fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  topicSub: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
  topicScore: { width: 48, textAlign: "right", fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary },
  filters: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginBottom: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  tag: { fontFamily: Fonts.medium, fontSize: 11, color: Colors.textSecondary, borderWidth: 1, borderColor: Colors.border, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, textTransform: "capitalize" },
  qText: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 23, color: Colors.textPrimary },
  opt: { flexDirection: "row", alignItems: "center", gap: 8, padding: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.border, flexWrap: "wrap" },
  optCorrect: { borderColor: Colors.success, backgroundColor: Colors.success + "14" },
  optWrong: { borderColor: Colors.error, backgroundColor: Colors.error + "12" },
  optLetter: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.textSecondary, width: 20 },
  optText: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.textPrimary },
  optTag: { fontFamily: Fonts.semiBold, fontSize: 11 },
  explain: { marginTop: 10, padding: 10, borderRadius: 8, backgroundColor: Colors.tint },
  explainHead: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.textSecondary, marginBottom: 4 },
  more: { alignSelf: "center", paddingHorizontal: 16, paddingVertical: 10 },
  moreText: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.orange },
  btn: { backgroundColor: Colors.orange, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 12 },
  btnGhost: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: Colors.primary },
  btnText: { fontFamily: Fonts.semiBold, fontSize: 14, color: "#FFFFFF" },
});
