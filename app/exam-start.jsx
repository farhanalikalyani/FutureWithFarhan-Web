// Exam instructions. Nothing is timed on this screen: the server starts the
// clock only when the student confirms and presses Start.
import { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, Platform, Linking, useWindowDimensions, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { getExamProfile, startExamSession, examErrorMessage } from "../firebase/exam";
import { getPaper } from "../firebase/content";
import { STATUS_LABEL, subjectLabel } from "../constants/examProfiles";
import { Fonts } from "../constants/fonts";
import { X, Btn, SummaryTable, pointer, focus } from "../components/exam/ExamKit";
import engine from "../functions/exam/engine";

export default function ExamStart() {
  const p = useLocalSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { width } = useWindowDimensions();
  const [profile, setProfile] = useState(null);
  const [paper, setPaper] = useState(null); // set when this is a fixed past paper (?paper=...)
  const [loading, setLoading] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [fullscreen, setFullscreen] = useState(Platform.OS === "web" && width >= 900);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/(auth)/login");
  }, [authLoading, user]);

  useEffect(() => {
    let live = true;
    if (authLoading || !user) return undefined;
    const load = p.paper
      ? getPaper(String(p.paper)).then(async (pp) => {
        if (!pp?.online) return;
        const pr = await getExamProfile(pp.online.profileId);
        if (live) { setPaper(pp); setProfile(pr); }
      })
      : getExamProfile(String(p.profile || "")).then((pr) => { if (live) setProfile(pr); });
    load
      .catch((e) => { if (live) setError(examErrorMessage(e)); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [p.profile, p.paper, authLoading, user]);

  const variant = profile?.variants?.find((v) => v.id === (paper ? paper.online.variantId : p.variant));
  const mode = paper ? "full" : ["full", "subject", "topic"].includes(p.mode) ? p.mode : "full";

  const plan = useMemo(() => {
    if (!profile || !variant) return null;
    try {
      return engine.planSections(profile, variant, { mode, sectionId: p.section, topic: p.topic, count: p.count });
    } catch (e) {
      return { error: e.message };
    }
  }, [profile, variant, mode, p.section, p.topic, p.count]);

  const home = p.paper ? "/papers" : "/simulator";

  async function start() {
    if (!agreed || starting) return;
    setStarting(true);
    setError(null);
    setActiveId(null);
    // Full screen must be requested from the click itself.
    if (fullscreen && Platform.OS === "web" && document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    try {
      const { sessionId } = await startExamSession({
        ...(paper ? { paperId: paper.id } : {}),
        profileId: profile.id, variantId: variant.id, mode,
        sectionId: p.section || null, topic: p.topic || null, count: p.count ? Number(p.count) : null,
      });
      router.replace({ pathname: "/exam-room", params: { session: sessionId } });
    } catch (e) {
      setStarting(false);
      setError(examErrorMessage(e));
      const id = e?.details?.activeSessionId;
      if (id) setActiveId(id);
      if (Platform.OS === "web" && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
  }

  if (loading || authLoading) {
    return <View style={st.center}><ActivityIndicator color={X.accent} size="large" /></View>;
  }
  if (!profile || !variant || !profile.enabled) {
    return (
      <View style={st.center}>
        <Text style={st.h2}>This exam is not available.</Text>
        {!!error && <Text style={st.note}>{error}</Text>}
        <Btn label={p.paper ? "Back to Past Papers" : "Back to Exam Simulator"} onPress={() => router.replace(home)} style={{ marginTop: 16 }} />
      </View>
    );
  }

  const sections = plan?.sections || [];
  const totalQ = sections.reduce((n, s) => n + s.required, 0);
  const totalMin = Math.round(sections.reduce((n, s) => n + s.minutes, 0));
  const maxMarks = sections.reduce((n, s) => n + s.required * s.marks, 0);
  const negative = sections.some((s) => s.negative > 0);
  const sectional = profile.navigation?.mode === "sectional";
  const officialFormat = String(profile.officialFormat || "");
  const narrow = width < 700;

  return (
    <View style={{ flex: 1, backgroundColor: X.bg }}>
      <View style={st.top}>
        <Pressable onPress={() => router.replace(home)} accessibilityRole="button" accessibilityLabel="Back" style={({ focused }) => [pointer, focused && focus]}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </Pressable>
        <Text style={st.topTitle} numberOfLines={1}>Examination instructions</Text>
      </View>
      <ScrollView contentContainerStyle={st.page}>
        <Text style={st.kicker}>{profile.category} · {profile.conductedBy}</Text>
        <Text style={st.h1} accessibilityRole="header">{profile.name}</Text>
        <Text style={st.variant}>
          {paper ? paper.title : variant.name}
          {mode === "subject" && sections[0] ? ` · subject test: ${sections[0].name}` : ""}
          {mode === "topic" && sections[0] ? ` · topic test: ${sections[0].name}` : ""}
        </Text>

        {plan?.error ? (
          <Text style={[st.p, { color: X.danger }]}>{plan.error}</Text>
        ) : (
          <>
            <View style={[st.cards, narrow && { flexDirection: "column" }]}>
              <Fact label="Questions" value={String(totalQ)} />
              <Fact label="Duration" value={`${totalMin} minutes`} />
              <Fact label="Maximum marks" value={String(maxMarks)} />
              <Fact label="Negative marking" value={negative ? `−${sections.find((s) => s.negative > 0).negative} × marks per wrong answer` : "None"} />
            </View>

            <Text style={st.h2}>Subject distribution</Text>
            <View style={st.table}>
              <View style={[st.tr, st.th]}>
                <Text style={[st.td, { flex: 2 }]}>Section</Text>
                <Text style={st.td}>Questions</Text>
                <Text style={st.td}>Marks each</Text>
                {sectional && <Text style={st.td}>Time</Text>}
              </View>
              {sections.map((s) => (
                <View key={s.id} style={st.tr}>
                  <Text style={[st.td, { flex: 2 }]}>{s.name}<Text style={st.tdSub}>{"\n"}{s.subjects.map(subjectLabel).join(", ")}</Text></Text>
                  <Text style={st.td}>{s.required}</Text>
                  <Text style={st.td}>{s.marks}{s.negative > 0 ? ` (−${s.negative * s.marks})` : ""}</Text>
                  {sectional && <Text style={st.td}>{Math.round(s.minutes)} min</Text>}
                </View>
              ))}
            </View>
            {mode !== "full" && (
              <Text style={st.note}>
                Practice sets use the same time per question as the full paper. If the question bank has fewer questions than this,
                the test is shortened and the time is reduced in proportion.
              </Text>
            )}
            {paper ? (
              <Text style={st.note}>Everyone gets the same questions in this paper{paper.fileURL ? ", in the same order as the PDF" : ""}. It is an FWF practice paper, not an official past paper.</Text>
            ) : null}
            {mode === "full" && !paper && (
              <Text style={st.note}>If the question bank does not yet have enough questions for the full paper, you will get a shortened paper with proportionally less time. The result will say so.</Text>
            )}
          </>
        )}

        <Text style={st.h2}>About this exam</Text>
        <View style={{ gap: 8 }}>
          {(profile.facts || []).map((f, i) => (
            <View key={i} style={st.factRow}>
              <View style={[st.badge, f.status === "verified" ? st.bOk : f.status === "derived" ? st.bInfo : st.bWarn]}>
                <Text style={[st.badgeText, f.status === "verified" ? { color: X.ok } : f.status === "derived" ? { color: X.accent } : { color: X.warn }]}>
                  {STATUS_LABEL[f.status] || f.status}
                </Text>
              </View>
              <Text style={st.factText}><Text style={{ fontFamily: Fonts.semiBold }}>{f.label}: </Text>{f.value}{f.source != null && profile.sources?.[f.source] ? ` [${f.source + 1}]` : ""}</Text>
            </View>
          ))}
        </View>
        {!!variant.note && <Text style={st.note}>{variant.note}</Text>}
        <Text style={st.note}>
          "Verified" means stated on an official page (listed below). "Unverified" rules are FWF defaults: check the official notice for your test session.
        </Text>

        <Text style={st.h2}>Rules and navigation</Text>
        {(profile.instructions || []).map((line, i) => (
          <View key={i} style={st.li}><Text style={st.liDot}>{i + 1}.</Text><Text style={st.p}>{line}</Text></View>
        ))}

        <Text style={st.h2}>Important</Text>
        <View style={st.warnBox}>
          <Text style={st.warnText}>• The timer starts when you press Start and keeps running if you leave, refresh or lose your connection.</Text>
          <Text style={st.warnText}>• You will be warned when 15, 5 and 1 minutes remain. At zero the exam is submitted automatically.</Text>
          <Text style={st.warnText}>• Answers are saved as you go. If you go offline, keep working: answers are kept on this device and sent when you reconnect.</Text>
          <Text style={st.warnText}>• You can have one exam in progress at a time.</Text>
          {narrow && (
            <Text style={st.warnText}>
              • You are on a small screen. The real exam is {/paper/i.test(officialFormat) && !/computer/i.test(officialFormat) ? "a paper test" : "taken at a test centre"}; FWF on a phone is a practice simulation, not the official interface.
            </Text>
          )}
          <Text style={st.warnText}>• This is an FWF practice simulation. It is not affiliated with {profile.conductedBy}.</Text>
          {profile.practiceFormat ? (
            <Text style={st.warnText}>• This paper uses an FWF practice format, not the official test pattern. Its timing and marking are FWF defaults.</Text>
          ) : null}
        </View>

        <Text style={st.h2}>Official sources</Text>
        {!(profile.sources || []).length ? <Text style={st.note}>None listed: this format is not based on an official source.</Text> : null}
        {(profile.sources || []).map((s, i) => (
          <Pressable key={i} onPress={() => Linking.openURL(s.url)} accessibilityRole="link" style={({ focused }) => [pointer, focused && focus]}>
            <Text style={st.link}>{(profile.sources.length > 1 ? `[${i + 1}] ` : "") + s.label}{s.checkedOn ? ` (checked ${s.checkedOn})` : ""}</Text>
          </Pressable>
        ))}
        <Text style={st.note}>
          Profile version {profile.version || "-"}{profile.revision ? `, revision ${profile.revision}` : ""}, last checked {profile.lastChecked || "-"}
          {profile.verifiedAt && !Number.isNaN(Date.parse(profile.verifiedAt)) ? `, reviewed by FWF on ${new Date(profile.verifiedAt).toLocaleDateString()}` : ""}.
        </Text>

        <View style={st.startBox}>
          <Pressable
            onPress={() => setAgreed((a) => !a)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agreed }}
            style={({ focused }) => [st.check, pointer, focused && focus]}
          >
            <Ionicons name={agreed ? "checkbox" : "square-outline"} size={24} color={agreed ? X.accent : X.sub} />
            <Text style={st.checkText}>I have read and understood the examination instructions.</Text>
          </Pressable>
          {Platform.OS === "web" && (
            <Pressable
              onPress={() => setFullscreen((f) => !f)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: fullscreen }}
              style={({ focused }) => [st.check, pointer, focused && focus]}
            >
              <Ionicons name={fullscreen ? "checkbox" : "square-outline"} size={22} color={fullscreen ? X.accent : X.sub} />
              <Text style={[st.checkText, { fontSize: 14 }]}>Open the exam in full screen</Text>
            </Pressable>
          )}
          {!!error && (
            <View style={st.errBox}>
              <Text style={st.errText}>{error}</Text>
              {!!activeId && (
                <Btn kind="primary" small label="Resume my exam" onPress={() => router.replace({ pathname: "/exam-room", params: { session: activeId } })} style={{ marginTop: 8, alignSelf: "flex-start" }} />
              )}
            </View>
          )}
          <Btn
            kind="good"
            label={starting ? "Starting…" : "Start Examination"}
            icon="play"
            onPress={start}
            disabled={!agreed || starting || !!plan?.error}
            style={{ alignSelf: narrow ? "stretch" : "flex-start", height: 48, paddingHorizontal: 28 }}
          />
        </View>
      </ScrollView>
    </View>
  );
}

function Fact({ label, value }) {
  return (
    <View style={st.card}>
      <Text style={st.cardKey}>{label}</Text>
      <Text style={st.cardVal}>{value}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: X.bg, padding: 24 },
  top: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: X.head, paddingHorizontal: 16, paddingVertical: 14 },
  topTitle: { fontFamily: Fonts.bold, fontSize: 17, color: "#FFFFFF", flex: 1 },
  page: { padding: 20, paddingBottom: 48, maxWidth: 880, width: "100%", alignSelf: "center" },
  kicker: { fontFamily: Fonts.medium, fontSize: 12, color: X.sub, textTransform: "uppercase", letterSpacing: 0.6 },
  h1: { fontFamily: Fonts.bold, fontSize: 24, color: X.ink, marginTop: 4 },
  variant: { fontFamily: Fonts.semiBold, fontSize: 15, color: X.accent, marginTop: 4 },
  h2: { fontFamily: Fonts.bold, fontSize: 17, color: X.ink, marginTop: 26, marginBottom: 10 },
  p: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: X.ink, flex: 1 },
  note: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 18, color: X.sub, marginTop: 8 },
  cards: { flexDirection: "row", gap: 10, marginTop: 18 },
  card: { flex: 1, backgroundColor: X.panel, borderWidth: 1, borderColor: X.line, borderRadius: 8, padding: 12 },
  cardKey: { fontFamily: Fonts.regular, fontSize: 12, color: X.sub },
  cardVal: { fontFamily: Fonts.bold, fontSize: 16, color: X.ink, marginTop: 2 },
  table: { borderWidth: 1, borderColor: X.line, borderRadius: 8, overflow: "hidden", backgroundColor: X.panel },
  tr: { flexDirection: "row", borderTopWidth: 1, borderTopColor: X.line },
  th: { borderTopWidth: 0, backgroundColor: "#EEF2F5" },
  td: { flex: 1, padding: 10, fontFamily: Fonts.medium, fontSize: 13, color: X.ink },
  tdSub: { fontFamily: Fonts.regular, fontSize: 11, color: X.sub },
  factRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  badge: { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, minWidth: 78, alignItems: "center" },
  bOk: { backgroundColor: X.okSoft, borderColor: X.ok },
  bInfo: { backgroundColor: X.accentSoft, borderColor: X.accent },
  bWarn: { backgroundColor: X.warnSoft, borderColor: X.warn },
  badgeText: { fontFamily: Fonts.semiBold, fontSize: 11 },
  factText: { flex: 1, fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, color: X.ink },
  li: { flexDirection: "row", gap: 8, marginBottom: 6 },
  liDot: { fontFamily: Fonts.semiBold, fontSize: 14, color: X.sub, width: 20 },
  warnBox: { backgroundColor: X.warnSoft, borderWidth: 1, borderColor: "#F5CBA7", borderRadius: 8, padding: 14, gap: 6 },
  warnText: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, color: X.ink },
  link: { fontFamily: Fonts.medium, fontSize: 14, color: X.accent, textDecorationLine: "underline", marginBottom: 6 },
  startBox: { marginTop: 28, padding: 16, backgroundColor: X.panel, borderWidth: 1, borderColor: X.line, borderRadius: 8, gap: 12 },
  check: { flexDirection: "row", alignItems: "center", gap: 10 },
  checkText: { fontFamily: Fonts.semiBold, fontSize: 15, color: X.ink, flex: 1 },
  errBox: { backgroundColor: X.dangerSoft, borderRadius: 6, padding: 10 },
  errText: { fontFamily: Fonts.medium, fontSize: 13, color: X.danger },
});
