import { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, Platform, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { doc, getDoc, collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "../../firebase/config";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { DESKTOP_BREAKPOINT } from "../../components/nav/AppTabBar";
import { FeatureCard, SectionHeader, ResponsiveGrid, EmptyBlock, shadowSm } from "../../components/ui/Cards";

const QUICK = [
  { label: "Notes", desc: "Study material", icon: "document-text-outline", route: "/notes", color: "#10B981" },
  { label: "MCQs", desc: "Practice questions", icon: "help-circle-outline", route: "/mcqs", color: "#8B5CF6" },
  { label: "Tests", desc: "Timed mock exams", icon: "clipboard-outline", route: "/mocktests", color: "#EF4444" },
  { label: "Past Papers", desc: "By year and exam", icon: "archive-outline", route: "/papers", color: "#F59E0B" },
  { label: "Videos", desc: "Video lectures", icon: "play-circle-outline", route: "/videos", color: "#EC4899" },
  { label: "Merit Calculator", desc: "Check your aggregate", icon: "calculator-outline", route: "/merit", color: "#14B8A6" },
  { label: "Universities", desc: "Explore and compare", icon: "business-outline", route: "/universities", color: "#3B82F6" },
  { label: "Scholarships", desc: "Funding options", icon: "ribbon-outline", route: "/scholarships", color: "#F97316" },
  { label: "Career Guidance", desc: "Roadmaps and tips", icon: "briefcase-outline", route: "/career", color: "#6366F1" },
  { label: "Exams", desc: "Exam guides", icon: "book-outline", route: "/exams", color: "#10B981" },
];

// Author is only set where the attribution is well documented.
// Please verify these before launch. Lines with author null are original wording.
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

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function formatDate(ts) {
  if (!ts?.seconds) return "";
  return new Date(ts.seconds * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const hoverWeb = Platform.OS === "web" ? { cursor: "pointer", transitionProperty: "opacity", transitionDuration: "150ms" } : null;

export default function Dashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const pad = width < 600 ? 16 : 24;

  const [profile, setProfile] = useState(null);
  const [results, setResults] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!user) { setLoading(false); return; }
      const [p, r, n] = await Promise.allSettled([
        getDoc(doc(db, "users", user.uid)),
        getDocs(query(collection(db, "testResults"), where("userId", "==", user.uid), limit(100))),
        getDocs(query(collection(db, "notifications"), orderBy("createdAt", "desc"), limit(4))),
      ]);
      if (cancelled) return;
      if (p.status === "fulfilled" && p.value.exists()) setProfile(p.value.data());
      if (r.status === "fulfilled") setResults(r.value.docs.map((d) => d.data()));
      if (n.status === "fulfilled") setUpdates(n.value.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [user]);

  const firstName = (user?.displayName || profile?.name || "Student").split(" ")[0];

  const quote = useMemo(() => {
    const start = new Date(new Date().getFullYear(), 0, 0);
    const dayOfYear = Math.floor((Date.now() - start.getTime()) / 86400000);
    return QUOTES[dayOfYear % QUOTES.length];
  }, []);

  const week = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      days.push({ time: d.getTime(), label: d.toLocaleDateString("en-US", { weekday: "short" }), count: 0 });
    }
    results.forEach((r) => {
      if (!r.createdAt?.seconds) return;
      const t = new Date(r.createdAt.seconds * 1000);
      t.setHours(0, 0, 0, 0);
      const slot = days.find((x) => x.time === t.getTime());
      if (slot) slot.count += 1;
    });
    return days;
  }, [results]);

  const avgScore = results.length ? Math.round(results.reduce((a, r) => a + (r.score || 0), 0) / results.length) : 0;
  const bestScore = results.length ? Math.max(...results.map((r) => r.score || 0)) : 0;
  const maxCount = Math.max(1, ...week.map((d) => d.count));

  const stats = [
    { label: "XP points", value: profile?.xp ?? 0, icon: "flash-outline", color: Colors.warning },
    { label: "Day streak", value: profile?.streak ?? 0, icon: "flame-outline", color: Colors.error },
    { label: "Tests completed", value: results.length, icon: "checkmark-done-outline", color: Colors.success },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: Colors.background }}
      contentContainerStyle={{
        padding: pad,
        paddingTop: insets.top + pad,
        paddingBottom: 32,
        maxWidth: 1120,
        width: "100%",
        alignSelf: "center",
      }}
    >
      {/* Welcome */}
      <View style={s.hero}>
        <View style={s.heroCircle} />
        <View style={s.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={s.heroGreeting}>{greeting()}</Text>
            <Text style={s.heroName} numberOfLines={1} accessibilityRole="header">{firstName}</Text>
            <Text style={s.heroSub}>Every session brings you closer to your goal.</Text>
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {!isDesktop && (
              <Pressable onPress={() => router.push("/more")} accessibilityRole="button" accessibilityLabel="All features" style={({ hovered }) => [s.heroBtn, hovered && { opacity: 0.8 }, hoverWeb]}>
                <Ionicons name="grid-outline" size={20} color={Colors.white} />
              </Pressable>
            )}
            <Pressable onPress={() => router.push("/notifications")} accessibilityRole="button" accessibilityLabel="Notifications" style={({ hovered }) => [s.heroBtn, hovered && { opacity: 0.8 }, hoverWeb]}>
              <Ionicons name="notifications-outline" size={20} color={Colors.white} />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Stats */}
      <View style={s.statsRow}>
        {stats.map((st) => (
          <View key={st.label} style={[s.stat, shadowSm]}>
            <View style={[s.statIcon, { backgroundColor: st.color + "14" }]}>
              <Ionicons name={st.icon} size={18} color={st.color} />
            </View>
            {loading ? <View style={s.skeletonNum} /> : <Text style={s.statValue}>{st.value}</Text>}
            <Text style={s.statLabel} numberOfLines={1}>{st.label}</Text>
          </View>
        ))}
      </View>

      {/* Daily motivation */}
      <View style={[s.quote, shadowSm]}>
        <Ionicons name="chatbubble-ellipses-outline" size={64} color={Colors.warning} style={s.quoteDeco} />
        <Text style={s.quoteKicker}>DAILY MOTIVATION</Text>
        <Text style={s.quoteText}>{quote.text}</Text>
        {!!quote.author && <Text style={s.quoteAuthor}>{quote.author}</Text>}
      </View>

      {/* Quick access */}
      <View style={s.section}>
        <SectionHeader title="Quick access" actionLabel={isDesktop ? null : "All features"} onAction={() => router.push("/more")} />
        <ResponsiveGrid minItemWidth={150}>
          {QUICK.map((q) => (
            <FeatureCard key={q.label} icon={q.icon} title={q.label} description={q.desc} color={q.color} onPress={() => router.push(q.route)} />
          ))}
        </ResponsiveGrid>
      </View>

      {/* University hub */}
      <View style={s.section}>
        <View style={s.uni}>
          <View style={s.uniCircle} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <Ionicons name="school-outline" size={24} color={Colors.warning} />
            <Text style={s.uniTitle} accessibilityRole="header">University Hub</Text>
          </View>
          <Text style={s.uniText}>Find universities, work out your merit, explore programs and plan your admission.</Text>
          <View style={s.chips}>
            {[
              { label: "Discover", route: "/universities", icon: "search-outline" },
              { label: "Merit", route: "/merit", icon: "calculator-outline" },
              { label: "Programs", route: "/universities", icon: "layers-outline" },
              { label: "Admissions", route: "/universities", icon: "calendar-outline" },
            ].map((c) => (
              <Pressable key={c.label} onPress={() => router.push(c.route)} accessibilityRole="button" accessibilityLabel={c.label} style={({ hovered }) => [s.chip, hovered && { backgroundColor: "rgba(255,255,255,0.22)" }, hoverWeb]}>
                <Ionicons name={c.icon} size={14} color={Colors.white} />
                <Text style={s.chipText}>{c.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => router.push("/universities")} accessibilityRole="button" accessibilityLabel="Explore universities" style={({ hovered }) => [s.uniBtn, hovered && { opacity: 0.9 }, hoverWeb]}>
            <Text style={s.uniBtnText}>Explore universities</Text>
            <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
          </Pressable>
        </View>
      </View>

      {/* Continue learning + latest updates */}
      <View style={[s.twoCol, isDesktop && { flexDirection: "row", alignItems: "flex-start" }]}>
        <View style={[s.section, isDesktop && { flex: 1 }]}>
          <SectionHeader title="Continue learning" />
          <EmptyBlock icon="book-outline" title="Nothing to continue yet" text="Start with notes or practice questions to build your study routine.">
            <View style={{ flexDirection: "row", gap: 8, marginTop: 14, flexWrap: "wrap", justifyContent: "center" }}>
              <Pressable onPress={() => router.push("/notes")} accessibilityRole="button" style={[s.primaryBtn, hoverWeb]}>
                <Text style={s.primaryBtnText}>Browse notes</Text>
              </Pressable>
              <Pressable onPress={() => router.push("/mcqs")} accessibilityRole="button" style={[s.ghostBtn, hoverWeb]}>
                <Text style={s.ghostBtnText}>Practice MCQs</Text>
              </Pressable>
            </View>
          </EmptyBlock>
        </View>

        <View style={[s.section, isDesktop && { flex: 1, marginLeft: 16 }]}>
          <SectionHeader title="Latest updates" actionLabel="View all" onAction={() => router.push("/notifications")} />
          {updates.length === 0 ? (
            <EmptyBlock icon="megaphone-outline" title="No announcements yet" text="New announcements from the FWF team will appear here." />
          ) : (
            updates.map((u, i) => {
              const p = PRIORITY[u.priority] || PRIORITY.Normal;
              const featured = i === 0;
              return (
                <Pressable
                  key={u.id}
                  onPress={() => router.push("/notifications")}
                  accessibilityRole="button"
                  accessibilityLabel={u.title}
                  style={({ hovered }) => [s.update, shadowSm, featured && s.updateFeatured, hovered && { opacity: 0.92 }, hoverWeb]}
                >
                  <View style={[s.updateIcon, { backgroundColor: p.color + "14" }]}>
                    <Ionicons name={p.icon} size={18} color={p.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 3 }}>
                      <View style={[s.badge, { backgroundColor: p.color + "14" }]}>
                        <Text style={[s.badgeText, { color: p.color }]}>{p.label}</Text>
                      </View>
                      {!!formatDate(u.createdAt) && <Text style={s.updateDate}>{formatDate(u.createdAt)}</Text>}
                    </View>
                    <Text style={s.updateTitle} numberOfLines={1}>{u.title}</Text>
                    {!!u.description && <Text style={s.updateDesc} numberOfLines={featured ? 3 : 2}>{u.description}</Text>}
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      </View>

      {/* Progress overview */}
      <View style={s.section}>
        <SectionHeader title="Progress overview" actionLabel={results.length ? "My results" : null} onAction={() => router.push("/results")} />
        {results.length === 0 ? (
          <EmptyBlock icon="stats-chart-outline" title="No test results yet" text="Take a mock test and your weekly activity and scores will show up here." />
        ) : (
          <View style={[s.progress, shadowSm]}>
            <View style={s.progressStats}>
              <View style={{ flex: 1 }}>
                <Text style={s.progressNum}>{avgScore}%</Text>
                <Text style={s.progressLabel}>Average score</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.progressNum}>{bestScore}%</Text>
                <Text style={s.progressLabel}>Best score</Text>
              </View>
            </View>
            <Text style={s.weekTitle}>Tests in the last 7 days</Text>
            <View style={s.bars}>
              {week.map((d) => (
                <View key={d.time} style={s.barCol} accessibilityLabel={d.label + ": " + d.count + " tests"}>
                  <View style={[s.bar, { height: d.count ? 10 + (d.count / maxCount) * 54 : 4, backgroundColor: d.count ? Colors.primary : Colors.border }]} />
                  <Text style={s.barLabel}>{d.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: Colors.primary, borderRadius: 20, padding: 20, overflow: "hidden" },
  heroCircle: { position: "absolute", right: -40, top: -50, width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(255,255,255,0.06)" },
  heroTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  heroGreeting: { fontFamily: Fonts.medium, fontSize: 13, color: "rgba(255,255,255,0.75)" },
  heroName: { fontFamily: Fonts.headingBold, fontSize: 26, color: Colors.white, marginTop: 2 },
  heroSub: { fontFamily: Fonts.regular, fontSize: 13, color: "rgba(255,255,255,0.75)", marginTop: 4 },
  heroBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" },
  statsRow: { flexDirection: "row", gap: 10, marginTop: 16 },
  stat: { flex: 1, backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 12 },
  statIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  statValue: { fontFamily: Fonts.headingBold, fontSize: 24, color: Colors.textPrimary },
  skeletonNum: { width: 36, height: 24, borderRadius: 6, backgroundColor: Colors.border },
  statLabel: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  quote: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, borderLeftWidth: 4, borderLeftColor: Colors.warning, padding: 16, marginTop: 16, overflow: "hidden" },
  quoteDeco: { position: "absolute", right: 8, top: 4, opacity: 0.08 },
  quoteKicker: { fontFamily: Fonts.semiBold, fontSize: 11, color: Colors.warning, letterSpacing: 0.8, marginBottom: 6 },
  quoteText: { fontFamily: Fonts.medium, fontSize: 15, color: Colors.textPrimary, lineHeight: 23, paddingRight: 24 },
  quoteAuthor: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, marginTop: 8 },
  section: { marginTop: 24 },
  uni: { backgroundColor: Colors.primaryLight, borderRadius: 18, padding: 20, overflow: "hidden" },
  uniCircle: { position: "absolute", right: -30, bottom: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.07)" },
  uniTitle: { fontFamily: Fonts.heading, fontSize: 20, color: Colors.white },
  uniText: { fontFamily: Fonts.regular, fontSize: 13, color: "rgba(255,255,255,0.82)", lineHeight: 20, maxWidth: 520 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 999, paddingHorizontal: 12, height: 34 },
  chipText: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.white },
  uniBtn: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", backgroundColor: Colors.white, borderRadius: 10, paddingHorizontal: 16, height: 40, marginTop: 16 },
  uniBtnText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.primary },
  twoCol: { marginTop: 0 },
  primaryBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 16, height: 38, alignItems: "center", justifyContent: "center" },
  primaryBtnText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.white },
  ghostBtn: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 16, height: 38, alignItems: "center", justifyContent: "center" },
  ghostBtnText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary },
  update: { flexDirection: "row", gap: 12, backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 12, marginBottom: 10 },
  updateFeatured: { backgroundColor: "#F3F7FD", borderColor: "#D6E2F5" },
  updateIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  badge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: Fonts.semiBold, fontSize: 11 },
  updateDate: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted },
  updateTitle: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  updateDesc: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2, lineHeight: 18 },
  progress: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 16 },
  progressStats: { flexDirection: "row", marginBottom: 16 },
  progressNum: { fontFamily: Fonts.headingBold, fontSize: 26, color: Colors.textPrimary },
  progressLabel: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
  weekTitle: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary, marginBottom: 10 },
  bars: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", height: 90 },
  barCol: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 6 },
  bar: { width: 18, borderRadius: 6 },
  barLabel: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted },
});