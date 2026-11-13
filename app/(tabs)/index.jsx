import { useCallback, useMemo, useState } from "react";
import { View, Text, Image, ScrollView, Pressable, StyleSheet, useWindowDimensions, Platform } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, getDoc, setDoc, collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "../../firebase/config";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { DESKTOP_BREAKPOINT, LAST_ROUTE_KEY } from "../../components/nav/AppTabBar";
import { NAV_GROUPS, routeFor } from "../../components/nav/navItems";
import { FeatureCard, SectionHeader, ResponsiveGrid, EmptyBlock, Skeleton, shadowSm, webPress, focusRing } from "../../components/ui/Cards";
import ProgressRing from "../../components/dashboard/ProgressRing";
import SearchModal from "../../components/dashboard/SearchModal";
import ScheduleSection from "../../components/dashboard/ScheduleSection";
import Performance from "../../components/dashboard/Performance";
import { ymd, toDate, greeting, daysUntil, countdownLabel, computeStreak, formatLong } from "../../components/dashboard/helpers";

const MODULES = [
  { id: "notes", label: "Notes", desc: "Study material", icon: "document-text-outline", route: "/notes", color: "#173746" },
  { id: "mcqs", label: "MCQs", desc: "Practice questions", icon: "help-circle-outline", route: "/mcqs", color: "#8B5CF6" },
  { id: "mocktests", label: "Tests", desc: "Timed mock exams", icon: "clipboard-outline", route: "/mocktests", color: "#F7652A" },
  { id: "papers", label: "Past Papers", desc: "By year and exam", icon: "archive-outline", route: "/papers", color: "#E5A00D" },
  { id: "videos", label: "Videos", desc: "Video lectures", icon: "play-circle-outline", route: "/videos", color: "#EC4899" },
  { id: "merit", label: "Merit Calculator", desc: "Check your aggregate", icon: "calculator-outline", route: "/merit", color: "#14B8A6" },
  { id: "universities", label: "Universities", desc: "Explore and compare", icon: "business-outline", route: "/universities", color: "#3B82F6" },
  { id: "scholarships", label: "Scholarships", desc: "Funding options", icon: "ribbon-outline", route: "/scholarships", color: "#20A779" },
  { id: "career", label: "Career Guidance", desc: "Roadmaps and tips", icon: "briefcase-outline", route: "/career", color: "#6366F1" },
  { id: "exams", label: "Exams", desc: "Exam guides", icon: "book-outline", route: "/exams", color: "#173746" },
  { id: "community", label: "Community", desc: "Student discussions", icon: "people-outline", route: "/community", color: "#F7652A" },
  { id: "mentor", label: "AI Mentor", desc: "Ask for guidance", icon: "sparkles-outline", route: "/mentor", color: "#8B5CF6" },
  { id: "planner", label: "Planner", desc: "Tasks, timer, GPA", icon: "calendar-outline", route: "/planner", color: "#3B82F6" },
  { id: "results", label: "Results", desc: "Your test history", icon: "stats-chart-outline", route: "/results", color: "#20A779" },
  { id: "bookmarks", label: "Saved Resources", desc: "Items you saved", icon: "bookmark-outline", route: "/bookmarks", color: "#E5A00D" },
];

