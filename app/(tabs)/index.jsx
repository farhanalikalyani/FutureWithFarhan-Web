import { useCallback, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, useWindowDimensions } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { doc, setDoc } from "firebase/firestore";
import { loadTestHistory } from "../../firebase/exam";
import { db } from "../../firebase/config";
import * as read from "../../firebase/read";
import { getAdmissionDeadlines } from "../../firebase/universities";
import { todayIso } from "../../utils/uniExplorer";
import ThemeToggle from "../../components/ui/ThemeToggle";
import InstallCard from "../../components/ui/InstallCard";
import SiteFooter from "../../components/ui/SiteFooter";
import Avatar from "../../components/ui/Avatar";
import CountBadge from "../../components/ui/CountBadge";
import { refreshAnnouncements, useAnnouncements } from "../../utils/announcements";
import { useWelcome } from "../../utils/welcome";
import WhatsAppCard from "../../components/community/WhatsAppCard";
import FeedbackSection from "../../components/community/FeedbackSection";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { DESKTOP_BREAKPOINT } from "../../components/nav/AppTabBar";
import { LEARNING_ROUTES, routeFor } from "../../components/nav/navItems";
import { FeatureCard, SectionHeader, ResponsiveGrid, EmptyBlock, Skeleton, shadowSm, webPress, focusRing } from "../../components/ui/Cards";
import ProgressRing from "../../components/dashboard/ProgressRing";
import SearchModal from "../../components/dashboard/SearchModal";
import ScheduleSection from "../../components/dashboard/ScheduleSection";
import Performance from "../../components/dashboard/Performance";
import GoalModal from "../../components/dashboard/GoalModal";
import ContinueLearning from "../../components/dashboard/ContinueLearning";
import Upcoming from "../../components/dashboard/Upcoming";
import SubjectPerformance from "../../components/dashboard/SubjectPerformance";
import HomeMissions from "../../components/learning/HomeMissions";
import VerifyEmailBanner from "../../components/auth/VerifyEmailBanner";
import { todayQuestions, computeStreakFrom } from "../../components/dashboard/activityStats";
import { getVisits } from "../../components/dashboard/activity";
import {
  DASH, toDate, greeting, daysUntil, computeStreak, formatLong, todayAnswered,
  normalizeItem, endOf, parseLocalDate,
} from "../../components/dashboard/helpers";

const MODULES = [
  { id: "notes", label: "Notes", desc: "Study material", icon: "document-text-outline", route: "/notes", color: "#173746" },
  { id: "mcqs", label: "MCQs", desc: "Practice questions", icon: "help-circle-outline", route: "/mcqs", color: "#8B5CF6" },
  { id: "mocktests", label: "Tests", desc: "Timed mock exams", icon: "clipboard-outline", route: "/mocktests", color: "#F7652A" },
  { id: "simulator", label: "Exam Simulator", desc: "NET, ECAT, MDCAT, FAST, NTS", icon: "timer-outline", route: "/simulator", color: "#1F6FB2" },
  { id: "papers", label: "Past Papers", desc: "By year and exam", icon: "archive-outline", route: "/papers", color: "#E5A00D" },
  { id: "videos", label: "Videos", desc: "Video lectures", icon: "play-circle-outline", route: "/videos", color: "#EC4899" },
  { id: "merit", label: "Merit Calculator", desc: "Check your aggregate", icon: "calculator-outline", route: "/merit", color: "#14B8A6" },
  { id: "universities", label: "Universities", desc: "Explore and compare", icon: "business-outline", route: "/universities", color: "#3B82F6" },
  { id: "scholarships", label: "Scholarships", desc: "Funding options", icon: "ribbon-outline", route: "/scholarships", color: "#20A779" },
  { id: "career", label: "Career Guidance", desc: "Roadmaps and tips", icon: "briefcase-outline", route: "/career", color: "#6366F1" },
  { id: "exams", label: "Exams", desc: "Exam guides", icon: "book-outline", route: "/exams", color: "#173746" },
  { id: "community", label: "Community", desc: "Student discussions", icon: "people-outline", route: "/community", color: "#F7652A" },
  { id: "planner", label: "Planner", desc: "Tasks, timer, GPA", icon: "calendar-outline", route: "/planner", color: "#3B82F6" },
  { id: "results", label: "Results", desc: "Your test history", icon: "stats-chart-outline", route: "/results", color: "#20A779" },
  { id: "bookmarks", label: "Saved Resources", desc: "Items you saved", icon: "bookmark-outline", route: "/bookmarks", color: "#E5A00D" },
  { id: "opportunities", label: "Opportunities", desc: "Competitions, internships", icon: "star-outline", route: "/opportunities", color: "#F59E0B" },
  { id: "locker", label: "Locker", desc: "Your documents", icon: "lock-closed-outline", route: "/locker", color: "#64748B" },
];

