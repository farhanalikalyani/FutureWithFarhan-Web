// Home: today's goal, where to continue, and what the student's own exam needs.
// Everything else has its own page in the menu.
import { useCallback, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, useWindowDimensions } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { doc, setDoc } from "firebase/firestore";
import { ensureProfile } from "../../firebase/auth";
import { getActiveSessions } from "../../firebase/exam";
import { getTopicProgress } from "../../firebase/learning";
import { activityDay, nextStep, topicList } from "../../utils/insights";
import { examSubjects, subjectLabel } from "../../constants/examProfiles";
import { db } from "../../firebase/config";
import * as read from "../../firebase/read";
import { getAdmissionDeadlines } from "../../firebase/universities";
import { todayIso } from "../../utils/uniExplorer";
import { refreshAnnouncements, useAnnouncements } from "../../utils/announcements";
import { setPrepFromProfile, chooseExam, usePrep, wasAsked } from "../../utils/prep";
import { useWelcome } from "../../utils/welcome";
import { useAuth } from "../../context/AuthContext";
import { findPrepExam, readPrep } from "../../constants/prepExams";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import Landing from "../../components/landing/Landing";
import InstallCard from "../../components/ui/InstallCard";
import SiteFooter from "../../components/ui/SiteFooter";
import Avatar from "../../components/ui/Avatar";
import CountBadge from "../../components/ui/CountBadge";
import { SectionHeader, ResponsiveGrid, Skeleton, webPress, focusRing } from "../../components/ui/Cards";
import { DESKTOP_BREAKPOINT } from "../../components/nav/AppTabBar";
import ExamSwitcher from "../../components/prep/ExamSwitcher";
import { examTools } from "../../components/prep/examTools";
import OfficialCommunity from "../../components/community/OfficialCommunity";
import SearchModal from "../../components/dashboard/SearchModal";
import GoalModal from "../../components/dashboard/GoalModal";
import ContinueLearning from "../../components/dashboard/ContinueLearning";
import Upcoming from "../../components/dashboard/Upcoming";
import VerifyEmailBanner from "../../components/auth/VerifyEmailBanner";
import { dailyGoalOf } from "../../components/learning/useLearningData";
import { computeStreakFrom, countsForStreak } from "../../components/dashboard/activityStats";
import { getVisits } from "../../components/dashboard/activity";
import { toDate, greeting, daysUntil, countdownLabel, formatLong, normalizeItem, endOf, parseLocalDate, isValidYmd } from "../../components/dashboard/helpers";

const QUICK_TOOLS = [
  { label: "Compare universities", icon: "git-compare-outline", route: "/universities/compare" },
  { label: "Merit calculator", icon: "calculator-outline", route: "/merit" },
  { label: "Mistake notebook", icon: "journal-outline", route: "/mistakes" },
  { label: "Study planner", icon: "calendar-outline", route: "/planner" },
  { label: "Scholarships", icon: "ribbon-outline", route: "/scholarships" },
  { label: "All tools", icon: "grid-outline", route: "/more" },
];

const PRIORITY = {
  Urgent: { color: Colors.error, label: "Urgent" },
  Important: { color: Colors.orangeText, label: "Important" },
};
const KIND_CAT = { study: "Lesson", test: "Test", exam: "Exam" };

// About the question goal only. The streak has its own line, because reading a note
// keeps a streak but does not answer a question.
function goalMessage(done, goal) {
  const left = Math.max(0, goal - done);
  if (done >= goal) return "You reached today's goal. Well done!";
  if (done === 0) return "Questions you answer in practice and tests count here.";
  if (done / goal >= 0.5) return `More than halfway. ${left} ${left === 1 ? "question" : "questions"} to go.`;
  return `Good start. ${left} more to reach today's goal.`;
}

