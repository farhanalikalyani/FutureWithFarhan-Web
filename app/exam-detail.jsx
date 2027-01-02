import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../constants/colors";
import { Fonts } from "../constants/fonts";
import { findPrepExam } from "../constants/prepExams";
import { focusRing, shadowSm, webPress } from "../components/ui/Cards";

const EXAM_DETAILS = {
  MDCAT: {
    icon: "medical-outline",
    tagline: "Medical & Dental College Admission Test",
    desc: "National-level entrance exam for admission to medical and dental colleges across Pakistan.",
    gradient: ["#173746", "#245066"],
    hours: "3 Hours",
    marks: "180 MCQs",
    subjectsCount: "5 subjects",
    subjects: ["Biology", "Chemistry", "Physics", "English", "Logical Reasoning"],
    tips: [
      "Master FSc & Punjab/Federal textbook lines thoroughly — most MCQs test exact concepts.",
      "Practice timed MCQ sets daily to build speed for 180 questions in 3 hours.",
      "Revise past papers and high-yield chapters like Genetics, Organic Chemistry, and Optics.",
      "Review every mistake in your error log before moving to the next topic.",
    ],
  },
  ECAT: {
    icon: "construct-outline",
    tagline: "Engineering Colleges Admission Test",
    desc: "Entrance examination conducted by UET Lahore for engineering programs across Punjab.",
    gradient: ["#173746", "#245066"],
    hours: "100 Minutes",
    marks: "400 marks (100 MCQs)",
    subjectsCount: "4 subjects",
    subjects: ["Mathematics", "Physics", "Chemistry / Computer Science", "English"],
    tips: [
      "Each correct answer gives 4 marks. The 2026 test had no negative marking, but the first 2025 test took 1 mark for a wrong answer, so read the official notice first.",
      "Focus on Calculus, Vectors, Conic Sections, and Mechanics numerical shortcuts.",
      "Practice full-length mock tests to calibrate speed and accuracy.",
    ],
  },
  NTS: {
    icon: "document-text-outline",
    tagline: "National Testing Service (NAT & GAT)",
    desc: "Standardized admission and scholarship test accepted by COMSATS, IIUI, Bahria, and many universities.",
    gradient: ["#173746", "#245066"],
    hours: "2 Hours",
    marks: "90 MCQs (NAT)",
    subjectsCount: "4 sections",
    subjects: ["Verbal Reasoning", "Analytical Reasoning", "Quantitative Reasoning", "Subject Knowledge"],
    tips: [
      "There is no negative marking in NAT — attempt every question.",
      "Practice analytical puzzles and word analogies daily.",
      "Brush up basic arithmetic, percentages, ratios, and geometry.",
    ],
  },
  "University Entry": {
    icon: "school-outline",
    tagline: "NUST NET, FAST, GIKI & LUMS Admission Tests",
    desc: "Computer-based university entrance exams for engineering, computing, and business programs.",
    gradient: ["#173746", "#245066"],
    hours: "2–3 Hours",
    marks: "200 MCQs (NET)",
    subjectsCount: "3–4 subjects",
    subjects: ["Mathematics / Biology", "Physics / Chemistry", "English"],
    tips: [
      "Use FWF's built-in NUST NET & FAST Mock Test simulator to practice CBT navigation.",
      "Check aggregate weightage with the Merit Calculator to set your target score.",
      "Focus on quick mental math since calculators are generally not allowed in NET.",
    ],
  },
  CSS: {
    icon: "ribbon-outline",
    tagline: "Central Superior Services Examination",
    desc: "Conducted by FPSC for recruitment into Pakistan's top federal administrative cadres.",
    gradient: ["#173746", "#245066"],
    hours: "3 Hours / paper",
    marks: "1200 marks",
    subjectsCount: "6 compulsory + 600 optional",
    subjects: ["English Essay", "English Precis & Composition", "General Science & Ability", "Current Affairs", "Pakistan Affairs", "Islamic Studies"],
    tips: [
      "Read quality newspapers daily and maintain structured current affairs notes.",
      "Practice essay outlines and timed precis writing every week.",
      "Select optional subjects aligned with your academic strengths and scoring trends.",
    ],
  },
  PPSC: {
    icon: "briefcase-outline",
    tagline: "Punjab Public Service Commission",
    desc: "One-paper and descriptive tests for provincial government posts across Punjab.",
    gradient: ["#173746", "#245066"],
    hours: "90 Minutes",
    marks: "100 MCQs",
    subjectsCount: "General Knowledge + Qualification",
    subjects: ["Pakistan Studies", "Current Affairs", "Everyday Science", "English & Urdu", "Mathematics & Computer"],
    tips: [
      "Prepare PPSC past papers thoroughly as core factual questions frequently recur.",
      "Keep track of negative marking (0.25 per wrong answer).",
    ],
  },
  FPSC: {
    icon: "shield-outline",
    tagline: "Federal Public Service Commission",
    desc: "General recruitment tests for BPS-16 and above federal positions.",
    gradient: ["#173746", "#245066"],
    hours: "100 Minutes",
    marks: "100 MCQs",
    subjectsCount: "English + Professional + GK",
    subjects: ["English Grammar & Vocabulary", "Basic Arithmetic", "Current & Pakistan Affairs", "Professional / Subject Portion"],
    tips: [
      "Review FPSC syllabus notifications carefully for exact subject weightage.",
      "Strengthen English grammar and subject fundamentals.",
    ],
  },
  ISSB: {
    icon: "star-outline",
    tagline: "Inter Services Selection Board",
    desc: "Multi-day officer selection assessment for Pakistan Army, Navy, and Air Force.",
    gradient: ["#173746", "#245066"],
    hours: "4–5 Days",
    marks: "Psych, GTO & Interview",
    subjectsCount: "3 assessment wings",
    subjects: ["Psychological Tests (WAT, TAT, SCT)", "GTO Outdoor Tasks & Group Discussions", "Deputy President Interview"],
    tips: [
      "Be authentic, confident, and team-oriented across group tasks.",
      "Stay physically fit and keep up with national and international affairs.",
    ],
  },
  "Army Tests": {
    icon: "fitness-outline",
    tagline: "PMA Long Course & Initial Selection Tests",
    desc: "Initial intelligence, academic, physical, and medical screening before ISSB.",
    gradient: ["#173746", "#245066"],
    hours: "2 Hours",
    marks: "Verbal + Non-Verbal + Academic",
    subjectsCount: "3 test sections",
    subjects: ["Verbal Intelligence", "Non-Verbal Intelligence", "Academic (Math, English, Pak Studies, Islamiat)"],
    tips: [
      "Practice pattern recognition and number series under strict time limits.",
      "Prepare early for the physical tests (1.6 km run, push-ups, sit-ups, chin-ups).",
    ],
  },
  "Police Tests": {
    icon: "car-outline",
    tagline: "Provincial Police Recruitment Examinations",
    desc: "Written screening tests for Sub-Inspector, ASI, and Constable cadres.",
    gradient: ["#173746", "#245066"],
    hours: "2 Hours",
    marks: "100 MCQs",
    subjectsCount: "3–4 subjects",
    subjects: ["English", "General Knowledge & Current Affairs", "Pakistan Studies & Islamiat", "Basic Math & Computer"],
    tips: [
      "Solve past PPSC/PTS/NTS police screening papers.",
      "Keep updated on basic constitutional and general knowledge facts.",
    ],
  },
};

