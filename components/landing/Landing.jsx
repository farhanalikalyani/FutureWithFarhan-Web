// The first page a visitor sees: what FWF is, which exams it covers, and how to start.
// Signed-in students never see it (app/index.jsx sends them to Home).
import { View, Text, ScrollView, StyleSheet, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PREP_EXAMS, PREP_GROUPS } from "../../constants/prepExams";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import Button from "../ui/Button";
import Logo from "../ui/Logo";
import SiteFooter from "../ui/SiteFooter";
import { ResponsiveGrid } from "../ui/Cards";

const OFFERS = [
  ["book-outline", "Learn", "Short notes, formulas and exam guides for your exam."],
  ["timer-outline", "Practise", "Practice questions, and timed tests in an exam-style screen."],
  ["trending-up-outline", "See your progress", "Your accuracy, your weak topics and what to do next."],
  ["business-outline", "Choose a university", "Compare fees, programmes and closing dates, and work out your merit."],
];
const STEPS = ["Create a free account", "Choose your exam", "Start with one topic"];

export default function Landing() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= 900;
  const join = () => router.push("/(auth)/register");
  const login = () => router.push("/(auth)/login");

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={[s.hero, { paddingTop: insets.top + (wide ? 56 : 32), paddingBottom: wide ? 56 : 36 }]}>
        <View style={s.inner}>
          <View style={s.brandRow}>
            <Logo size={44} />
            <Text style={s.brand}>Future With Farhan</Text>
          </View>
          <Text style={[s.title, wide && { fontSize: 42, lineHeight: 52 }]} accessibilityRole="header" aria-level={1}>
            Prepare for your entry test, free
          </Text>
          <Text style={s.lead}>Notes, practice questions, timed tests and a university guide for students in Pakistan, all in one place.</Text>
          <View style={s.actions}>
            <Button title="Create a free account" onPress={join} style={s.action} />
            <Button title="Log in" variant="outline" onPress={login} style={[s.action, s.login]} />
          </View>
        </View>
      </View>

      <View style={[s.inner, { paddingHorizontal: 20, paddingBottom: 24 }]}>
        <Text style={s.h2} accessibilityRole="header" aria-level={2}>What you can do here</Text>
        <ResponsiveGrid minItemWidth={220} gap={12}>
          {OFFERS.map(([icon, title, text]) => (
            <View key={title} style={s.card}>
              <Ionicons name={icon} size={24} color={Colors.orangeText} />
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>{title}</Text>
                <Text style={s.text}>{text}</Text>
              </View>
            </View>
          ))}
        </ResponsiveGrid>

        <Text style={s.h2} accessibilityRole="header" aria-level={2}>Exams on FWF</Text>
        {PREP_GROUPS.map((g) => (
          <View key={g.id} style={{ marginBottom: 14 }}>
            <Text style={s.group}>{g.title}</Text>
            <View style={s.exams}>
              {PREP_EXAMS.filter((e) => e.group === g.id).map((e) => <Text key={e.id} style={s.exam}>{e.name}</Text>)}
            </View>
          </View>
        ))}
        <Text style={s.small}>FWF writes its own practice tests. It is not affiliated with these exams or universities.</Text>

        <Text style={s.h2} accessibilityRole="header" aria-level={2}>How to start</Text>
        <View style={{ gap: 12 }}>
          {STEPS.map((t, i) => (
            <View key={t} style={s.step}>
              <Text style={s.stepNum}>{i + 1}</Text>
              <Text style={s.stepText}>{t}</Text>
            </View>
          ))}
        </View>
        <Button title="Create a free account" onPress={join} style={{ marginTop: 22, alignSelf: "flex-start", minWidth: 240 }} />
        <SiteFooter />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  hero: { backgroundColor: "#173746", paddingHorizontal: 20 },
  inner: { width: "100%", maxWidth: 1000, alignSelf: "center" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 26 },
  brand: { fontFamily: Fonts.semiBold, fontSize: 16, color: "#FFFFFF" },
  title: { fontFamily: Fonts.headingBold, fontSize: 31, lineHeight: 39, color: "#FFFFFF", maxWidth: 760 },
  lead: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 25, color: "#DCE7EC", marginTop: 12, maxWidth: 560 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 24 },
  action: { flexGrow: 1, flexBasis: 200, maxWidth: 400 },
  login: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
  h2: { fontFamily: Fonts.headingBold, fontSize: 21, lineHeight: 28, color: Colors.textPrimary, marginTop: 34, marginBottom: 14 },
  card: { flex: 1, flexDirection: "row", gap: 14, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  cardTitle: { fontFamily: Fonts.heading, fontSize: 16, color: Colors.textPrimary, marginBottom: 3 },
  text: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.textSecondary },
  group: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginBottom: 8 },
  exams: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  exam: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, overflow: "hidden" },
  small: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 20, color: Colors.textSecondary },
  step: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepNum: { width: 30, height: 30, borderRadius: 15, lineHeight: 30, textAlign: "center", fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.orangeSoft, overflow: "hidden" },
  stepText: { flex: 1, fontFamily: Fonts.medium, fontSize: 15, color: Colors.textPrimary },
});