function streakMessage(streak, countedToday) {
  const days = `${streak}-day streak`;
  if (countedToday) return `${days}. Today is counted.`;
  return streak > 0 ? `${days}. Answer a question or open a note today to keep it.` : "No streak yet. Answer a question or open a note to start one.";
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export default function Dashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user, loading: authLoading } = useAuth();
  const { prep, current } = usePrep();
  const { items, badge } = useAnnouncements(user?.uid);
  const welcome = useWelcome();
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const pad = width < 600 ? 16 : 24;

  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [deadlines, setDeadlines] = useState([]);
  const [visits, setVisits] = useState([]);
  const [topics, setTopics] = useState(null); // null: not known, so nothing is suggested
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const [saveError, setSaveError] = useState("");

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    refreshAnnouncements(user.uid);
    const [p, a, u, sc, v, t] = await Promise.allSettled([
      read.getDoc(read.doc(read.rdb, "users", user.uid)),
      getActiveSessions(user.uid),
      getAdmissionDeadlines(todayIso(), 500),
      // Only the nearest open deadlines, so a visit to Home costs a few reads, not one per scholarship
      read.getDocs(read.query(read.collection(read.rdb, "scholarships"), read.where("deadline", ">=", todayIso()), read.orderBy("deadline"), read.limit(3))),
      getVisits(user.uid),
      getTopicProgress(user.uid),
    ]);
    setProfileError(p.status === "rejected");
    if (p.status === "fulfilled") {
      const data = p.value.exists() ? p.value.data() : null;
      // A sign-up that lost its connection may have no profile yet.
      if (!data?.email) ensureProfile(user).catch((e) => console.log("Profile not ready:", e.code || e.message));
      setProfile(data);
      setPrepFromProfile(user.uid, data);
      if (!readPrep(data) && !(await wasAsked(user.uid))) { router.replace("/onboarding"); return; }
    }
    setSessions(a.status === "fulfilled" ? a.value : []);
    setDeadlines([
      ...(u.status === "fulfilled" ? u.value.map((x) => ({
        key: "Admission" + x.uniId + x.label + x.end, uniId: x.uniId, title: `${x.name}: ${x.label}`, tentative: x.tentative,
        category: "Admission", date: new Date(x.end + "T00:00:00"), route: `/universities/profile?id=${x.uniId}&tab=admission`,
      })) : []),
      ...(sc.status === "fulfilled" ? sc.value.docs.map((d) => ({ key: "S" + d.id, ...d.data() }))
        .filter((d) => d.admissionOpen !== false && !isNaN(Date.parse(d.deadline)))
        .map((d) => ({ key: d.key, title: d.name || "Scholarship", category: "Scholarship", date: new Date(isValidYmd(d.deadline) ? d.deadline + "T00:00:00" : Date.parse(d.deadline)), route: "/scholarships" })) : []),
    ]);
    if (v.status === "fulfilled") setVisits(v.value);
    if (t.status === "fulfilled") setTopics(topicList(t.value));
    setLoading(false);
  }, [user]);

  // Reload every time the student comes back to Home, so numbers stay current
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function saveGoal(dailyGoal) {
    setSaveError("");
    const previous = profile;
    setProfile((p) => ({ ...(p || {}), dailyGoal }));
    try {
      await setDoc(doc(db, "users", user.uid), { dailyGoal }, { merge: true });
    } catch (e) {
      console.log("Save error:", e.code || e.message);
      setProfile(previous);
      setSaveError("Your goal could not be saved. Check your internet and try again.");
    }
  }

  const open = (route) => router.push(route);
  // A study page opened from here starts on the exam shown here.
  const openForExam = (route) => { chooseExam(current); router.push(route); };
  const firstName = (user?.displayName || profile?.name || "Student").split(" ")[0];

  // ---- today, from the activity the server records ----
  const goal = dailyGoalOf(profile);
  const today = (profile?.activity || {})[activityDay()] || {};
  const done = Number(today.questions) || 0;
  const streak = useMemo(() => computeStreakFrom(profile?.activity, []), [profile]);
  const percent = Math.min(100, Math.round((done / goal) * 100));
  const completed = [
    Number(today.tests) > 0 && plural(Number(today.tests), "test", "tests"),
    Number(today.opens) > 0 && plural(Number(today.opens), "resource opened", "resources opened"),
    Number(today.reviews) > 0 && plural(Number(today.reviews), "mistake re-tried", "mistakes re-tried"),
  ].filter(Boolean);

  const exam = findPrepExam(current);
  const tools = examTools(current);
  const notesOnly = !!exam && !exam.practice;
  const step = useMemo(
    () => (topics && !notesOnly ? nextStep(topics, { subjects: examSubjects(exam?.profileId), subjectLabel }) : null),
    [topics, exam, notesOnly]
  );
  const plan = profile?.examPlan;
  const daysLeft = plan?.date && isValidYmd(plan.date) ? daysUntil(parseLocalDate(plan.date, "00:00")) : -1;

  const upcoming = useMemo(() => {
    const now = new Date();
    const own = (profile?.schedule || []).map(normalizeItem).filter((i) => !i.done)
      .map((i) => ({ key: "s" + i.id, title: i.title, category: KIND_CAT[i.kind] || "Lesson", date: parseLocalDate(i.date, i.start), end: parseLocalDate(i.date, endOf(i)), time: i.start, route: "/" + i.route }))
      .filter((i) => i.end >= now);
    const soon = [...own, ...deadlines].filter((i) => i.date && daysUntil(i.date) >= 0).sort((a, b) => a.date - b.date);
    // The university the student is aiming for comes first, if it is within two months.
    const target = prep?.university ? soon.filter((i) => i.uniId === prep.university && daysUntil(i.date) <= 60).slice(0, 2) : [];
    return [...target, ...soon.filter((i) => !target.includes(i))].slice(0, 3);
  }, [profile, deadlines, prep]);

  // ---------- sections ----------
  const header = (
    <View style={s.header}>
      <Pressable onPress={() => open("/profile")} accessibilityRole="button" accessibilityLabel="Open profile" style={({ focused }) => [{ borderRadius: 23 }, webPress, focused && focusRing]}>
        <Avatar size={46} />
      </Pressable>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.hello} numberOfLines={1}>{greeting()}</Text>
        <Text style={s.name} numberOfLines={1} accessibilityRole="header" aria-level={1}>{firstName}</Text>
      </View>
      <Pressable onPress={() => setSearchOpen(true)} accessibilityRole="button" accessibilityLabel="Search" style={({ hovered, focused }) => [s.iconBtn, hovered && { backgroundColor: Colors.hover }, webPress, focused && focusRing]}>
        <Ionicons name="search-outline" size={20} color={Colors.textPrimary} />
      </Pressable>
      <Pressable onPress={() => open("/notifications")} accessibilityRole="button" accessibilityLabel={badge ? `Announcements, ${badge} new` : "Announcements"} style={({ hovered, focused }) => [s.iconBtn, hovered && { backgroundColor: Colors.hover }, webPress, focused && focusRing]}>
        <Ionicons name="notifications-outline" size={20} color={Colors.textPrimary} />
        <CountBadge count={badge} style={{ position: "absolute", top: -4, right: -4 }} />
      </Pressable>
    </View>
  );

  const goalCard = (
    <View style={[s.card, s.section]}>
      <View style={s.between}>
        <Text style={s.cardTitle} accessibilityRole="header" aria-level={2}>Today's goal</Text>
        <Pressable onPress={() => setGoalOpen(true)} accessibilityRole="button" accessibilityLabel={`Change daily goal, now ${goal} questions`} style={({ focused }) => [s.linkBtn, webPress, focused && focusRing]}>
          <Text style={s.link}>Change goal</Text>
        </Pressable>
      </View>
      {loading ? <Skeleton height={62} /> : profileError ? (
        <View style={{ gap: 8 }}>
          <Text style={s.text}>Your progress could not be loaded. Check your internet.</Text>
          <Pressable onPress={load} accessibilityRole="button" style={({ focused }) => [s.linkBtn, { alignSelf: "flex-start" }, webPress, focused && focusRing]}><Text style={s.link}>Try again</Text></Pressable>
        </View>
      ) : (
        <>
          <Text style={s.goalCount}><Text style={s.goalDone}>{done}</Text> of {goal} questions</Text>
          <View style={s.track} accessibilityRole="progressbar" accessibilityLabel="Today's goal" accessibilityValue={{ min: 0, max: 100, now: percent }}>
            <View style={[s.fill, { width: `${percent}%`, backgroundColor: percent >= 100 ? Colors.success : Colors.orange }]} />
          </View>
          <Text style={s.text}>{goalMessage(done, goal)}</Text>
          <View style={s.facts}>
            <View style={s.fact}>
              <Ionicons name="flame-outline" size={18} color={Colors.orange} />
              <Text style={s.factText}>{streakMessage(streak, countsForStreak(today))}</Text>
            </View>
            {completed.length > 0 && (
              <View style={s.fact}>
                <Ionicons name="checkmark-circle-outline" size={18} color={Colors.success} />
                <Text style={s.factText}>Other activity today: {completed.join(", ")}.</Text>
              </View>
            )}
          </View>
        </>
      )}
      {!!saveError && <Text style={s.saveError} accessibilityRole="alert">{saveError}</Text>}
      {!loading && !!step && (
        <View style={s.next}>
          <Text style={s.nextLabel}>Next step</Text>
          <Text style={s.nextTitle}>{step.title}</Text>
          <Text style={s.text}>{step.reason}</Text>
        </View>
      )}
      <View style={s.goalActions}>
        <Pressable onPress={() => openForExam(notesOnly ? "/notes" : step ? step.route : "/mcqs")} accessibilityRole="button" style={({ hovered, focused }) => [s.primary, hovered && { backgroundColor: Colors.actionHover }, webPress, focused && focusRing]}>
          <Text style={s.primaryText}>{notesOnly ? "Read notes" : step ? step.action : done > 0 ? "Keep practising" : "Start practising"}</Text>
        </Pressable>
        <Pressable onPress={() => open("/progress")} accessibilityRole="button" style={({ focused }) => [s.linkBtn, webPress, focused && focusRing]}>
          <Text style={s.link}>My progress</Text>
        </Pressable>
      </View>
    </View>
  );

  const continueEl = (
    <View style={s.section}>
      <ContinueLearning visits={visits} sessions={sessions} lastResource={profile?.lastResource} loading={loading} onOpen={open} />
    </View>
  );

  const prepEl = exam && (
    <View style={s.section}>
      <SectionHeader title={`Prepare for ${exam.name}`} />
      <ResponsiveGrid minItemWidth={width < 360 ? 260 : 150} gap={10}>
        {tools.map((t) => (
          <Pressable key={t.id} onPress={() => openForExam(t.route)} accessibilityRole="button" accessibilityLabel={`${t.label}. ${t.desc}`} style={({ hovered, focused }) => [s.tool, hovered && { borderColor: t.color }, webPress, focused && focusRing]}>
            <Ionicons name={t.icon} size={22} color={t.color} />
            <Text style={s.toolTitle}>{t.label}</Text>
            <Text style={s.toolDesc}>{t.desc}</Text>
          </Pressable>
        ))}
      </ResponsiveGrid>
    </View>
  );

  const quickEl = (
    <View style={s.section}>
      <SectionHeader title="Quick tools" />
      <ResponsiveGrid minItemWidth={150} gap={10}>
        {QUICK_TOOLS.map((t) => (
          <Pressable key={t.route} onPress={() => open(t.route)} accessibilityRole="button" style={({ hovered, focused }) => [s.quick, hovered && { backgroundColor: Colors.hover }, webPress, focused && focusRing]}>
            <Ionicons name={t.icon} size={19} color={Colors.primary} />
            <Text style={s.quickText}>{t.label}</Text>
          </Pressable>
        ))}
      </ResponsiveGrid>
    </View>
  );

  const upcomingEl = (loading || upcoming.length > 0) && (
    <View style={s.section}><Upcoming items={upcoming} loading={loading} onOpen={open} /></View>
  );

  const updatesEl = items.length > 0 && (
    <View style={s.section}>
      <SectionHeader title="Announcements" actionLabel="View all" onAction={() => open("/notifications")} />
      <View style={[s.card, { padding: 0, overflow: "hidden" }]}>
        {items.slice(0, 2).map((u, i) => {
          const p = PRIORITY[u.priority];
          const created = toDate(u.createdAt);
          return (
            <Pressable key={u.id} onPress={() => open("/notifications")} accessibilityRole="button" accessibilityLabel={u.title} style={({ hovered, focused }) => [s.update, i > 0 && s.line, hovered && { backgroundColor: Colors.hover }, webPress, focused && focusRing]}>
              <Text style={s.updateTitle} numberOfLines={4}>{u.title}</Text>
              <Text style={s.updateMeta}>{!!p && <Text style={{ color: p.color, fontFamily: Fonts.semiBold }}>{p.label}  </Text>}{created ? formatLong(created) : ""}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const examEl = (
    <ExamSwitcher
      style={{ marginTop: 10 }}
      note={daysLeft >= 0 ? `${plan.name || "Your exam"}: ${countdownLabel(daysLeft).toLowerCase()}` : null}
    />
  );
  const communityEl = <OfficialCommunity style={s.section} />;

  // Home is the student's own page; a visitor sees the first page here instead.
  if (!authLoading && !user) return <Landing />;

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: Colors.background }}
        contentContainerStyle={{ padding: pad, paddingTop: insets.top + pad, paddingBottom: 32, maxWidth: 1120, width: "100%", alignSelf: "center" }}
      >
        {header}
        <Text style={s.welcome}>{welcome?.line || " "}</Text>
        <View style={{ marginTop: 10 }}><VerifyEmailBanner /></View>
        {isDesktop ? (
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 28 }}>
            <View style={{ flex: 3, minWidth: 0 }}>{examEl}{goalCard}{continueEl}{prepEl}{quickEl}</View>
            <View style={{ flex: 2, minWidth: 0, marginTop: -16 }}>{upcomingEl}{updatesEl}{communityEl}<InstallCard /></View>
          </View>
        ) : (
          <>{examEl}{goalCard}{continueEl}{prepEl}{quickEl}{upcomingEl}{updatesEl}{communityEl}<InstallCard /></>
        )}
        <SiteFooter />
      </ScrollView>
      <SearchModal visible={searchOpen} onClose={() => setSearchOpen(false)} onSelect={(item) => { setSearchOpen(false); open(item.route); }} />
      <GoalModal visible={goalOpen} current={goal} onClose={() => setGoalOpen(false)} onSave={saveGoal} />
    </>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  hello: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary },
  name: { fontFamily: Fonts.headingBold, fontSize: 22, lineHeight: 29, color: Colors.textPrimary },
  welcome: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22, color: Colors.textSecondary, marginTop: 12, marginBottom: 4 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  section: { marginTop: 26 },
  card: { backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 16 },
  next: { marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: Colors.tint },
  nextLabel: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textSecondary },
  nextTitle: { fontFamily: Fonts.heading, fontSize: 16, lineHeight: 23, color: Colors.textPrimary },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  cardTitle: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  text: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.textSecondary },
  goalCount: { fontFamily: Fonts.regular, fontSize: 15, color: Colors.textPrimary },
  goalDone: { fontFamily: Fonts.headingBold, fontSize: 28 },
  track: { height: 10, borderRadius: 999, backgroundColor: Colors.track, overflow: "hidden", marginTop: 8, marginBottom: 10 },
  fill: { height: "100%", borderRadius: 999 },
  facts: { gap: 6, marginTop: 10 },
  fact: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  factText: { flex: 1, fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, color: Colors.textPrimary },
  goalActions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 18, marginTop: 14 },
  primary: { minHeight: 46, paddingHorizontal: 20, borderRadius: 12, backgroundColor: Colors.action, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: Fonts.semiBold, fontSize: 15, color: "#FFFFFF" },
  linkBtn: { minHeight: 44, justifyContent: "center" },
  link: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.primary },
  saveError: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.error, marginTop: 8 },
  tool: { minHeight: 116, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  toolTitle: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary, marginTop: 10 },
  toolDesc: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 18, color: Colors.textSecondary, marginTop: 2 },
  quick: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  quickText: { flex: 1, fontFamily: Fonts.medium, fontSize: 13.5, lineHeight: 18, color: Colors.textPrimary },
  update: { padding: 14 },
  line: { borderTopWidth: 1, borderTopColor: Colors.border },
  updateTitle: { fontFamily: Fonts.semiBold, fontSize: 14, lineHeight: 20, color: Colors.textPrimary },
  updateMeta: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
});