const fallback = (name) => ({
  icon: "book-outline",
  tagline: name,
  desc: `Preparation hub for ${name}. Use our notes, MCQs, past papers, and timed mock tests to prepare effectively.`,
  gradient: ["#173746", "#245066"],
  hours: "Self-paced",
  marks: "Standard format",
  subjectsCount: "Core subjects",
  subjects: ["Core Concepts", "Past Paper Practice", "Timed Mock Drills"],
  tips: [
    "Review study notes to build strong fundamentals.",
    "Practice daily MCQs and track your weak areas.",
    "Take timed mock tests to build exam stamina.",
  ],
});

export default function ExamDetailScreen() {
  const { name } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const examName = Array.isArray(name) ? name[0] : name || "Exam";
  const data = EXAM_DETAILS[examName] || fallback(examName);

  // The pages behind these buttons open on this guide's exam.
  const exam = findPrepExam(examName) ? `?exam=${examName}` : "";
  const actions = [
    { label: "Study Notes", desc: "Read notes and formulas", icon: "document-text-outline", color: Colors.primary, route: "/notes" + exam },
    { label: "Practice MCQs", desc: "Instant explanations", icon: "help-circle-outline", color: "#8B5CF6", route: "/mcqs" + exam },
    { label: "Past Papers", desc: "Previous years' papers", icon: "archive-outline", color: Colors.success, route: "/papers" + exam },
    { label: "Mock Tests", desc: "Timed exam simulator", icon: "clipboard-outline", color: Colors.orange, route: "/simulator" + exam },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={[styles.wrap, { paddingTop: insets.top + 14 }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/exams"))}
          accessibilityRole="button"
          accessibilityLabel="Back to Exams"
          style={({ hovered, focused }) => [styles.backBtn, hovered && { opacity: 0.75 }, focused && focusRing, webPress]}
        >
          <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
          <Text style={styles.backText}>Back to Exams</Text>
        </Pressable>

        <LinearGradient colors={data.gradient} style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name={data.icon} size={28} color="#FFFFFF" />
          </View>
          <Text style={styles.heroTitle} accessibilityRole="header">{examName}</Text>
          <Text style={styles.heroTagline}>{data.tagline}</Text>
          <Text style={styles.heroDesc}>{data.desc}</Text>
          <View style={styles.heroBadges}>
            <View style={styles.heroBadge}>
              <Ionicons name="time-outline" size={13} color="#FFFFFF" />
              <Text style={styles.heroBadgeText}>{data.hours}</Text>
            </View>
            <View style={styles.heroBadge}>
              <Ionicons name="document-outline" size={13} color="#FFFFFF" />
              <Text style={styles.heroBadgeText}>{data.marks}</Text>
            </View>
            <View style={styles.heroBadge}>
              <Ionicons name="layers-outline" size={13} color="#FFFFFF" />
              <Text style={styles.heroBadgeText}>{data.subjectsCount}</Text>
            </View>
          </View>
        </LinearGradient>

        {data.subjects.length > 0 && (
          <View style={[styles.section, shadowSm]}>
            <Text style={styles.sectionTitle}>Key Subjects & Areas</Text>
            {data.subjects.map((s) => (
              <View key={s} style={styles.subjectRow}>
                <Ionicons name="book-outline" size={16} color={Colors.orange} />
                <Text style={styles.subjectText}>{s}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={[styles.section, shadowSm]}>
          <Text style={styles.sectionTitle}>Preparation Tips</Text>
          {data.tips.map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <Ionicons name="checkmark-circle" size={17} color={Colors.success} style={{ marginTop: 1 }} />
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.startHeading}>Start Preparing</Text>
        <View style={styles.startGrid}>
          {actions.map((a) => (
            <Pressable
              key={a.label}
              onPress={() => router.push(a.route)}
              accessibilityRole="button"
              accessibilityLabel={`${a.label}: ${a.desc}`}
              style={({ hovered, pressed, focused }) => [
                styles.startCard,
                { backgroundColor: a.color },
                hovered && { opacity: 0.92, transform: [{ translateY: -1 }] },
                pressed && { opacity: 0.85 },
                focused && focusRing,
                webPress,
              ]}
            >
              <Ionicons name={a.icon} size={22} color="#FFFFFF" />
              <Text style={styles.startTitle}>{a.label}</Text>
              <Text style={styles.startDesc}>{a.desc}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  wrap: { maxWidth: 1120, width: "100%", alignSelf: "center", paddingHorizontal: 16, paddingBottom: 36 },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingVertical: 8, marginBottom: 12 },
  backText: { color: Colors.textPrimary, fontFamily: Fonts.semiBold, fontSize: 14 },
  hero: { borderRadius: 22, padding: 24, marginBottom: 18 },
  heroIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
  heroTitle: { color: "#FFFFFF", fontSize: 28, fontFamily: Fonts.headingBold, marginTop: 12 },
  heroTagline: { color: "#FFF4E8", fontSize: 14, fontFamily: Fonts.semiBold, marginTop: 3 },
  heroDesc: { color: "rgba(255,255,255,0.82)", fontSize: 13, fontFamily: Fonts.regular, marginTop: 8, lineHeight: 20 },
  heroBadges: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  heroBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.16)", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  heroBadgeText: { color: "#FFFFFF", fontSize: 12, fontFamily: Fonts.semiBold },
  section: { backgroundColor: Colors.white, borderRadius: 18, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: Colors.border },
  sectionTitle: { fontSize: 16, fontFamily: Fonts.heading, color: Colors.textPrimary, marginBottom: 12 },
  subjectRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: Colors.background, borderRadius: 12, padding: 12, marginBottom: 8 },
  subjectText: { color: Colors.textPrimary, fontFamily: Fonts.medium, fontSize: 14 },
  tipRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 10 },
  tipText: { flex: 1, color: Colors.textSecondary, fontFamily: Fonts.regular, fontSize: 13, lineHeight: 20 },
  startHeading: { fontSize: 16, fontFamily: Fonts.heading, color: Colors.textPrimary, marginBottom: 12 },
  startGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  startCard: { flex: 1, minWidth: 150, borderRadius: 16, padding: 16, gap: 4 },
  startTitle: { color: "#FFFFFF", fontFamily: Fonts.heading, fontSize: 15, marginTop: 8 },
  startDesc: { color: "rgba(255,255,255,0.86)", fontFamily: Fonts.regular, fontSize: 12 },
});