const MODE_IDS = {
  study: ["notes", "papers", "videos", "exams", "mentor"],
  test: ["mcqs", "mocktests", "results", "merit"],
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

const CAT_COLOR = { Exam: "#E5484D", Test: Colors.orange, Lesson: Colors.primary, Admission: "#3B82F6", Scholarship: Colors.success };
const KIND_CAT = { study: "Lesson", test: "Test", exam: "Exam" };
const GOALS = [10, 20, 30, 50];

function deadlinesFrom(docs, category, route) {
  return docs
    .map((d) => {
      const data = d.data();
      if (data.admissionOpen === false) return null;
      if (!data.deadline) return null;
      const t = Date.parse(data.deadline);
      if (isNaN(t)) return null;
      const date = new Date(t);
      if (daysUntil(date) < 0) return null;
      return { key: category + d.id, title: data.name || category, category, date, route };
    })
    .filter(Boolean);
}

export default function Dashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const pad = width < 600 ? 16 : 24;

  const [mode, setMode] = useState("study");
  const [profile, setProfile] = useState(null);
  const [results, setResults] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [deadlines, setDeadlines] = useState([]);
  const [lastRoute, setLastRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [saveError, setSaveError] = useState("");

  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    const [p, r, n, u, sc, last] = await Promise.allSettled([
      getDoc(doc(db, "users", user.uid)),
      getDocs(query(collection(db, "testResults"), where("userId", "==", user.uid), limit(300))),
      getDocs(query(collection(db, "notifications"), orderBy("createdAt", "desc"), limit(4))),
      getDocs(query(collection(db, "universities"), limit(40))),
      getDocs(query(collection(db, "scholarships"), limit(40))),
      AsyncStorage.getItem(LAST_ROUTE_KEY),
    ]);
    if (p.status === "fulfilled" && p.value.exists()) setProfile(p.value.data());
    if (r.status === "fulfilled") setResults(r.value.docs.map((d) => d.data()));
    if (n.status === "fulfilled") setUpdates(n.value.docs.map((d) => ({ id: d.id, ...d.data() })));
    const dl = [];
    if (u.status === "fulfilled") dl.push(...deadlinesFrom(u.value.docs, "Admission", "/universities"));
    if (sc.status === "fulfilled") dl.push(...deadlinesFrom(sc.value.docs, "Scholarship", "/scholarships"));
    setDeadlines(dl);
    if (last.status === "fulfilled") setLastRoute(last.value);
    setLoading(false);
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function saveProfileField(patch) {
    if (!user) return;
    setSaveError("");
    setProfile((p) => ({ ...(p || {}), ...patch }));
    try {
      await setDoc(doc(db, "users", user.uid), patch, { merge: true });
    } catch (e) {
      console.log("Save error:", e);
      setSaveError("Could not save your change. Check your connection and Firestore rules.");
    }
  }

  const name = user?.displayName || profile?.name || "Student";
  const firstName = name.split(" ")[0];

  // ---- real activity numbers ----
  const goal = profile?.dailyGoal || 20;
  const todayKey = ymd(new Date());
  const todayDone = results.reduce((sum, r) => {
    const d = toDate(r.createdAt);
    return d && ymd(d) === todayKey ? sum + (Number(r.total) || 0) : sum;
  }, 0);
  const percent = Math.min(100, Math.round((todayDone / goal) * 100));
  const streak = useMemo(() => computeStreak(results), [results]);
  const avgScore = useMemo(() => {
    const scored = results.filter((r) => r.score != null && r.total != null && Number(r.total) > 0);
    if (!scored.length) return 0;
    const avg = scored.reduce((sum, r) => sum + (Number(r.score) / Number(r.total)) * 100, 0) / scored.length;
    return Math.round(avg);
  }, [results]);

  const resumeItem = useMemo(() => {
    if (!lastRoute) return null;
    for (const g of NAV_GROUPS) {
      const hit = g.items.find((i) => i.name === lastRoute);
      if (hit) return hit;
    }
    return null;
  }, [lastRoute]);

  const quote = useMemo(() => {
    const start = new Date(new Date().getFullYear(), 0, 0);
    const day = Math.floor((Date.now() - start.getTime()) / 86400000);
    return QUOTES[day % QUOTES.length];
  }, []);

  const upcoming = useMemo(() => {
    const fromSchedule = (profile?.schedule || [])
      .filter((i) => !i.done)
      .map((i) => ({
        key: "s" + i.id, title: i.title, category: KIND_CAT[i.kind] || "Lesson",
        date: new Date(i.date + "T" + i.start + ":00"), route: "/" + i.route,
      }))
      .filter((i) => !isNaN(i.date.getTime()) && daysUntil(i.date) >= 0);
    return [...fromSchedule, ...deadlines].sort((a, b) => a.date - b.date).slice(0, 6);
  }, [profile, deadlines]);

  const goalMessage = percent === 0
    ? "No questions attempted yet today. Take a mock test to get started."
    : percent >= 100
      ? "You reached today\u2019s target. Excellent work!"
      : "You have completed " + percent + "% of today\u2019s target. Keep going!";

  function cycleGoal() {
    const i = GOALS.indexOf(goal);
    saveProfileField({ dailyGoal: GOALS[(i + 1) % GOALS.length] });
  }

  const modeItems = MODE_IDS[mode].map((id) => MODULES.find((m) => m.id === id));
  const otherItems = MODULES.filter((m) => !MODE_IDS[mode].includes(m.id));

  // ---------- header ----------
  const header = (
    <View style={s.headerCard}>
      <View style={s.headerRow}>
        <Pressable
          onPress={() => router.push("/profile")}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          style={({ focused }) => [focused && focusRing, webPress]}
        >
          {user?.photoURL ? (
            <Image source={{ uri: user.photoURL }} style={s.avatarImg} accessibilityLabel="Profile picture" />
          ) : (
            <View style={s.avatar}>
              <Text style={s.avatarText}>{name[0].toUpperCase()}</Text>
            </View>
          )}
        </Pressable>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.hello} numberOfLines={1}>{greeting()}, {firstName}</Text>
          <Text style={s.dateStr} numberOfLines={1}>{formatLong(new Date())}</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {!isDesktop && (
            <Pressable
              onPress={() => router.push("/more")}
              accessibilityRole="button"
              accessibilityLabel="All features"
              style={({ hovered, focused }) => [s.iconBtn, hovered && s.iconBtnHover, focused && focusRing, webPress]}
            >
              <Ionicons name="grid-outline" size={19} color={Colors.primary} />
            </Pressable>
          )}
          <Pressable
            onPress={() => setSearchOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Search"
            style={({ hovered, focused }) => [s.iconBtn, hovered && s.iconBtnHover, focused && focusRing, webPress]}
          >
            <Ionicons name="search-outline" size={19} color={Colors.primary} />
          </Pressable>
          <Pressable
            onPress={() => router.push("/notifications")}
            accessibilityRole="button"
            accessibilityLabel={updates.length > 0 ? `Notifications, ${updates.length} new` : "Notifications"}
            style={({ hovered, focused }) => [s.iconBtn, hovered && s.iconBtnHover, focused && focusRing, webPress]}
          >
            <Ionicons name="notifications-outline" size={19} color={Colors.primary} />
            {updates.length > 0 && (
              <View style={s.notifBadge}>
                <Text style={s.notifBadgeText}>{updates.length > 9 ? "9+" : updates.length}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>
      {/* Quote bar */}
      <View style={s.quoteBar}>
        <Ionicons name="bulb-outline" size={14} color={Colors.orange} />
        <Text style={s.quoteBarText} numberOfLines={1}>{quote.text}{quote.author ? "  \u2014 " + quote.author : ""}</Text>
      </View>
    </View>
  );

  // ---------- mode toggle ----------
  const modeToggle = (
    <View style={{ marginTop: 16 }}>
      <View style={s.modeWrap} accessibilityRole="tablist">
        {[{ id: "study", label: "Study" }, { id: "test", label: "Test mode" }].map((m) => (
          <Pressable
            key={m.id}
            onPress={() => setMode(m.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === m.id }}
            style={({ hovered, focused }) => [
              s.modeBtn,
              mode === m.id && s.modeBtnActive,
              hovered && mode !== m.id && { backgroundColor: "#EEF1F5" },
              focused && focusRing,
              webPress,
            ]}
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

  // ---------- stats row (4 chips) ----------
  const statsRow = (
    <View style={s.statsRow}>
      {[
        { label: "Tests Done", value: results.length, icon: "checkmark-done", color: Colors.success },
        { label: "Avg Score", value: avgScore + "%", icon: "trending-up", color: Colors.info },
        { label: "Day Streak", value: streak, icon: "flame", color: "#E5484D" },
        { label: "Daily Goal", value: percent + "%", icon: "school", color: Colors.orange },
      ].map((st) => (
        <View key={st.label} style={[s.stat, shadowSm]}>
          <View style={[s.statIcon, { backgroundColor: st.color + "1A" }]}>
            <Ionicons name={st.icon} size={16} color={st.color} />
          </View>
          {loading ? <Skeleton width={36} height={22} /> : <Text style={[s.statValue, { color: st.color }]}>{st.value}</Text>}
          <Text style={s.statLabel} numberOfLines={1}>{st.label}</Text>
        </View>
      ))}
    </View>
  );

  // ---------- goal card ----------
  const goalCard = (
    <View style={[s.goalCard, { marginTop: 16 }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name="school" size={20} color={Colors.primary} />
          <Text style={s.goalTitle} accessibilityRole="header">Daily Learning Goal</Text>
        </View>
        {loading ? (
          <View style={{ marginTop: 12, gap: 8 }}><Skeleton height={14} width="80%" /><Skeleton height={14} width="60%" /></View>
        ) : (
          <>
            <Text style={s.goalTarget}>Target: {goal} questions  |  Done: {todayDone}</Text>
            <Text style={[s.goalMsg, percent >= 100 && { color: Colors.success, fontFamily: Fonts.semiBold }]}>
              {percent >= 100 ? "🎉 " : ""}{goalMessage}
            </Text>
          </>
        )}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14, alignItems: "center" }}>
          <Pressable
            onPress={() => router.push(resumeItem ? routeFor(resumeItem.name) : "/notes")}
            accessibilityRole="button"
            style={({ hovered, focused }) => [s.resumeBtn, hovered && { backgroundColor: Colors.orangeDark }, focused && focusRing, webPress]}
          >
            <Text style={s.resumeText} numberOfLines={1}>{resumeItem ? "Resume: " + resumeItem.label : "Start learning"}</Text>
            <Ionicons name="arrow-forward" size={15} color={Colors.white} />
          </Pressable>
          <Pressable
            onPress={cycleGoal}
            accessibilityRole="button"
            accessibilityLabel={"Change daily goal, currently " + goal + " questions"}
            style={({ focused }) => [focused && focusRing, webPress]}
          >
            <Text style={s.goalChange}>Change goal</Text>
          </Pressable>
        </View>
      </View>
      <ProgressRing percent={percent} label="Daily goal progress" />
    </View>
  );

  // ---------- schedule ----------
  const scheduleEl = (
    <View style={s.section}>
      <ScheduleSection items={profile?.schedule} loading={loading} onSave={(next) => saveProfileField({ schedule: next })} />
    </View>
  );

  // ---------- upcoming ----------
  const upcomingEl = (
    <View style={s.section}>
      <SectionHeader title="Upcoming lessons & exams" />
      {upcoming.length === 0 ? (
        <EmptyBlock icon="time-outline" title="Nothing coming up" text="Scheduled tests, exams, admission and scholarship deadlines will show here." />
      ) : (
        upcoming.map((u) => {
          const color = CAT_COLOR[u.category] || Colors.primary;
          const n = daysUntil(u.date);
          return (
            <Pressable
              key={u.key}
              onPress={() => router.push(u.route)}
              accessibilityRole="button"
              accessibilityLabel={u.title + ", " + u.category + ", " + countdownLabel(n)}
              style={({ hovered, focused }) => [s.up, shadowSm, hovered && { backgroundColor: "#FCFCFD" }, focused && focusRing, webPress]}
            >
              <View style={[s.upBar, { backgroundColor: color }]} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={[s.badge, { backgroundColor: color + "1A" }]}><Text style={[s.badgeText, { color }]}>{u.category}</Text></View>
                <Text style={s.upTitle} numberOfLines={1}>{u.title}</Text>
                <Text style={s.upDate}>{formatLong(u.date)}</Text>
              </View>
              <View style={s.countdown}>
                <Text style={s.countdownText}>{countdownLabel(n)}</Text>
              </View>
            </Pressable>
          );
        })
      )}
    </View>
  );

  // ---------- modules grid ----------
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

  // ---------- performance ----------
  const performanceEl = (
    <View style={s.section}>
      {results.length === 0 && !loading ? (
        <EmptyBlock
          icon="stats-chart-outline"
          title="No test results yet"
          text="Complete your first mock test to see your performance analytics here."
          actionLabel="Take a test"
          onAction={() => router.push("/mocktests")}
        />
      ) : (
        <Performance results={results} loading={loading} />
      )}
    </View>
  );

  // ---------- quote card ----------
  const quoteEl = (
    <View style={s.section}>
      <View style={s.quoteCard}>
        <Ionicons name="school-outline" size={96} color={Colors.orange} style={s.quoteDeco} />
        <Text style={s.quoteKicker}>DAILY MOTIVATION</Text>
        <Text style={s.quoteText}>{quote.text}</Text>
        {!!quote.author && <Text style={s.quoteAuthor}>{quote.author}</Text>}
        <Text style={s.quoteNote}>One focused session today is worth more than a perfect plan for tomorrow.</Text>
      </View>
    </View>
  );

  // ---------- announcements ----------
  const updatesEl = (
    <View style={s.section}>
      <SectionHeader title="Latest updates" actionLabel="View all" onAction={() => router.push("/notifications")} />
      {updates.length === 0 ? (
        <EmptyBlock icon="megaphone-outline" title="No announcements yet" text="New announcements from the FWF team will appear here." />
      ) : (
        updates.slice(0, 3).map((u, i) => {
          const p = PRIORITY[u.priority] || PRIORITY.Normal;
          const created = toDate(u.createdAt);
          const featured = i === 0;
          return (
            <Pressable
              key={u.id}
              onPress={() => router.push("/notifications")}
              accessibilityRole="button"
              accessibilityLabel={u.title}
              style={({ hovered, focused }) => [
                s.update, shadowSm,
                featured && s.updateFeatured,
                hovered && { opacity: 0.92 },
                focused && focusRing,
                webPress,
              ]}
            >
              <View style={[s.updateIcon, { backgroundColor: p.color + "1A" }]}>
                <Ionicons name={p.icon} size={18} color={p.color} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 3 }}>
                  <View style={[s.badge, { backgroundColor: p.color + "1A", marginBottom: 0 }]}>
                    <Text style={[s.badgeText, { color: p.color }]}>{u.category || p.label}</Text>
                  </View>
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
        {modeToggle}
        {!!saveError && <Text style={s.saveError} accessibilityRole="alert">{saveError}</Text>}
        {statsRow}
        {isDesktop ? (
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 20 }}>
            <View style={{ flex: 3, minWidth: 0 }}>{goalCard}{scheduleEl}{modulesEl}{performanceEl}</View>
            <View style={{ flex: 2, minWidth: 0 }}>{upcomingEl}{quoteEl}{updatesEl}</View>
          </View>
        ) : (
          <>{goalCard}{scheduleEl}{upcomingEl}{modulesEl}{performanceEl}{quoteEl}{updatesEl}</>
        )}
      </ScrollView>
      <SearchModal
        visible={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={(item) => { setSearchOpen(false); router.push(routeFor(item.name)); }}
      />
    </>
  );
}

const s = StyleSheet.create({
  headerCard: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 4,
    ...shadowSm,
  },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  avatarImg: { width: 48, height: 48, borderRadius: 24 },
  avatarText: { color: Colors.white, fontFamily: Fonts.headingBold, fontSize: 20 },
  hello: { fontFamily: Fonts.headingBold, fontSize: 17, color: Colors.textPrimary },
  dateStr: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.background,
    borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center",
  },
  iconBtnHover: { backgroundColor: Colors.cream },
  notifBadge: {
    position: "absolute", top: 0, right: 0, minWidth: 16, height: 16,
    borderRadius: 8, backgroundColor: Colors.error, alignItems: "center", justifyContent: "center", paddingHorizontal: 3,
  },
  notifBadgeText: { color: Colors.white, fontSize: 9, fontFamily: Fonts.semiBold },
  quoteBar: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: Colors.orangeSoft, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, marginTop: 12,
  },
  quoteBarText: { flex: 1, fontFamily: Fonts.regular, fontSize: 12, color: Colors.primary },
  modeWrap: {
    flexDirection: "row", alignSelf: "flex-start", backgroundColor: Colors.white,
    borderWidth: 1, borderColor: Colors.border, borderRadius: 999, padding: 4,
  },
  modeBtn: { paddingHorizontal: 18, height: 36, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  modeBtnActive: { backgroundColor: Colors.orange },
  modeText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary },
  modeTextActive: { color: Colors.white, fontFamily: Fonts.semiBold },
  modeHint: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 8 },
  saveError: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.error, marginTop: 10 },
  statsRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  stat: {
    flex: 1, backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1,
    borderColor: Colors.border, padding: 10, alignItems: "flex-start",
  },
  statIcon: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  statValue: { fontFamily: Fonts.headingBold, fontSize: 18, color: Colors.primary },
  statLabel: { fontFamily: Fonts.regular, fontSize: 10, color: Colors.textSecondary, marginTop: 2 },
  goalCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: Colors.cream, borderRadius: 22, borderWidth: 1, borderColor: "#FBE3CC", padding: 18,
  },
  goalTitle: { fontFamily: Fonts.headingBold, fontSize: 16, color: Colors.primary, flexShrink: 1 },
  goalTarget: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.primary, marginTop: 10 },
  goalMsg: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, marginTop: 4, lineHeight: 19 },
  resumeBtn: {
    flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Colors.orange,
    borderRadius: 12, height: 40, paddingHorizontal: 14, maxWidth: 240,
  },
  resumeText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.white, flexShrink: 1 },
  goalChange: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.orange },
  section: { marginTop: 24 },
  up: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border,
    padding: 12, marginBottom: 10,
  },
  upBar: { width: 4, alignSelf: "stretch", borderRadius: 2 },
  upTitle: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  upDate: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  countdown: { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  countdownText: { fontFamily: Fonts.semiBold, fontSize: 11, color: Colors.white },
  badge: { alignSelf: "flex-start", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, marginBottom: 4 },
  badgeText: { fontFamily: Fonts.semiBold, fontSize: 11 },
  quoteCard: { backgroundColor: Colors.cream, borderRadius: 22, borderWidth: 1, borderColor: "#FBE3CC", padding: 20, overflow: "hidden" },
  quoteDeco: { position: "absolute", right: -8, bottom: -10, opacity: 0.12 },
  quoteKicker: { fontFamily: Fonts.semiBold, fontSize: 11, color: Colors.orange, letterSpacing: 0.8, marginBottom: 6 },
  quoteText: { fontFamily: Fonts.heading, fontSize: 16, color: Colors.primary, lineHeight: 24 },
  quoteAuthor: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary, marginTop: 8 },
  quoteNote: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 10, lineHeight: 18, paddingRight: 40 },
  update: {
    flexDirection: "row", gap: 12, backgroundColor: Colors.white,
    borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 12, marginBottom: 10,
  },
  updateFeatured: { backgroundColor: "#F3F7F9", borderColor: "#D9E4EA" },
  updateIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  updateDate: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted },
  updateTitle: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  updateDesc: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2, lineHeight: 18 },
});
