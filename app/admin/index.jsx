import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getDashboardStats } from "../../firebase/admin";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, ResponsiveGrid, shadowSm, webPress } from "../../components/ui/Cards";

const MENU_ITEMS = [
  { label: "Users", icon: "people-outline", route: "/admin/users", color: "#3B82F6", desc: "Manage student accounts & roles" },
  { label: "Universities", icon: "business-outline", route: "/admin/universities", color: "#6366F1", desc: "Review, verify and publish University Explorer records" },
  { label: "Notes", icon: "document-text-outline", route: "/admin/notes", color: "#20A779", desc: "Publish & organize study notes" },
  { label: "Past Papers", icon: "archive-outline", route: "/admin/papers", color: "#F59E0B", desc: "Manage exam past papers" },
  { label: "Exam Profiles", icon: "timer-outline", route: "/admin/exam-profiles", color: "#1F6FB2", desc: "Exam patterns, timing & marking" },
  { label: "Question Bank (MCQs)", icon: "library-outline", route: "/admin/exam-questions", color: "#0E7490", desc: "MCQs for practice & exams, keys & import" },
  { label: "Exam Statistics", icon: "analytics-outline", route: "/admin/exam-stats", color: "#7C3AED", desc: "Participation & scores" },
  { label: "Video Lectures", icon: "play-circle-outline", route: "/admin/videos", color: "#EF4444", desc: "Add & manage lecture links" },
  { label: "Scholarships", icon: "ribbon-outline", route: "/admin/scholarships", color: "#EC4899", desc: "Publish scholarship opportunities" },
  { label: "Announcements", icon: "megaphone-outline", route: "/admin/notifications", color: "#F7652A", desc: "Post news on every student's home page" },
  { label: "Community", icon: "chatbubbles-outline", route: "/admin/community", color: "#14B8A6", desc: "Read and delete student posts" },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadStats(); }, []);

  async function loadStats() {
    setLoading(true);
    try {
      const s = await getDashboardStats();
      setStats(s);
    } catch (e) {
      console.log("Admin stats error:", e);
    } finally {
      setLoading(false);
    }
  }

  const STAT_CARDS = [
    { label: "Students", value: stats.users || 0, icon: "people-outline", color: "#3B82F6" },
    { label: "Notes", value: stats.notes || 0, icon: "document-text-outline", color: "#20A779" },
    { label: "Past Papers", value: stats.pastPapers || 0, icon: "archive-outline", color: "#F59E0B" },
    { label: "MCQs", value: stats.examQuestions || 0, icon: "help-circle-outline", color: "#8B5CF6" },
    { label: "Videos", value: stats.videos || 0, icon: "play-circle-outline", color: "#EF4444" },
    { label: "Scholarships", value: stats.scholarships || 0, icon: "ribbon-outline", color: "#EC4899" },
    { label: "Universities", value: stats.universities || 0, icon: "business-outline", color: "#6366F1" },
    { label: "Tests Done", value: (stats.examResults || 0) + (stats.testResults || 0), icon: "clipboard-outline", color: "#F7652A" },
    { label: "Community", value: stats.community || 0, icon: "chatbubbles-outline", color: "#14B8A6" },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={[styles.header, { paddingTop: insets.top + 24 }]}>
        <View style={styles.headerInner}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIcon}>
              <Ionicons name="shield-checkmark-outline" size={26} color="#FFFFFF" />
            </View>
            <View>
              <Text style={styles.headerTitle} accessibilityRole="header">Admin Console</Text>
              <Text style={styles.headerSubtitle}>Signed in as {user?.displayName || user?.email || "Admin"}</Text>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Pressable
              style={({ hovered, focused }) => [styles.refreshBtn, hovered && { opacity: 0.85 }, focused && focusRing, webPress]}
              onPress={loadStats}
              accessibilityRole="button"
              accessibilityLabel="Refresh statistics"
            >
              <Ionicons name="refresh-outline" size={20} color="#FFFFFF" />
            </Pressable>
            <Pressable
              style={({ hovered, focused }) => [styles.appBtn, hovered && { opacity: 0.9 }, focused && focusRing, webPress]}
              onPress={() => router.replace("/(tabs)")}
              accessibilityRole="button"
              accessibilityLabel="Return to Student App"
            >
              <Ionicons name="home-outline" size={16} color="#FFFFFF" />
              <Text style={styles.appBtnText}>Student App</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.sectionTitle}>Platform Overview</Text>
        {loading ? (
          <ActivityIndicator color={Colors.primary} size="large" style={{ marginVertical: 20 }} />
        ) : (
          <ResponsiveGrid minItemWidth={145} gap={12}>
            {STAT_CARDS.map((stat) => (
              <View key={stat.label} style={[styles.statCard, shadowSm]}>
                <View style={[styles.statIcon, { backgroundColor: stat.color + "18" }]}>
                  <Ionicons name={stat.icon} size={20} color={stat.color} />
                </View>
                <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </ResponsiveGrid>
        )}

        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Manage Content & Users</Text>
        <ResponsiveGrid minItemWidth={280} gap={12}>
          {MENU_ITEMS.map((item) => (
            <Pressable
              key={item.label}
              style={({ hovered, pressed, focused }) => [
                styles.menuCard,
                shadowSm,
                hovered && { borderColor: Colors.orange + "66", transform: [{ translateY: -1 }] },
                pressed && { opacity: 0.9 },
                focused && focusRing,
                webPress,
              ]}
              onPress={() => router.push(item.route)}
              accessibilityRole="button"
              accessibilityLabel={`${item.label}: ${item.desc}`}
            >
              <View style={[styles.menuIcon, { backgroundColor: item.color + "18" }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.menuDesc}>{item.desc}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </Pressable>
          ))}
        </ResponsiveGrid>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primaryDark, paddingBottom: 24, paddingHorizontal: 20 },
  headerInner: { maxWidth: 1120, width: "100%", alignSelf: "center", flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 14 },
  headerIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" },
  headerTitle: { color: "#FFFFFF", fontSize: 22, fontFamily: Fonts.headingBold },
  headerSubtitle: { color: "rgba(255,255,255,0.75)", fontSize: 13, fontFamily: Fonts.regular, marginTop: 2 },
  refreshBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" },
  appBtn: { flexDirection: "row", alignItems: "center", gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: Colors.action },
  appBtnText: { color: "#FFFFFF", fontSize: 13, fontFamily: Fonts.semiBold },
  body: { maxWidth: 1120, width: "100%", alignSelf: "center", padding: 16, paddingBottom: 36 },
  sectionTitle: { fontSize: 17, fontFamily: Fonts.heading, color: Colors.textPrimary, marginBottom: 14, marginTop: 8 },
  statCard: { backgroundColor: Colors.white, borderRadius: 16, padding: 14, alignItems: "center", borderWidth: 1, borderColor: Colors.border },
  statIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  statValue: { fontSize: 22, fontFamily: Fonts.headingBold },
  statLabel: { fontSize: 12, fontFamily: Fonts.medium, color: Colors.textSecondary, marginTop: 2, textAlign: "center" },
  menuCard: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: Colors.border },
  menuIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", marginRight: 14 },
  menuInfo: { flex: 1 },
  menuLabel: { fontSize: 15, fontFamily: Fonts.heading, color: Colors.textPrimary },
  menuDesc: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 2 },
});
