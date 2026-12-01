import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, ScrollView, Pressable, Modal, ActivityIndicator, Platform, StyleSheet, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { collection, getDocs, query, where, limit, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/config";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { logTest, subjectBreakdown } from "../../utils/activityLog";
import { EXAMS, SIZES, availability, buildPaper, totalMinutes } from "../../utils/testExams";
import { shadowSm, webPress, focusRing } from "../../components/ui/Cards";

const STATUS = {
  new: { bg: Colors.track, fg: Colors.textSecondary, bd: Colors.border },
  unanswered: { bg: Colors.error + "22", fg: Colors.error, bd: Colors.error + "66" },
  answered: { bg: Colors.success, fg: "#FFFFFF", bd: Colors.success },
  marked: { bg: "#8B5CF6", fg: "#FFFFFF", bd: "#8B5CF6" },
  markedAnswered: { bg: "#8B5CF6", fg: "#FFFFFF", bd: "#8B5CF6" },
};

function clock(total) {
  const p = (n) => String(n).padStart(2, "0");
  return p(Math.floor(total / 3600)) + ":" + p(Math.floor((total % 3600) / 60)) + ":" + p(total % 60);
}

function hasAnswer(answers, id) {
  return answers[id] !== undefined && answers[id] !== null;
}

function statusOf(q, answers, marked, visited) {
  const a = hasAnswer(answers, q.id);
  if (marked[q.id] && a) return "markedAnswered";
  if (marked[q.id]) return "marked";
  if (a) return "answered";
  if (visited[q.id]) return "unanswered";
  return "new";
}

function tally(qs, answers, marked, visited) {
  const c = { answered: 0, unanswered: 0, fresh: 0, marked: 0 };
  qs.forEach((q) => {
    if (hasAnswer(answers, q.id)) c.answered += 1;
    else if (visited[q.id]) c.unanswered += 1;
    else c.fresh += 1;
    if (marked[q.id]) c.marked += 1;
  });
  return c;
}

function Palette({ paper, answers, marked, visited, index, onPick }) {
  const c = tally(paper.questions, answers, marked, visited);
  const legend = [
    { st: "answered", label: "Answered", n: c.answered },
    { st: "unanswered", label: "Not answered", n: c.unanswered },
    { st: "new", label: "Not visited", n: c.fresh },
    { st: "marked", label: "Marked for review", n: c.marked },
  ];
  return (
    <View>
      <View style={s.legend}>
        {legend.map((l) => (
          <View key={l.st} style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: STATUS[l.st].bg, borderColor: STATUS[l.st].bd }]} />
            <Text style={s.legendText}>{l.label} ({l.n})</Text>
          </View>
        ))}
      </View>
      {paper.sections.map((sec) => (
        sec.questions.length === 0 ? null : (
          <View key={sec.key} style={{ marginTop: 12 }}>
            <Text style={s.palSec}>{sec.name}</Text>
            <View style={s.palGrid}>
              {sec.questions.map((q) => {
                const st = statusOf(q, answers, marked, visited);
                const cur = q.n === index;
                return (
                  <Pressable
                    key={q.id}
                    onPress={() => onPick(q.n)}
                    accessibilityRole="button"
                    accessibilityLabel={"Question " + (q.n + 1) + ", " + st}
                    style={({ focused }) => [s.cell, { backgroundColor: STATUS[st].bg, borderColor: cur ? Colors.orange : STATUS[st].bd }, cur && { borderWidth: 2 }, focused && focusRing, webPress]}
                  >
                    <Text style={[s.cellText, { color: STATUS[st].fg }]}>{q.n + 1}</Text>
                    {st === "markedAnswered" && <View style={s.cellDot} />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        )
      ))}
    </View>
  );
}

function Btn({ label, onPress, kind, icon, disabled, small }) {
  const primary = kind === "primary";
  const danger = kind === "danger";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ hovered, focused }) => [
        s.btn, small && { height: 38, paddingHorizontal: 12 },
        primary && { backgroundColor: Colors.orange, borderColor: Colors.orange },
        danger && { backgroundColor: Colors.error, borderColor: Colors.error },
        !primary && !danger && hovered && { backgroundColor: Colors.hover },
        primary && hovered && { backgroundColor: Colors.orangeDark },
        disabled && { opacity: 0.4 },
        focused && focusRing, webPress,
      ]}
    >
      {!!icon && <Ionicons name={icon} size={16} color={primary || danger ? "#FFFFFF" : Colors.textPrimary} />}
      <Text style={[s.btnText, (primary || danger) && { color: "#FFFFFF" }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

function Sheet({ visible, onClose, title, children }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet}>
          <View style={s.sheetHead}>
            <Text style={s.sheetTitle}>{title}</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={({ focused }) => [focused && focusRing, webPress]}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default function MockTestsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const pad = width < 600 ? 14 : 20;

  const [phase, setPhase] = useState("list");
  const [exam, setExam] = useState(null);
  const [sizeId, setSizeId] = useState("full");
  const [pool, setPool] = useState([]);
  const [loadingPool, setLoadingPool] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [paper, setPaper] = useState(null);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [visited, setVisited] = useState({});
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [result, setResult] = useState(null);
  const [saveError, setSaveError] = useState("");
  const [filter, setFilter] = useState("all");

  const answersRef = useRef({});
  const paperRef = useRef(null);
  const examRef = useRef(null);
  const deadlineRef = useRef(0);
  const doneRef = useRef(false);
  const finishRef = useRef(null);
  answersRef.current = answers;
  paperRef.current = paper;
  examRef.current = exam;

  const ratio = exam && exam.sizes ? (SIZES.find((x) => x.id === sizeId) || SIZES[0]).ratio : 1;
  const avail = useMemo(() => (exam ? availability(exam, pool, ratio) : []), [exam, pool, ratio]);
  const plannedTotal = avail.reduce((a, x) => a + Math.min(x.wanted, x.have), 0);
  const wantedTotal = avail.reduce((a, x) => a + x.wanted, 0);

  const candidate = (user && (user.displayName || user.email)) || "Candidate";

  // Hide the app navigation while a test is running
  useEffect(() => {
    navigation.setOptions({ tabBarStyle: { display: phase === "test" ? "none" : "flex" } });
    return () => navigation.setOptions({ tabBarStyle: { display: "flex" } });
  }, [phase, navigation]);

  // Warn before the browser tab is closed during a test
  useEffect(() => {
    if (Platform.OS !== "web" || phase !== "test") return undefined;
    const h = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [phase]);

  // Clock based on a fixed finish time, so it stays correct even if the tab is throttled
  useEffect(() => {
    if (phase !== "test") return undefined;
    const t = setInterval(() => {
      const left = Math.max(0, Math.round((deadlineRef.current - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0 && finishRef.current) finishRef.current(true);
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  async function openExam(e) {
    setExam(e); setSizeId("full"); setAgreed(false); setLoadError(""); setPool([]);
    setPhase("intro"); setLoadingPool(true);
    try {
      const all = [];
      for (const cat of e.categories) {
        const snap = await getDocs(query(collection(db, "mcqs"), where("category", "==", cat), limit(600)));
        snap.docs.forEach((d) => all.push({ id: d.id, ...d.data(), _cat: cat }));
      }
      setPool(all);
    } catch (err) {
      console.log("Load questions error:", err);
      setLoadError("Could not load questions. Check your connection and try again.");
    } finally {
      setLoadingPool(false);
    }
  }

  function start() {
    const p = buildPaper(exam, pool, ratio);
    if (!p.questions.length) return;
    const mins = totalMinutes(exam, p.questions.length);
    paperRef.current = p;
    setPaper(p); setAnswers({}); setMarked({}); setVisited({ [p.questions[0].id]: true });
    setIndex(0); setResult(null); setSaveError(""); setFilter("all");
    doneRef.current = false;
    deadlineRef.current = Date.now() + mins * 60000;
    setRemaining(mins * 60);
    setPhase("test");
  }

  async function finish(auto) {
    if (doneRef.current) return;
    doneRef.current = true;
    setSubmitOpen(false); setPaletteOpen(false); setLeaveOpen(false);
    const p = paperRef.current;
    const ans = answersRef.current;
    const e = examRef.current;
    const qs = p.questions;
    let correct = 0; let wrong = 0; let skipped = 0;
    const secStats = p.sections.map((sec) => ({ name: sec.name, total: sec.questions.length, correct: 0, wrong: 0, skipped: 0 }));
    qs.forEach((q) => {
      const a = ans[q.id];
      const st = secStats[q.sectionIndex];
      if (a === undefined || a === null) { skipped += 1; st.skipped += 1; }
      else if (a === q.correctAnswer) { correct += 1; st.correct += 1; }
      else { wrong += 1; st.wrong += 1; }
    });
    const marks = correct - wrong * (e.negative || 0);
    const score = Math.max(0, Math.round((marks / qs.length) * 100));
    const data = {
      examName: e.name, total: qs.length, correct, wrong, skipped, score,
      marks: Math.round(marks * 100) / 100, auto: !!auto, date: new Date().toLocaleDateString(),
      sections: secStats, subjects: subjectBreakdown(qs, ans),
    };
    setResult(data);
    setPhase("result");
    if (user) {
      try {
        await addDoc(collection(db, "testResults"), { ...data, userId: user.uid, createdAt: serverTimestamp() });
        logTest(user.uid, qs, ans);
      } catch (err) {
        console.log("Save result error:", err);
        setSaveError("Your result could not be saved to your account.");
      }
    }
  }
  finishRef.current = finish;

  function go(i) {
    const qs = paper.questions;
    const n = Math.max(0, Math.min(qs.length - 1, i));
    setIndex(n);
    setVisited((v) => ({ ...v, [qs[n].id]: true }));
    setPaletteOpen(false);
  }
  const choose = (q, i) => setAnswers((a) => ({ ...a, [q.id]: i }));
  const clearAnswer = (q) => setAnswers((a) => { const n = { ...a }; delete n[q.id]; return n; });
  const toggleMark = (q) => setMarked((m) => ({ ...m, [q.id]: !m[q.id] }));

  function backToList() {
    setPhase("list"); setPaper(null); setResult(null); setExam(null); setPool([]);
  }

  // ---------------------------------------------------------------- list
  if (phase === "list") {
    const featured = EXAMS.filter((e) => e.badge === "NET");
    const others = EXAMS.filter((e) => e.badge !== "NET");
    return (
      <ScrollView style={{ flex: 1, backgroundColor: Colors.background }} contentContainerStyle={{ padding: pad, paddingTop: insets.top + pad, paddingBottom: 32, maxWidth: 900, width: "100%", alignSelf: "center" }}>
        <Text style={s.h1} accessibilityRole="header">Mock tests</Text>
        <Text style={s.sub}>Practice in a computer-based test layout with a question palette, mark for review and a running clock.</Text>

        <Text style={s.h2}>NUST NET practice</Text>
        {featured.map((e) => (
          <Pressable key={e.id} onPress={() => openExam(e)} accessibilityRole="button" accessibilityLabel={e.name} style={({ hovered, focused }) => [s.examCard, shadowSm, hovered && { backgroundColor: Colors.hover }, focused && focusRing, webPress]}>
            <View style={[s.examBadge, { backgroundColor: e.color }]}><Text style={s.examBadgeText}>{e.badge}</Text></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.examName} numberOfLines={2}>{e.name}</Text>
              {e.facts.map((f) => <Text key={f} style={s.examFact}>{f}</Text>)}
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
          </Pressable>
        ))}
        <Text style={s.disclaimer}>Independent practice, not made by NUST. The layout is NET-style and is not NUST's official test software.</Text>

        <Text style={s.h2}>Other exams</Text>
        <View style={s.grid}>
          {others.map((e) => (
            <Pressable key={e.id} onPress={() => openExam(e)} accessibilityRole="button" accessibilityLabel={e.name} style={({ hovered, focused }) => [s.smallCard, shadowSm, hovered && { backgroundColor: Colors.hover }, focused && focusRing, webPress]}>
              <View style={[s.examBadge, { backgroundColor: e.color }]}><Text style={s.examBadgeText} numberOfLines={1}>{e.badge}</Text></View>
              <Text style={s.smallName} numberOfLines={1}>{e.name}</Text>
              <Text style={s.examFact} numberOfLines={1}>{e.facts[0]}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => router.push("/results")} accessibilityRole="button" style={({ focused }) => [{ marginTop: 18 }, focused && focusRing, webPress]}>
          <Text style={s.link}>View my past results</Text>
        </Pressable>
      </ScrollView>
    );
  }

  // --------------------------------------------------------------- intro
  if (phase === "intro" && exam) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: Colors.background }} contentContainerStyle={{ padding: pad, paddingTop: insets.top + pad, paddingBottom: 40, maxWidth: 760, width: "100%", alignSelf: "center" }}>
        <Pressable onPress={backToList} accessibilityRole="button" accessibilityLabel="Back to exams" style={({ focused }) => [{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 }, focused && focusRing, webPress]}>
          <Ionicons name="arrow-back" size={18} color={Colors.textSecondary} />
          <Text style={s.link}>All exams</Text>
        </Pressable>
        <Text style={s.h1} accessibilityRole="header">{exam.name}</Text>
        <Text style={s.sub}>Read the instructions, then begin. Once you begin, the clock starts.</Text>

        {loadingPool ? (
          <ActivityIndicator color={Colors.orange} style={{ marginTop: 30 }} />
        ) : !!loadError ? (
          <View style={[s.panel, shadowSm]}>
            <Text style={s.errorText}>{loadError}</Text>
            <View style={{ marginTop: 10 }}><Btn label="Try again" onPress={() => openExam(exam)} icon="refresh" /></View>
          </View>
        ) : (
          <>
            {exam.sizes && (
              <View style={[s.panel, shadowSm]}>
                <Text style={s.panelTitle}>Test length</Text>
                <View style={s.chips}>
                  {SIZES.map((z) => (
                    <Pressable key={z.id} onPress={() => setSizeId(z.id)} accessibilityRole="button" accessibilityState={{ selected: sizeId === z.id }} style={({ focused }) => [s.chip, sizeId === z.id && s.chipOn, focused && focusRing, webPress]}>
                      <Text style={[s.chipText, sizeId === z.id && { color: "#FFFFFF" }]}>{z.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            <View style={[s.panel, shadowSm]}>
              <Text style={s.panelTitle}>Test details</Text>
              <View style={s.statRow}>
                <View style={s.statBox}><Text style={s.statNum}>{plannedTotal}</Text><Text style={s.statLbl}>Questions</Text></View>
                <View style={s.statBox}><Text style={s.statNum}>{plannedTotal ? totalMinutes(exam, plannedTotal) : 0}</Text><Text style={s.statLbl}>Minutes</Text></View>
                <View style={s.statBox}><Text style={s.statNum}>{exam.negative ? "-" + exam.negative : "None"}</Text><Text style={s.statLbl}>Negative marking</Text></View>
              </View>
              {avail.map((a) => (
                <View key={a.name} style={s.availRow}>
                  <Text style={s.availName}>{a.name}</Text>
                  <Text style={[s.availVal, a.have < a.wanted && { color: Colors.warning }]}>{Math.min(a.have, a.wanted)} of {a.wanted} questions</Text>
                </View>
              ))}
              {plannedTotal < wantedTotal && plannedTotal > 0 && (
                <Text style={s.warn}>The question bank has fewer questions than the real format, so this test is shorter and its time is reduced to match.</Text>
              )}
              {plannedTotal === 0 && (
                <Text style={s.warn}>No usable questions were found for this exam yet. Questions need a matching category and subject. Ask the FWF team to add them.</Text>
              )}
              {!!exam.note && <Text style={s.noteText}>{exam.note}</Text>}
            </View>

            <View style={[s.panel, shadowSm]}>
              <Text style={s.panelTitle}>Instructions</Text>
              {[
                "Each question has one correct answer. Tap an option to select it. Clear response removes it.",
                "The palette lists every question. Green is answered, red is visited but not answered, grey is not visited, purple is marked for review.",
                "Mark for review is a reminder for you. A marked question that has an answer is still counted when you submit.",
                "Use Previous and Next, the section tabs or the palette to move between questions.",
                "The test submits itself when the time ends. You can also submit early from the top bar.",
                "Leaving the test discards your answers.",
              ].map((t, i) => (
                <View key={i} style={s.ins}>
                  <Text style={s.insNum}>{i + 1}</Text>
                  <Text style={s.insText}>{t}</Text>
                </View>
              ))}
              <Pressable onPress={() => setAgreed(!agreed)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} style={({ focused }) => [s.agree, focused && focusRing, webPress]}>
                <Ionicons name={agreed ? "checkbox" : "square-outline"} size={22} color={agreed ? Colors.orange : Colors.textMuted} />
                <Text style={s.agreeText}>I have read and understood the instructions.</Text>
              </Pressable>
              <Btn label="Begin test" kind="primary" icon="play" onPress={start} disabled={!agreed || plannedTotal === 0} />
            </View>
            <Text style={s.disclaimer}>Format details come from publicly reported figures and may change. Check ugadmissions.nust.edu.pk for the current official format.</Text>
          </>
        )}
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------- test
  if (phase === "test" && paper) {
    const q = paper.questions[index];
    const c = tally(paper.questions, answers, marked, visited);
    const lowClock = remaining <= 60 ? Colors.error : remaining <= 600 ? Colors.orange : "rgba(255,255,255,0.16)";
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <View style={[s.top, { paddingTop: insets.top + 10 }]}>
          <Pressable onPress={() => setLeaveOpen(true)} accessibilityRole="button" accessibilityLabel="Leave test" style={({ focused }) => [s.topIcon, focused && focusRing, webPress]}>
            <Ionicons name="close" size={20} color="#FFFFFF" />
          </Pressable>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.topTitle} numberOfLines={1}>{exam.name}</Text>
            <Text style={s.topSub} numberOfLines={1}>Candidate: {candidate}</Text>
          </View>
          <View style={[s.clock, { backgroundColor: lowClock }]} accessibilityLabel={"Time left " + clock(remaining)}>
            <Ionicons name="time-outline" size={16} color="#FFFFFF" />
            <Text style={s.clockText}>{clock(remaining)}</Text>
          </View>
          {!wide && (
            <Pressable onPress={() => setPaletteOpen(true)} accessibilityRole="button" accessibilityLabel="Open question palette" style={({ focused }) => [s.topIcon, focused && focusRing, webPress]}>
              <Ionicons name="grid" size={18} color="#FFFFFF" />
            </Pressable>
          )}
          <Pressable onPress={() => setSubmitOpen(true)} accessibilityRole="button" accessibilityLabel="Submit test" style={({ hovered, focused }) => [s.submit, hovered && { backgroundColor: Colors.orangeDark }, focused && focusRing, webPress]}>
            <Text style={s.submitText}>Submit</Text>
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabsBar} contentContainerStyle={{ paddingHorizontal: 12, gap: 8, alignItems: "center" }}>
          {paper.sections.map((sec, si) => {
            const first = paper.questions.findIndex((x) => x.sectionIndex === si);
            const active = q.sectionIndex === si;
            const done = sec.questions.filter((x) => hasAnswer(answers, x.id)).length;
            return (
              <Pressable key={sec.key} disabled={first < 0} onPress={() => go(first)} accessibilityRole="tab" accessibilityState={{ selected: active }} style={({ focused }) => [s.secTab, active && s.secTabOn, first < 0 && { opacity: 0.4 }, focused && focusRing, webPress]}>
                <Text style={[s.secTabText, active && { color: "#FFFFFF" }]} numberOfLines={1}>{sec.name} ({done}/{sec.questions.length})</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ flex: 1, flexDirection: wide ? "row" : "column" }}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: pad, paddingBottom: 24 }}>
            <View style={[s.qCard, shadowSm]}>
              <View style={s.qHead}>
                <Text style={s.qNum}>Question {index + 1} of {paper.questions.length}</Text>
                <Text style={s.qSec}>{paper.sections[q.sectionIndex].name}</Text>
              </View>
              <Text style={s.qText} selectable>{q.question}</Text>
              <View style={{ gap: 10, marginTop: 16 }}>
                {q.options.map((opt, i) => {
                  const picked = answers[q.id] === i;
                  const letter = String.fromCharCode(65 + i);
                  return (
                    <Pressable
                      key={i}
                      onPress={() => choose(q, i)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: picked }}
                      accessibilityLabel={"Option " + letter + ": " + opt}
                      style={({ hovered, focused }) => [s.opt, picked && s.optOn, !picked && hovered && { backgroundColor: Colors.hover }, focused && focusRing, webPress]}
                    >
                      <View style={[s.optLetter, picked && s.optLetterOn]}>
                        <Text style={[s.optLetterText, picked && { color: "#FFFFFF" }]}>{letter}</Text>
                      </View>
                      <Text style={s.optText}>{String(opt)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          {wide && (
            <ScrollView style={s.side} contentContainerStyle={{ padding: 16 }}>
              <View style={s.cand}>
                <View style={s.candAvatar}><Text style={s.candAvatarText}>{candidate[0].toUpperCase()}</Text></View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.candName} numberOfLines={1}>{candidate}</Text>
                  <Text style={s.candSub}>{c.answered} of {paper.questions.length} answered</Text>
                </View>
              </View>
              <Palette paper={paper} answers={answers} marked={marked} visited={visited} index={index} onPick={go} />
            </ScrollView>
          )}
        </View>

        <View style={[s.foot, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <Btn small label="Previous" icon="chevron-back" onPress={() => go(index - 1)} disabled={index === 0} />
          <Btn small label={marked[q.id] ? "Unmark" : (wide ? "Mark for review" : "Mark")} icon="flag-outline" onPress={() => toggleMark(q)} />
          <Btn small label="Clear" icon="backspace-outline" onPress={() => clearAnswer(q)} disabled={!hasAnswer(answers, q.id)} />
          <View style={{ flex: 1 }} />
          {index < paper.questions.length - 1
            ? <Btn small kind="primary" label="Next" icon="chevron-forward" onPress={() => go(index + 1)} />
            : <Btn small kind="primary" label="Review and submit" onPress={() => setSubmitOpen(true)} />}
        </View>

        <Sheet visible={paletteOpen} onClose={() => setPaletteOpen(false)} title="Question palette">
          <Palette paper={paper} answers={answers} marked={marked} visited={visited} index={index} onPick={go} />
        </Sheet>

        <Sheet visible={submitOpen} onClose={() => setSubmitOpen(false)} title="Submit test?">
          <Text style={s.sheetText}>Time left: {clock(remaining)}. You cannot change your answers after submitting.</Text>
          <View style={s.tbl}>
            <View style={s.tr}>
              {["Section", "Total", "Answered", "Not answered", "Marked"].map((h, i) => <Text key={h} style={[s.th, i === 0 && { flex: 1.6, textAlign: "left" }]}>{h}</Text>)}
            </View>
            {paper.sections.map((sec) => {
              const t = tally(sec.questions, answers, marked, visited);
              const notAns = sec.questions.length - t.answered;
              return (
                <View key={sec.key} style={s.tr}>
                  <Text style={[s.td, { flex: 1.6, textAlign: "left" }]} numberOfLines={1}>{sec.name}</Text>
                  <Text style={s.td}>{sec.questions.length}</Text>
                  <Text style={s.td}>{t.answered}</Text>
                  <Text style={s.td}>{notAns}</Text>
                  <Text style={s.td}>{t.marked}</Text>
                </View>
              );
            })}
          </View>
          {c.marked > 0 && <Text style={s.warn}>{c.marked} question(s) are still marked for review.</Text>}
          {paper.questions.length - c.answered > 0 && <Text style={s.warn}>{paper.questions.length - c.answered} question(s) have no answer yet.</Text>}
          <View style={{ flexDirection: "row", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
            <Btn label="Back to test" onPress={() => setSubmitOpen(false)} />
            <Btn label="Submit test" kind="primary" icon="checkmark" onPress={() => finish(false)} />
          </View>
        </Sheet>

        <Sheet visible={leaveOpen} onClose={() => setLeaveOpen(false)} title="Leave this test?">
          <Text style={s.sheetText}>Your answers will be discarded and nothing will be saved.</Text>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
            <Btn label="Keep going" onPress={() => setLeaveOpen(false)} />
            <Btn label="Leave test" kind="danger" onPress={() => { doneRef.current = true; setLeaveOpen(false); backToList(); }} />
          </View>
        </Sheet>
      </View>
    );
  }

  // -------------------------------------------------------------- result
  if (phase === "result" && result && paper) {
    const tone = result.score >= 70 ? Colors.success : result.score >= 50 ? Colors.orange : Colors.error;
    const review = paper.questions.filter((q) => {
      const a = answers[q.id];
      const st = a === undefined || a === null ? "skipped" : a === q.correctAnswer ? "correct" : "wrong";
      return filter === "all" || filter === st;
    });
    return (
      <ScrollView style={{ flex: 1, backgroundColor: Colors.background }} contentContainerStyle={{ padding: pad, paddingTop: insets.top + pad, paddingBottom: 40, maxWidth: 860, width: "100%", alignSelf: "center" }}>
        <View style={[s.hero, { backgroundColor: tone }]}>
          <Text style={s.heroKicker}>{result.examName}{result.auto ? "  |  time ended" : ""}</Text>
          <Text style={s.heroScore}>{result.score}%</Text>
          <Text style={s.heroSub}>{result.correct} correct out of {result.total}</Text>
        </View>
        {!!saveError && <Text style={s.errorText}>{saveError}</Text>}

        <View style={s.statRow}>
          <View style={[s.statBox, shadowSm]}><Text style={[s.statNum, { color: Colors.success }]}>{result.correct}</Text><Text style={s.statLbl}>Correct</Text></View>
          <View style={[s.statBox, shadowSm]}><Text style={[s.statNum, { color: Colors.error }]}>{result.wrong}</Text><Text style={s.statLbl}>Wrong</Text></View>
          <View style={[s.statBox, shadowSm]}><Text style={[s.statNum, { color: Colors.warning }]}>{result.skipped}</Text><Text style={s.statLbl}>Skipped</Text></View>
        </View>

        <View style={[s.panel, shadowSm]}>
          <Text style={s.panelTitle}>By section</Text>
          <View style={s.tr}>
            {["Section", "Correct", "Wrong", "Skipped"].map((h, i) => <Text key={h} style={[s.th, i === 0 && { flex: 1.6, textAlign: "left" }]}>{h}</Text>)}
          </View>
          {result.sections.map((sec) => (
            <View key={sec.name} style={s.tr}>
              <Text style={[s.td, { flex: 1.6, textAlign: "left" }]} numberOfLines={1}>{sec.name}</Text>
              <Text style={s.td}>{sec.correct} / {sec.total}</Text>
              <Text style={s.td}>{sec.wrong}</Text>
              <Text style={s.td}>{sec.skipped}</Text>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: "row", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
          <Btn label="Take another test" kind="primary" icon="refresh" onPress={backToList} />
          <Btn label="My results" onPress={() => router.push("/results")} />
        </View>

        <Text style={[s.h2, { marginTop: 24 }]}>Review answers</Text>
        <View style={s.chips}>
          {[{ id: "all", label: "All" }, { id: "wrong", label: "Wrong" }, { id: "skipped", label: "Skipped" }, { id: "correct", label: "Correct" }].map((f) => (
            <Pressable key={f.id} onPress={() => setFilter(f.id)} accessibilityRole="button" accessibilityState={{ selected: filter === f.id }} style={({ focused }) => [s.chip, filter === f.id && s.chipOn, focused && focusRing, webPress]}>
              <Text style={[s.chipText, filter === f.id && { color: "#FFFFFF" }]}>{f.label}</Text>
            </Pressable>
          ))}
        </View>
        {review.length === 0 && <Text style={s.sub}>Nothing to show for this filter.</Text>}
        {review.map((q) => {
          const a = answers[q.id];
          const none = a === undefined || a === null;
          const ok = !none && a === q.correctAnswer;
          const col = none ? Colors.warning : ok ? Colors.success : Colors.error;
          return (
            <View key={q.id} style={[s.rev, shadowSm, { borderLeftColor: col }]}>
              <Text style={s.revMeta}>Q{q.n + 1}  |  {paper.sections[q.sectionIndex].name}</Text>
              <Text style={s.revQ}>{q.question}</Text>
              <Text style={[s.revA, { color: col }]}>{none ? "You did not answer this question." : "Your answer: " + String(q.options[a])}</Text>
              {!ok && <Text style={[s.revA, { color: Colors.success }]}>Correct answer: {String(q.options[q.correctAnswer])}</Text>}
              {!!q.explanation && <Text style={s.revExp}>{q.explanation}</Text>}
            </View>
          );
        })}
      </ScrollView>
    );
  }

  return null;
}

const s = StyleSheet.create({
  h1: { fontFamily: Fonts.headingBold, fontSize: 26, color: Colors.textPrimary },
  h2: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary, marginTop: 22, marginBottom: 10 },
  sub: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, marginTop: 4, lineHeight: 20 },
  link: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.orange },
  disclaimer: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 8, lineHeight: 16 },
  errorText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.error, marginTop: 10 },
  examCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: Colors.white, borderRadius: 18, borderWidth: 1, borderColor: Colors.border, padding: 14, marginBottom: 10 },
  examBadge: { minWidth: 52, height: 40, paddingHorizontal: 8, borderRadius: 12, alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
  examBadgeText: { fontFamily: Fonts.headingBold, fontSize: 13, color: "#FFFFFF" },
  examName: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary },
  examFact: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  smallCard: { flexGrow: 1, flexBasis: 150, backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 12, gap: 6 },
  smallName: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  panel: { backgroundColor: Colors.white, borderRadius: 18, borderWidth: 1, borderColor: Colors.border, padding: 16, marginTop: 14 },
  panelTitle: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  chip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 999, paddingHorizontal: 14, height: 36, alignItems: "center", justifyContent: "center", backgroundColor: Colors.white },
  chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary },
  statRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  statBox: { flex: 1, backgroundColor: Colors.background, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 12, alignItems: "center" },
  statNum: { fontFamily: Fonts.headingBold, fontSize: 22, color: Colors.textPrimary },
  statLbl: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary, marginTop: 2, textAlign: "center" },
  availRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border },
  availName: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  availVal: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary },
  warn: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.warning, marginTop: 10, lineHeight: 17 },
  noteText: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 10, lineHeight: 17 },
  ins: { flexDirection: "row", gap: 10, marginBottom: 8 },
  insNum: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.orange, width: 18 },
  insText: { flex: 1, fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  agree: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 14 },
  agreeText: { flex: 1, fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, height: 44, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  btnText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary },
  top: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: Colors.primary, paddingHorizontal: 12, paddingBottom: 10 },
  topIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center" },
  topTitle: { fontFamily: Fonts.heading, fontSize: 14, color: "#FFFFFF" },
  topSub: { fontFamily: Fonts.regular, fontSize: 11, color: "rgba(255,255,255,0.75)" },
  clock: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 10, paddingHorizontal: 10, height: 36 },
  clockText: { fontFamily: Fonts.headingBold, fontSize: 15, color: "#FFFFFF" },
  submit: { backgroundColor: Colors.orange, borderRadius: 10, paddingHorizontal: 14, height: 36, alignItems: "center", justifyContent: "center" },
  submitText: { fontFamily: Fonts.semiBold, fontSize: 13, color: "#FFFFFF" },
  tabsBar: { flexGrow: 0, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingVertical: 8 },
  secTab: { borderWidth: 1, borderColor: Colors.border, borderRadius: 999, paddingHorizontal: 14, height: 34, alignItems: "center", justifyContent: "center" },
  secTabOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  secTabText: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSecondary },
  qCard: { backgroundColor: Colors.white, borderRadius: 18, borderWidth: 1, borderColor: Colors.border, padding: 18 },
  qHead: { flexDirection: "row", justifyContent: "space-between", gap: 8, marginBottom: 12, flexWrap: "wrap" },
  qNum: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.orange },
  qSec: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSecondary },
  qText: { fontFamily: Fonts.medium, fontSize: 17, lineHeight: 26, color: Colors.textPrimary },
  opt: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1.5, borderColor: Colors.border, borderRadius: 14, padding: 12, backgroundColor: Colors.white },
  optOn: { borderColor: Colors.orange, backgroundColor: Colors.cream },
  optLetter: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  optLetterOn: { backgroundColor: Colors.orange, borderColor: Colors.orange },
  optLetterText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textSecondary },
  optText: { flex: 1, fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22, color: Colors.textPrimary },
  side: { width: 300, flexGrow: 0, borderLeftWidth: 1, borderLeftColor: Colors.border, backgroundColor: Colors.white },
  cand: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: Colors.border },
  candAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  candAvatarText: { fontFamily: Fonts.heading, fontSize: 16, color: "#FFFFFF" },
  candName: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary },
  candSub: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 14, height: 14, borderRadius: 4, borderWidth: 1 },
  legendText: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary },
  palSec: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.textPrimary, marginBottom: 8 },
  palGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  cell: { width: 38, height: 38, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  cellText: { fontFamily: Fonts.semiBold, fontSize: 12 },
  cellDot: { position: "absolute", right: 3, bottom: 3, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.success, borderWidth: 1, borderColor: "#FFFFFF" },
  foot: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap", paddingHorizontal: 12, paddingTop: 10, backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.border },
  backdrop: { flex: 1, backgroundColor: "rgba(8,20,26,0.55)", alignItems: "center", justifyContent: "center", padding: 16 },
  sheet: { width: "100%", maxWidth: 520, maxHeight: "88%", backgroundColor: Colors.white, borderRadius: 22, padding: 18 },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  sheetTitle: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  sheetText: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  tbl: { marginTop: 12, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, overflow: "hidden" },
  tr: { flexDirection: "row", paddingVertical: 9, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: Colors.border },
  th: { flex: 1, fontFamily: Fonts.semiBold, fontSize: 11, color: Colors.textSecondary, textAlign: "center" },
  td: { flex: 1, fontFamily: Fonts.medium, fontSize: 12, color: Colors.textPrimary, textAlign: "center" },
  hero: { borderRadius: 22, padding: 22, alignItems: "center" },
  heroKicker: { fontFamily: Fonts.medium, fontSize: 13, color: "rgba(255,255,255,0.9)", textAlign: "center" },
  heroScore: { fontFamily: Fonts.headingBold, fontSize: 52, color: "#FFFFFF", marginTop: 6 },
  heroSub: { fontFamily: Fonts.regular, fontSize: 14, color: "rgba(255,255,255,0.9)" },
  rev: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, borderLeftWidth: 4, padding: 14, marginBottom: 10 },
  revMeta: { fontFamily: Fonts.semiBold, fontSize: 11, color: Colors.textMuted, marginBottom: 4 },
  revQ: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.textPrimary, lineHeight: 21, marginBottom: 6 },
  revA: { fontFamily: Fonts.medium, fontSize: 13, marginTop: 2 },
  revExp: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 6, lineHeight: 18 },
});