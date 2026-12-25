import { View, Text, StyleSheet, ScrollView, Pressable, TextInput } from "react-native";
import { useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, shadowSm, webPress } from "../../components/ui/Cards";

const EXAMS = [
  { name: "MDCAT", icon: "medical-outline", color: "#EF4444", desc: "Medical & Dental College Admission Test — national entrance exam for medical and dental colleges across Pakistan.", hours: "3 Hours", subjects: "5 subjects" },
  { name: "ECAT", icon: "construct-outline", color: "#3B82F6", desc: "Engineering Colleges Admission Test for engineering universities in Pakistan, especially UET Lahore.", hours: "100 Minutes", subjects: "4 subjects" },
  { name: "NTS", icon: "document-text-outline", color: "#20A779", desc: "National Testing Service (NAT / GAT) for university admissions, scholarships, and recruitment.", hours: "2 Hours", subjects: "4 subjects" },
  { name: "University Entry", icon: "school-outline", color: "#F7652A", desc: "NUST NET, FAST, GIKI, LUMS, and general entry tests for leading public and private universities.", hours: "2–3 Hours", subjects: "3–4 subjects" },
  { name: "CSS", icon: "ribbon-outline", color: "#EC4899", desc: "Central Superior Services — Pakistan's premier competitive examination for federal civil services.", hours: "3 Hours / paper", subjects: "12 papers" },
  { name: "PPSC", icon: "briefcase-outline", color: "#8B5CF6", desc: "Punjab Public Service Commission examinations for provincial administrative and specialist posts.", hours: "1.5–3 Hours", subjects: "General + Subject" },
  { name: "FPSC", icon: "shield-outline", color: "#F59E0B", desc: "Federal Public Service Commission recruitment examinations for federal government positions.", hours: "2–3 Hours", subjects: "General + Subject" },
  { name: "ISSB", icon: "star-outline", color: "#14B8A6", desc: "Inter Services Selection Board assessment for Pakistan Armed Forces officer cadets.", hours: "4–5 Days", subjects: "5 stages" },
  { name: "Army Tests", icon: "fitness-outline", color: "#6366F1", desc: "PMA Long Course, TCC, and initial academic/intelligence tests for joining Pakistan Army.", hours: "2 Hours", subjects: "Verbal, Non-Verbal, Academic" },
  { name: "Police Tests", icon: "car-outline", color: "#0EA5E9", desc: "Recruitment tests for provincial police services including ASI and Sub-Inspector cadres.", hours: "2 Hours", subjects: "3 subjects" },
];

export default function ExamsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () =>
      EXAMS.filter(
        (e) =>
          e.name.toLowerCase().includes(query.toLowerCase()) ||
          e.desc.toLowerCase().includes(query.toLowerCase())
      ),
    [query]
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={[styles.header, { paddingTop: insets.top + 28 }]}>
        <View style={styles.inner}>
          <Text style={styles.headerTitle} accessibilityRole="header">Competitive Exams</Text>
          <Text style={styles.headerSubtitle}>Explore syllabi, paper patterns, and preparation roadmaps</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search exams (e.g. MDCAT, ECAT, NET, CSS)..."
            placeholderTextColor={Colors.textMuted}
            value={query}
            onChangeText={setQuery}
            accessibilityLabel="Search competitive exams"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")} accessibilityRole="button" accessibilityLabel="Clear search" style={webPress}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </Pressable>
          )}
        </View>

        <View style={styles.list}>
          {filtered.map((exam) => (
            <Pressable
              key={exam.name}
              onPress={() => router.push({ pathname: "/exam-detail", params: { name: exam.name } })}
              accessibilityRole="button"
              accessibilityLabel={`${exam.name}: ${exam.desc}`}
              style={({ hovered, pressed, focused }) => [
                styles.card,
                shadowSm,
                hovered && { borderColor: Colors.orange + "66", transform: [{ translateY: -1 }] },
                pressed && { opacity: 0.9 },
                focused && focusRing,
                webPress,
              ]}
            >
              <View style={styles.cardTop}>
                <View style={[styles.iconBox, { backgroundColor: exam.color + "1A" }]}>
                  <Ionicons name={exam.icon} size={24} color={exam.color} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.examName}>{exam.name}</Text>
                  <View style={styles.badgeRow}>
                    <View style={styles.badge}>
                      <Ionicons name="time-outline" size={12} color={Colors.textSecondary} />
                      <Text style={styles.badgeText}>{exam.hours}</Text>
                    </View>
                    <View style={styles.badge}>
                      <Ionicons name="layers-outline" size={12} color={Colors.textSecondary} />
                      <Text style={styles.badgeText}>{exam.subjects}</Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
              </View>
              <Text style={styles.examDesc}>{exam.desc}</Text>
            </Pressable>
          ))}
          {filtered.length === 0 && (
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={40} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No exams match "{query}"</Text>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingBottom: 26, paddingHorizontal: 20 },
  inner: { maxWidth: 1120, width: "100%", alignSelf: "center" },
  headerTitle: { color: "#FFFFFF", fontSize: 26, fontFamily: Fonts.headingBold },
  headerSubtitle: { color: "rgba(255,255,255,0.78)", fontSize: 14, fontFamily: Fonts.regular, marginTop: 4 },
  body: { maxWidth: 1120, width: "100%", alignSelf: "center", padding: 16, paddingBottom: 32 },
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: 14, paddingHorizontal: 14, height: 48, marginBottom: 16,
  },
  searchInput: { flex: 1, color: Colors.textPrimary, fontFamily: Fonts.regular, fontSize: 14 },
  list: { gap: 12 },
  card: {
    backgroundColor: Colors.white, borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: Colors.border,
  },
  cardTop: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  iconBox: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  examName: { fontSize: 16, fontFamily: Fonts.heading, color: Colors.textPrimary, marginBottom: 5 },
  examDesc: { fontSize: 13, fontFamily: Fonts.regular, color: Colors.textSecondary, lineHeight: 19 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: Colors.background, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { fontSize: 11, fontFamily: Fonts.medium, color: Colors.textSecondary },
  emptyBox: { alignItems: "center", paddingVertical: 48, gap: 10 },
  emptyText: { textAlign: "center", color: Colors.textMuted, fontFamily: Fonts.medium, fontSize: 14 },
});
