// Exam Simulator hub: choose an exam and paper, resume an attempt, and track
// progress across past attempts.
import { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, useWindowDimensions, StyleSheet, Platform } from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { getExamProfiles, getActiveSessions, getMyExamResults, getTopics, examErrorMessage } from "../../firebase/exam";
import { variantTotals, subjectLabel } from "../../constants/examProfiles";
import { findPrepExam } from "../../constants/prepExams";
import { useExamFilter } from "../../utils/prep";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress, shadowSm, ResponsiveGrid, EmptyBlock, SectionHeader } from "../../components/ui/Cards";
import { formatDuration } from "../../components/exam/format";

const COUNTS = [10, 20, 30, 50];

const toProfile = (id) => findPrepExam(id)?.profileId || null;

export default function Simulator() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user, loading: authLoading } = useAuth();
  const [profiles, setProfiles] = useState(null);
  const [active, setActive] = useState([]);
  const [results, setResults] = useState([]);
  const [topics, setTopics] = useState({});
  const [error, setError] = useState(null);

  const [profileId, setProfileId] = useExamFilter(toProfile, null, useLocalSearchParams().exam);
  const [variantId, setVariantId] = useState(null);
  const [mode, setMode] = useState("full");
  const [sectionId, setSectionId] = useState(null);
  const [topic, setTopic] = useState(null);
  const [count, setCount] = useState(20);
  const [historyExam, setHistoryExam] = useState("all");

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      const [p, a, r, t] = await Promise.all([
        getExamProfiles(),
        getActiveSessions(user.uid).catch(() => []),
        getMyExamResults(user.uid).catch(() => []),
        getTopics().catch(() => ({})),
      ]);
      setProfiles(p);
      setActive(a);
      setResults(r);
      setTopics(t);
    } catch (e) {
      setError(examErrorMessage(e));
      setProfiles([]);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { if (!authLoading && !user) router.replace("/(auth)/login"); }, [authLoading, user]);

  const profile = profiles?.find((p) => p.id === profileId) || null;
  const variant = profile?.variants?.find((v) => v.id === variantId) || null;
  const section = variant?.sections?.find((s) => s.id === sectionId) || null;
  const sectionTopics = useMemo(() => {
    if (!section) return [];
    const set = new Set();
    (section.subjects || []).forEach((s) => (topics[s] || []).forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [section, topics]);

  useEffect(() => { setVariantId(profile?.variants?.[0]?.id || null); setSectionId(null); setTopic(null); }, [profile?.id]);
  useEffect(() => { setSectionId(null); setTopic(null); }, [variantId]);
  useEffect(() => { setTopic(null); }, [sectionId]);

  const canStart = !!variant && (mode === "full" || (sectionId && (mode === "subject" || topic)));

  const start = () => {
    if (!canStart) return;
    router.push({
      pathname: "/exam-start",
      params: {
        profile: profile.id, variant: variant.id, mode,
        ...(mode !== "full" ? { section: sectionId } : {}),
        ...(mode === "topic" ? { topic } : {}),
        ...(mode !== "full" ? { count: String(mode === "subject" && count === "all" ? section.count : count) } : {}),
      },
    });
  };

  // ── statistics ──
  const shownResults = historyExam === "all" ? results : results.filter((r) => r.profileId === historyExam);
  const stats = useMemo(() => {
    const list = shownResults;
    if (!list.length) return null;
    const avg = (f) => Math.round((list.reduce((n, r) => n + (Number(r[f]) || 0), 0) / list.length) * 10) / 10;
    return {
      attempts: list.length,
      avgPct: avg("percentage"),
      bestPct: Math.max(...list.map((r) => Number(r.percentage) || 0)),
      avgAcc: avg("accuracy"),
      time: list.reduce((n, r) => n + (r.timeUsedSec || 0), 0),
    };
  }, [shownResults]);

  const subjectProgress = useMemo(() => {
    const agg = {};
    shownResults.forEach((r) => (r.sections || []).forEach((s) => {
      const key = s.name;
      const a = agg[key] || (agg[key] = { name: key, total: 0, correct: 0, attempted: 0 });
      a.total += s.total; a.correct += s.correct; a.attempted += s.attempted;
    }));
    return Object.values(agg).filter((a) => a.total > 0).sort((a, b) => b.total - a.total).slice(0, 10);
  }, [shownResults]);

  const trend = useMemo(() => shownResults.slice(0, 12).reverse(), [shownResults]);
  const examsTaken = useMemo(() => {
    const m = new Map();
    results.forEach((r) => m.set(r.profileId, r.shortName || r.profileName));
    return Array.from(m.entries());
  }, [results]);

  const pad = width < 600 ? 16 : 24;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.background }} contentContainerStyle={{ padding: pad, paddingTop: insets.top + pad, paddingBottom: 40, maxWidth: 1120, width: "100%", alignSelf: "center" }}>
      <Text style={st.h1} accessibilityRole="header">Exam Simulator</Text>
      <Text style={st.sub}>Practise in an exam-style interface with the real timing, sections and marking for each test.</Text>

      {!!error && <Text style={[st.p, { color: Colors.error, marginTop: 10 }]}>{error}</Text>}

      {active.map((a) => {
        const over = a.endsAt && a.endsAt < Date.now();
        return (
          <View key={a.id} style={[st.resume, shadowSm]}>
            <Ionicons name={over ? "time-outline" : "play-circle"} size={28} color={Colors.orange} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.resumeTitle}>{over ? "An exam's time has run out" : "You have an exam in progress"}</Text>
              <Text style={st.p} numberOfLines={2}>
                {a.shortName} · {a.variantName}{a.topic ? ` · ${a.topic}` : ""} · {a.totalQuestions} questions
                {!over && a.endsAt ? ` · about ${Math.max(1, Math.round((a.endsAt - Date.now()) / 60000))} min left` : ""}
              </Text>
            </View>
            <Pressable
              onPress={() => router.push({ pathname: "/exam-room", params: { session: a.id } })}
              style={({ focused }) => [st.btn, webPress, focused && focusRing]}
              accessibilityRole="button"
            >
              <Text style={st.btnText}>{over ? "See result" : "Resume"}</Text>
            </Pressable>
          </View>
        );
      })}

      {/* 1. Exam */}
      <View style={{ marginTop: 24 }}>
        <SectionHeader title="1. Choose your exam" />
        {!profiles ? <ActivityIndicator color={Colors.primary} /> : profiles.length === 0 ? (
          <EmptyBlock icon="school-outline" title="No exams yet" text="An administrator needs to install the exam profiles in Admin > Exam Profiles." />
        ) : (
          <ResponsiveGrid minItemWidth={200} gap={10}>
            {profiles.map((p) => (
              <Choice key={p.id} on={p.id === profileId} onPress={() => setProfileId(p.id)} title={p.shortName} desc={`${p.category} · ${p.officialFormat?.split(",")[0] || ""}`} />
            ))}
          </ResponsiveGrid>
        )}
      </View>

      {/* 2. Paper */}
      {profile && (
        <View style={{ marginTop: 20 }}>
          <SectionHeader title="2. Choose the paper" />
          <ResponsiveGrid minItemWidth={240} gap={10}>
            {profile.variants.filter((v) => v.enabled !== false).map((v) => {
              const t = variantTotals(v);
              return (
                <Choice
                  key={v.id}
                  on={v.id === variantId}
                  onPress={() => setVariantId(v.id)}
                  title={v.name}
                  desc={`${t.questions} questions · ${t.minutes} min${v.eligibility ? ` · ${v.eligibility}` : ""}`}
                />
              );
            })}
          </ResponsiveGrid>
        </View>
      )}

      {/* 3. Mode */}
      {variant && (
        <View style={{ marginTop: 20 }}>
          <SectionHeader title="3. What do you want to practise?" />
          <View style={st.row}>
            {[["full", "Full-length mock", "The complete paper"], ["subject", "Subject test", "One section only"], ["topic", "Topic test", "One topic, 10 to 50 questions"]].map(([k, t, d]) => (
              <View key={k} style={{ flexGrow: 1, flexBasis: 200 }}>
                <Choice on={mode === k} onPress={() => setMode(k)} title={t} desc={d} />
              </View>
            ))}
          </View>

          {mode !== "full" && (
            <>
              <Text style={st.label}>Subject</Text>
              <View style={st.chips}>
                {variant.sections.map((s) => (
                  <Chip key={s.id} on={s.id === sectionId} onPress={() => setSectionId(s.id)} label={`${s.name} (${s.count})`} />
                ))}
              </View>
            </>
          )}
          {mode === "topic" && section && (
            <>
              <Text style={st.label}>Topic</Text>
              {sectionTopics.length === 0 ? (
                <Text style={st.p}>No topics are listed for {section.name} yet.</Text>
              ) : (
                <View style={st.chips}>
                  {sectionTopics.map((t) => <Chip key={t} on={t === topic} onPress={() => setTopic(t)} label={t} />)}
                </View>
              )}
            </>
          )}
          {mode !== "full" && section && (
            <>
              <Text style={st.label}>Number of questions</Text>
              <View style={st.chips}>
                {(mode === "subject" ? [...COUNTS.filter((c) => c < section.count), "all"] : COUNTS).map((c) => (
                  <Chip key={c} on={count === c} onPress={() => setCount(c)} label={c === "all" ? `All ${section.count}` : String(c)} />
                ))}
              </View>
            </>
          )}

          <Pressable
            onPress={start}
            disabled={!canStart}
            style={({ focused, hovered }) => [st.startBtn, !canStart && { opacity: 0.5 }, hovered && canStart && { backgroundColor: Colors.actionHover }, webPress, focused && focusRing]}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canStart }}
          >
            <Ionicons name="document-text-outline" size={18} color="#FFFFFF" />
            <Text style={st.btnText}>Read instructions and start</Text>
          </Pressable>
        </View>
      )}

      {/* Progress */}
      <View style={{ marginTop: 32 }}>
        <SectionHeader title="Your progress" />
        {examsTaken.length > 1 && (
          <View style={[st.chips, { marginBottom: 10 }]}>
            <Chip on={historyExam === "all"} onPress={() => setHistoryExam("all")} label="All exams" />
            {examsTaken.map(([id, name]) => <Chip key={id} on={historyExam === id} onPress={() => setHistoryExam(id)} label={name} />)}
          </View>
        )}
        {!stats ? (
          <EmptyBlock icon="stats-chart-outline" title="No attempts yet" text="Your scores, accuracy and subject progress will appear here after your first test." />
        ) : (
          <>
            <ResponsiveGrid minItemWidth={150} gap={10}>
              <Tile label="Tests attempted" value={String(stats.attempts)} />
              <Tile label="Average score" value={`${stats.avgPct}%`} />
              <Tile label="Highest score" value={`${stats.bestPct}%`} />
              <Tile label="Average accuracy" value={`${stats.avgAcc}%`} />
              <Tile label="Preparation time" value={formatDuration(stats.time)} />
            </ResponsiveGrid>

            {trend.length > 1 && (
              <View style={[st.panel, shadowSm]}>
                <Text style={st.h3}>Score trend (last {trend.length} tests)</Text>
                <View style={st.trend} accessibilityLabel={`Scores: ${trend.map((r) => r.percentage + "%").join(", ")}`}>
                  {trend.map((r) => (
                    <View key={r.id} style={st.trendCol}>
                      <Text style={st.trendVal}>{Math.round(r.percentage)}</Text>
                      <View style={[st.trendBar, { height: Math.max(3, (Math.max(0, r.percentage) / 100) * 90) }]} />
                    </View>
                  ))}
                </View>
                <Text style={st.caption}>Percentage per test, oldest on the left</Text>
              </View>
            )}

            {subjectProgress.length > 0 && (
              <View style={[st.panel, shadowSm]}>
                <Text style={st.h3}>Subject-wise accuracy</Text>
                {subjectProgress.map((s) => {
                  const pct = Math.round((s.correct / s.total) * 100);
                  return (
                    <View key={s.name} style={st.subjRow}>
                      <Text style={st.subjName} numberOfLines={1}>{s.name}</Text>
                      <View style={st.track}><View style={[st.fill, { width: `${pct}%` }]} /></View>
                      <Text style={st.subjPct}>{pct}%</Text>
                    </View>
                  );
                })}
                <Text style={st.caption}>Correct answers out of all questions seen in that section</Text>
              </View>
            )}

            <Text style={[st.h3, { marginTop: 20, marginBottom: 8 }]}>Previous attempts</Text>
            {shownResults.map((r) => (
              <Pressable
                key={r.id}
                onPress={() => router.push({ pathname: "/exam-result", params: { id: r.id } })}
                style={({ hovered, focused }) => [st.attempt, shadowSm, hovered && { borderColor: Colors.orange + "66" }, webPress, focused && focusRing]}
                accessibilityRole="button"
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={st.attemptTitle} numberOfLines={1}>{r.shortName} · {r.variantName}</Text>
                  <Text style={st.p} numberOfLines={1}>
                    {r.mode === "full" ? "Full paper" : r.mode === "subject" ? "Subject test" : `Topic: ${r.topic}`}
                    {" · "}{r.submittedAt?.toDate?.().toLocaleDateString() || ""}
                    {" · "}{r.correct}/{r.totalQuestions} correct
                    {r.shortened ? " · shortened" : ""}
                  </Text>
                </View>
                <Text style={st.attemptPct}>{r.percentage}%</Text>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </Pressable>
            ))}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Choice({ on, onPress, title, desc }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      style={({ hovered, focused }) => [st.choice, shadowSm, on && st.choiceOn, hovered && !on && { borderColor: Colors.orange + "55" }, webPress, focused && focusRing]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Ionicons name={on ? "radio-button-on" : "radio-button-off"} size={18} color={on ? Colors.orange : Colors.textMuted} />
        <Text style={st.choiceTitle} numberOfLines={2}>{title}</Text>
      </View>
      {!!desc && <Text style={st.choiceDesc} numberOfLines={2}>{desc}</Text>}
    </Pressable>
  );
}

function Chip({ on, onPress, label }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      style={({ focused }) => [st.chip, on && st.chipOn, webPress, focused && focusRing]}
    >
      <Text style={[st.chipText, on && { color: "#FFFFFF" }]}>{label}</Text>
    </Pressable>
  );
}

function Tile({ label, value }) {
  return (
    <View style={[st.tile, shadowSm]}>
      <Text style={st.tileValue}>{value}</Text>
      <Text style={st.tileLabel}>{label}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  h1: { fontFamily: Fonts.headingBold, fontSize: 26, color: Colors.textPrimary },
  sub: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  h3: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary },
  p: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary },
  label: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary, marginTop: 16, marginBottom: 8 },
  resume: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: Colors.cream, borderWidth: 1, borderColor: Colors.creamBorder, borderRadius: 16, padding: 14, marginTop: 16, flexWrap: "wrap" },
  resumeTitle: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary },
  btn: { backgroundColor: Colors.action, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10 },
  btnText: { fontFamily: Fonts.semiBold, fontSize: 14, color: "#FFFFFF" },
  row: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  choice: { backgroundColor: Colors.surface, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, padding: 12, minHeight: 74 },
  choiceOn: { borderColor: Colors.orange, backgroundColor: Colors.cream },
  choiceTitle: { flex: 1, fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  choiceDesc: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 4, marginLeft: 26 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  startBtn: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", backgroundColor: Colors.action, borderRadius: 14, paddingHorizontal: 22, paddingVertical: 14, marginTop: 20 },
  panel: { backgroundColor: Colors.surface, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 14, marginTop: 12 },
  tile: { backgroundColor: Colors.surface, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 14 },
  tileValue: { fontFamily: Fonts.headingBold, fontSize: 22, color: Colors.textPrimary },
  tileLabel: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  trend: { flexDirection: "row", alignItems: "flex-end", gap: 8, height: 120, marginTop: 12, paddingTop: 10 },
  trendCol: { flex: 1, alignItems: "center", justifyContent: "flex-end", maxWidth: 48 },
  trendVal: { fontFamily: Fonts.medium, fontSize: 11, color: Colors.textSecondary, marginBottom: 4 },
  trendBar: { width: "70%", backgroundColor: Colors.orange, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  caption: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 8 },
  subjRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  subjName: { width: 150, fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: Colors.track, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  subjPct: { width: 40, textAlign: "right", fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary },
  attempt: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: Colors.surface, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 12, marginBottom: 8 },
  attemptTitle: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  attemptPct: { fontFamily: Fonts.headingBold, fontSize: 18, color: Colors.textPrimary },
});