const MODE_IDS = {
  study: ["notes", "papers", "videos", "exams"],
  test: ["simulator", "mcqs", "mocktests", "results", "merit"],
};

// Author is only set where the attribution is well documented. Please verify before launch.
const QUOTES = [
  { text: "Education is the most powerful weapon which you can use to change the world.", author: "Nelson Mandela" },
  { text: "A journey of a thousand miles begins with a single step.", author: "Laozi" },
  { text: "Small steps taken every day add up to big results.", author: null },
  { text: "Focus on progress, not perfection.", author: null },
  { text: "Your preparation today decides your confidence on exam day.", author: null },
  { text: "Consistency beats intensity when it comes to learning.", author: null },
  { text: "Every expert you admire once started as a beginner.", author: null },
];

const PRIORITY = {
  Urgent: { color: Colors.error, label: "Urgent", icon: "alert-circle-outline" },
  Important: { color: Colors.warning, label: "Important", icon: "flag-outline" },
  Normal: { color: Colors.primary, label: "Update", icon: "megaphone-outline" },
};

const KIND_CAT = { study: "Lesson", test: "Test", exam: "Exam" };

// Deadline text is parsed by the browser. Entries it cannot read as a date are skipped.
function deadlinesFrom(docs, category, route) {
  return docs
    .map((d) => {
      const data = d.data();
      if (data.admissionOpen === false || !data.deadline) return null;
      const t = Date.parse(data.deadline);
      if (isNaN(t)) return null;
      const date = new Date(t);
      if (daysUntil(date) < 0) return null;
      return { key: category + d.id, title: data.name || category, category, date, route };
    })
    .filter(Boolean);
}

function goalMessage(done, goal, streak) {
  const left = Math.max(0, goal - done);
  if (done >= goal) return "You reached today's target. Excellent work!" + (streak >= 3 ? " That is a " + streak + "-day streak." : "");
  if (done === 0) return streak > 0
    ? "Practice today to keep your " + streak + "-day streak alive."
    : "No questions answered yet today. Even a few minutes of practice counts.";
  if (done / goal >= 0.5) return "More than halfway there. Just " + left + (left === 1 ? " question" : " questions") + " to go.";
  return "Good start. " + left + " more questions to reach today's target.";
}

export default function Dashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const { items, badge } = useAnnouncements(user?.uid);
  const updates = items.slice(0, 4);
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const narrow = width < 600;
  const pad = narrow ? 16 : 24;

  const [mode, setMode] = useState("study");
  const [profile, setProfile] = useState(null);
  const [results, setResults] = useState([]);
  const [deadlines, setDeadlines] = useState([]);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const [saveError, setSaveError] = useState("");

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    refreshAnnouncements(user.uid);
    const [p, r, u, sc, v] = await Promise.allSettled([
      read.getDoc(read.doc(read.rdb, "users", user.uid)),
      loadTestHistory(user.uid),
      getAdmissionDeadlines(todayIso()),
      // Only the nearest open deadlines, so a visit to Home costs a few reads, not one per scholarship
      read.getDocs(read.query(read.collection(read.rdb, "scholarships"), read.where("deadline", ">=", todayIso()), read.orderBy("deadline"), read.limit(5))),
      getVisits(user.uid),
    ]);
    if (p.status === "fulfilled" && p.value.exists()) setProfile(p.value.data());
    if (r.status === "fulfilled") setResults(r.value);
    const dl = [];
    if (u.status === "fulfilled") {
      dl.push(...u.value.map((x) => ({
        key: "Admission" + x.uniId + x.label + x.end, title: `${x.name}: ${x.label}${x.tentative ? " (tentative)" : ""}`,
        category: "Admission", date: new Date(x.end + "T00:00:00"), route: `/universities/profile?id=${x.uniId}&tab=admission`,
      })));
    }
    if (sc.status === "fulfilled") dl.push(...deadlinesFrom(sc.value.docs, "Scholarship", "/scholarships"));
    setDeadlines(dl);
    if (v.status === "fulfilled") setVisits(v.value);
    setLoading(false);
  }, [user]);

  // Reload every time the student comes back to Home, so numbers stay current
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function saveProfileField(patch) {
    if (!user) return;
    setSaveError("");
    const previous = profile;
    setProfile((p) => ({ ...(p || {}), ...patch }));
    try {
      await setDoc(doc(db, "users", user.uid), patch, { merge: true });
    } catch (e) {
      console.log("Save error:", e);
      setProfile(previous);
      setSaveError("Could not save your change. Check your connection and Firestore rules.");
    }
  }

  const name = user?.displayName || profile?.name || "Student";
  const welcome = useWelcome();
  const firstName = name.split(" ")[0];

  // ---- numbers, all from real activity ----
  const goal = Number.isInteger(profile?.dailyGoal) && profile.dailyGoal > 0 ? profile.dailyGoal : 20;
  const todayDone = useMemo(() => todayQuestions(profile ? profile.activity : null, results), [profile, results]);
  const percent = Math.min(100, Math.round((todayDone / goal) * 100));
  const streak = useMemo(() => computeStreakFrom(profile ? profile.activity : null, results), [profile, results]);
  const avg = results.length ? Math.round(results.reduce((a, r) => a + (Number(r.score) || 0), 0) / results.length) : null;
  const schedule = useMemo(() => (profile?.schedule || []).map(normalizeItem), [profile]);

  const lastVisit = visits.find((v) => LEARNING_ROUTES.includes(v.route));
  const hasActivity = results.length > 0 || !!lastVisit || !!(profile && profile.lastResource);

  const lastResult = useMemo(() => {
    let best = null;
    let bestT = 0;
    results.forEach((r) => {
      const d = toDate(r.createdAt);
      if (d && d.getTime() > bestT) { best = r; bestT = d.getTime(); }
    });
    return best ? { ...best, when: new Date(bestT) } : null;
  }, [results]);

  let cta;
  if (percent >= 100) cta = { label: "Review today's progress", route: "/results" };
  else if (hasActivity) cta = { label: "Continue learning", route: profile && profile.lastResource && profile.lastResource.route ? routeFor(profile.lastResource.route) : lastVisit ? routeFor(lastVisit.route) : "/mocktests" };
  else cta = { label: "Start today's practice", route: "/mcqs" };

  const quote = useMemo(() => {
    const start = new Date(new Date().getFullYear(), 0, 0);
    const day = Math.floor((Date.now() - start.getTime()) / 86400000);
    return QUOTES[day % QUOTES.length];
  }, []);

  const upcoming = useMemo(() => {
    const now = new Date();
    const fromSchedule = schedule
      .filter((i) => !i.done)
      .map((i) => ({
        key: "s" + i.id, title: i.title, category: KIND_CAT[i.kind] || "Lesson",
        date: parseLocalDate(i.date, i.start), end: parseLocalDate(i.date, endOf(i)),
        time: i.start, route: "/" + i.route,
      }))
      .filter((i) => i.end >= now);
    return fromSchedule.concat(deadlines).sort((a, b) => a.date - b.date).slice(0, 5);
  }, [schedule, deadlines]);

  const modeItems = MODE_IDS[mode].map((id) => MODULES.find((m) => m.id === id));
  const otherItems = MODULES.filter((m) => !MODE_IDS[mode].includes(m.id));

  // ---------- sections ----------
  const header = (
    <View style={s.header}>
      <Pressable onPress={() => router.push("/profile")} accessibilityRole="button" accessibilityLabel="Open profile" style={({ focused }) => [focused && focusRing, webPress]}>
        <Avatar size={46} />
      </Pressable>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.hello} numberOfLines={1}>{greeting()}</Text>
        <Text style={s.name} numberOfLines={1} accessibilityRole="header">{firstName}</Text>
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {!isDesktop && (
          <Pressable onPress={() => router.push("/more")} accessibilityRole="button" accessibilityLabel="All features" style={({ hovered, focused }) => [s.iconBtn, hovered && s.iconBtnHover, focused && focusRing, webPress]}>
            <Ionicons name="grid-outline" size={19} color={Colors.primary} />
          </Pressable>
        )}
        <ThemeToggle />
        <Pressable onPress={() => setSearchOpen(true)} accessibilityRole="button" accessibilityLabel="Search" style={({ hovered, focused }) => [s.iconBtn, hovered && s.iconBtnHover, focused && focusRing, webPress]}>
          <Ionicons name="search-outline" size={19} color={Colors.primary} />
        </Pressable>
        <Pressable onPress={() => router.push("/notifications")} accessibilityRole="button" accessibilityLabel={badge ? `Notifications, ${badge} new` : "Notifications"} style={({ hovered, focused }) => [s.iconBtn, hovered && s.iconBtnHover, focused && focusRing, webPress]}>
          <Ionicons name="notifications-outline" size={19} color={Colors.primary} />
          <CountBadge count={badge} style={{ position: "absolute", top: -4, right: -4 }} />
        </Pressable>
      </View>
    </View>
  );

  const modeToggle = (
    <View style={{ marginTop: 16 }}>
      <View style={s.modeWrap} accessibilityRole="tablist">
        {[{ id: "study", label: "Study" }, { id: "test", label: "Test mode" }].map((m) => (
          <Pressable
            key={m.id}
            onPress={() => setMode(m.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === m.id }}
            style={({ hovered, focused }) => [s.modeBtn, mode === m.id && s.modeBtnActive, hovered && mode !== m.id && { backgroundColor: Colors.track }, focused && focusRing, webPress]}
          >
            <Text style={[s.modeText, mode === m.id && s.modeTextActive]}>{m.label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.modeHint}>
        {mode === "study" ? "Notes, past papers, videos and guidance to learn from." : "Practice questions and timed tests to check what you know."}
      </Text>
    </View>
  );

  const goalCard = (
    <View style={[s.goal, { marginTop: 16 }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name="school" size={22} color={Colors.primary} />
          <Text style={s.goalTitle} accessibilityRole="header">Your daily learning goal</Text>
        </View>
        {loading ? (
          <View style={{ marginTop: 12, gap: 8 }}><Skeleton height={14} width="80%" /><Skeleton height={14} width="60%" /></View>
        ) : (
          <>
            <Text style={s.goalTarget}>Answered today: {todayDone} of {goal} questions</Text>
            <Text style={s.goalMsg}>{goalMessage(todayDone, goal, streak)}</Text>
            <Text style={s.goalNote}>Counts questions answered in MCQs and mock tests.</Text>
          </>
        )}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14, alignItems: "center" }}>
          <Pressable
            onPress={() => router.push(cta.route)}
            accessibilityRole="button"
            style={({ hovered, focused }) => [s.resumeBtn, hovered && { backgroundColor: Colors.orangeDark }, focused && focusRing, webPress]}
          >
            <Text style={s.resumeText} numberOfLines={1}>{cta.label}</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </Pressable>
          <Pressable onPress={() => setGoalOpen(true)} accessibilityRole="button" accessibilityLabel={"Change daily target, currently " + goal + " questions"} style={({ focused }) => [focused && focusRing, webPress]}>
            <Text style={s.goalChange}>Change target</Text>
          </Pressable>
        </View>
      </View>
      <ProgressRing percent={percent} label="Daily goal progress" />
    </View>
  );

  const stats = [
    { label: "Tests done", value: String(results.length), icon: "checkmark-done", color: Colors.success },
    { label: "Average score", value: avg === null ? DASH : avg + "%", icon: "stats-chart", color: Colors.primary },
    { label: "Day streak", value: String(streak), icon: "flame", color: "#E5484D" },
    { label: "Daily goal", value: todayDone + "/" + goal, icon: "flag", color: Colors.orange },
  ];
  const statsRow = (
    <View style={s.statsRow}>
      {stats.map((st) => (
        <View key={st.label} style={[s.stat, shadowSm, { flexBasis: narrow ? "46%" : "22%" }]}>
          <View style={[s.statIcon, { backgroundColor: st.color + "1A" }]}>
            <Ionicons name={st.icon} size={17} color={st.color} />
          </View>
          {loading ? <Skeleton width={44} height={24} /> : <Text style={s.statValue} numberOfLines={1}>{st.value}</Text>}
          <Text style={s.statLabel} numberOfLines={1}>{st.label}</Text>
        </View>
      ))}
    </View>
  );

  const statsHint = !loading && results.length === 0 ? (
    <View style={s.hint}>
      <Ionicons name="information-circle-outline" size={18} color={Colors.orange} />
      <Text style={s.hintText}>No tests yet. Your average score and streak start with your first mock test.</Text>
      <Pressable onPress={() => router.push("/mocktests")} accessibilityRole="button" style={({ focused }) => [focused && focusRing, webPress]}>
        <Text style={s.hintLink}>Take a test</Text>
      </Pressable>
    </View>
  ) : null;

  const continueEl = (
    <View style={s.section}>
      <ContinueLearning visits={visits} lastResult={lastResult} lastResource={profile ? profile.lastResource : null} loading={loading} onOpen={(r) => router.push(r)} />
    </View>
  );

  const scheduleEl = (
    <View style={s.section}>
      <ScheduleSection items={profile?.schedule} loading={loading} onSave={(next) => saveProfileField({ schedule: next })} />
    </View>
  );

  const upcomingEl = (
    <View style={s.section}>
      <Upcoming items={upcoming} loading={loading} onOpen={(r) => router.push(r)} />
    </View>
  );

  const modulesEl = (
    <View style={s.section}>
      <SectionHeader title={mode === "study" ? "Study mode" : "Test mode"} actionLabel={isDesktop ? null : "All features"} onAction={() => router.push("/more")} />
      <ResponsiveGrid minItemWidth={150}>
        {modeItems.map((m) => <FeatureCard key={m.id} icon={m.icon} title={m.label} description={m.desc} color={m.color} onPress={() => router.push(m.route)} />)}
      </ResponsiveGrid>
      <View style={{ height: 20 }} />
      <SectionHeader title="More modules" />
      <ResponsiveGrid minItemWidth={150}>
        {otherItems.map((m) => <FeatureCard key={m.id} icon={m.icon} title={m.label} description={m.desc} color={m.color} onPress={() => router.push(m.route)} />)}
      </ResponsiveGrid>
    </View>
  );

  const performanceEl = (
    <View style={s.section}>
      <><Performance results={results} schedule={schedule} loading={loading} /><View style={{ height: 12 }} /><SubjectPerformance activity={profile ? profile.activity : null} /></>
    </View>
  );

  const quoteEl = (
    <View style={s.section}>
      <View style={s.quote}>
        <Ionicons name="school-outline" size={96} color={Colors.orange} style={s.quoteDeco} />
        <Text style={s.quoteKicker}>DAILY MOTIVATION</Text>
        <Text style={s.quoteText}>{quote.text}</Text>
        {!!quote.author && <Text style={s.quoteAuthor}>{quote.author}</Text>}
        <Text style={s.quoteNote}>One focused session today is worth more than a perfect plan for tomorrow.</Text>
      </View>
    </View>
  );

  const updatesEl = (
    <View style={s.section}>
      <SectionHeader title="Latest updates" actionLabel="View all" onAction={() => router.push("/notifications")} />
      {updates.length === 0 ? (
        <EmptyBlock icon="megaphone-outline" title="No announcements yet" text="New announcements from the FWF team will appear here." />
      ) : (
        updates.map((u, i) => {
          const p = PRIORITY[u.priority] || PRIORITY.Normal;
          const created = toDate(u.createdAt);
          const featured = i === 0;
          return (
            <Pressable
              key={u.id}
              onPress={() => router.push("/notifications")}
              accessibilityRole="button"
              accessibilityLabel={u.title}
              style={({ hovered, focused }) => [s.update, shadowSm, featured && s.updateFeatured, hovered && { opacity: 0.92 }, focused && focusRing, webPress]}
            >
              <View style={[s.updateIcon, { backgroundColor: p.color + "1A" }]}><Ionicons name={p.icon} size={18} color={p.color} /></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 3 }}>
                  <View style={[s.badge, { backgroundColor: p.color + "1A" }]}><Text style={[s.badgeText, { color: p.color }]}>{p.label}</Text></View>
                  {!!created && <Text style={s.updateDate}>{formatLong(created)}</Text>}
                </View>
                <Text style={s.updateTitle} numberOfLines={1}>{u.title}</Text>
                {!!u.description && <Text style={s.updateDesc} numberOfLines={featured ? 3 : 2}>{u.description}</Text>}
              </View>
            </Pressable>
          );
        })
      )}
    </View>
  );

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: Colors.background }}
        contentContainerStyle={{ padding: pad, paddingTop: insets.top + pad, paddingBottom: 32, maxWidth: 1120, width: "100%", alignSelf: "center" }}
      >
        {header}
        <Text style={s.welcome}>{welcome?.line || " "}</Text>
        {modeToggle}
        {!!saveError && <Text style={s.saveError} accessibilityRole="alert">{saveError}</Text>}
        {isDesktop ? (
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 20 }}>
            <View style={{ flex: 3, minWidth: 0 }}><VerifyEmailBanner />{goalCard}<WhatsAppCard /><InstallCard />{statsRow}{statsHint}<HomeMissions />{continueEl}{scheduleEl}{modulesEl}{performanceEl}</View>
            <View style={{ flex: 2, minWidth: 0 }}>{upcomingEl}{quoteEl}{updatesEl}</View>
          </View>
        ) : (
          <><VerifyEmailBanner />{goalCard}<WhatsAppCard /><InstallCard />{statsRow}{statsHint}<HomeMissions />{continueEl}{scheduleEl}{upcomingEl}{modulesEl}{performanceEl}{quoteEl}{updatesEl}</>
        )}
        <FeedbackSection onRules={() => router.push("/feedback")} style={s.section} />
        <SiteFooter />
      </ScrollView>
      <SearchModal
        visible={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={(item) => { setSearchOpen(false); router.push(routeFor(item.name)); }}
      />
      <GoalModal
        visible={goalOpen}
        current={goal}
        onClose={() => setGoalOpen(false)}
        onSave={(n) => saveProfileField({ dailyGoal: n })}
      />
    </>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  welcome: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 21, color: Colors.textPrimary, marginTop: 12 },
  hello: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
  name: { fontFamily: Fonts.headingBold, fontSize: 22, color: Colors.orange },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  iconBtnHover: { backgroundColor: Colors.cream },
  modeWrap: { flexDirection: "row", alignSelf: "flex-start", backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border, borderRadius: 999, padding: 4 },
  modeBtn: { paddingHorizontal: 18, height: 36, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  modeBtnActive: { backgroundColor: Colors.orange },
  modeText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary },
  modeTextActive: { color: "#FFFFFF", fontFamily: Fonts.semiBold },
  modeHint: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 8 },
  saveError: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.error, marginTop: 10 },
  goal: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: Colors.cream, borderRadius: 22, borderWidth: 1, borderColor: Colors.creamBorder, padding: 18 },
  goalTitle: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.primary, flexShrink: 1 },
  goalTarget: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.primary, marginTop: 10 },
  goalMsg: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, marginTop: 4, lineHeight: 19 },
  goalNote: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 4 },
  resumeBtn: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Colors.orange, borderRadius: 12, height: 42, paddingHorizontal: 16, maxWidth: 260 },
  resumeText: { fontFamily: Fonts.semiBold, fontSize: 13, color: "#FFFFFF", flexShrink: 1 },
  goalChange: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.orange },
  statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 16 },
  stat: { flexGrow: 1, minWidth: 0, backgroundColor: Colors.white, borderRadius: 18, borderWidth: 1, borderColor: Colors.border, padding: 12 },
  statIcon: { width: 32, height: 32, borderRadius: 11, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  statValue: { fontFamily: Fonts.headingBold, fontSize: 24, color: Colors.primary },
  statLabel: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  hint: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Colors.cream, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, marginTop: 10, flexWrap: "wrap" },
  hintText: { flex: 1, minWidth: 180, fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
  hintLink: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.orange },
  section: { marginTop: 24 },
  badge: { alignSelf: "flex-start", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: Fonts.semiBold, fontSize: 11 },
  quote: { backgroundColor: Colors.cream, borderRadius: 22, borderWidth: 1, borderColor: Colors.creamBorder, padding: 18, overflow: "hidden" },
  quoteDeco: { position: "absolute", right: -8, bottom: -10, opacity: 0.12 },
  quoteKicker: { fontFamily: Fonts.semiBold, fontSize: 11, color: Colors.orange, letterSpacing: 0.8, marginBottom: 6 },
  quoteText: { fontFamily: Fonts.heading, fontSize: 16, color: Colors.primary, lineHeight: 24 },
  quoteAuthor: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary, marginTop: 8 },
  quoteNote: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 10, lineHeight: 18, paddingRight: 40 },
  update: { flexDirection: "row", gap: 12, backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 12, marginBottom: 10 },
  updateFeatured: { backgroundColor: Colors.tint, borderColor: Colors.border },
  updateIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  updateDate: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted },
  updateTitle: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  updateDesc: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2, lineHeight: 18 },
});