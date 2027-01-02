import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CONTACT } from "../../constants/contact";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import LinkButton from "../ui/LinkButton";
import { shadowSm } from "../ui/Cards";

const WAYS = [
  { icon: "chatbubble-ellipses-outline", color: "#3B82F6", text: "Share suggestions and feedback" },
  { icon: "library-outline", color: "#20A779", text: "Request notes, past papers, MCQs and other resources" },
  { icon: "cloud-upload-outline", color: "#8B5CF6", text: "Contribute your own study notes and materials" },
  { icon: "flag-outline", color: "#EF4444", text: "Report incorrect information or technical problems" },
  { icon: "bulb-outline", color: "#D98A00", text: "Suggest new features and improvements" },
];

const RULES = [
  "Only submit material that you own or have permission to share.",
  "Do not submit copyrighted books, unauthorized paid-course material, private documents or anyone's personal information.",
  "FWF reviews every submission before publishing, and may reject it or ask for corrections.",
  "Accepted contributions may help students across Pakistan. Sending material does not guarantee that it is published, and contributions are not paid.",
];

// The form itself is the official Google Form; FWF collects nothing here.
// showRules: the full contribution rules (the feedback page). Home links to them.
export default function FeedbackSection({ showRules = false, onRules, style }) {
  return (
    <View style={[s.card, shadowSm, style]}>
      <Text style={s.title} accessibilityRole="header" aria-level={2}>Your Voice Matters <Text style={{ color: Colors.orangeText }}>|</Text> Help Us Improve FWF</Text>
      <Text style={s.lead}>We are building FWF with students, not just for students. Tell us what you need, and help the students who come after you.</Text>

      <View style={s.ways}>
        {WAYS.map((w) => (
          <View key={w.text} style={s.way}>
            <View style={[s.wayIcon, { backgroundColor: w.color + "1F" }]}><Ionicons name={w.icon} size={18} color={w.color} /></View>
            <Text style={s.wayText}>{w.text}</Text>
          </View>
        ))}
      </View>

      {showRules ? (
        <View style={s.rules}>
          <Text style={s.rulesTitle} accessibilityRole="header" aria-level={3}>Before you contribute material</Text>
          {RULES.map((r) => (
            <View key={r} style={s.rule}>
              <Ionicons name="checkmark-circle" size={17} color={Colors.success} style={{ marginTop: 2 }} />
              <Text style={s.ruleText}>{r}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={s.short}>
          Contributing notes? Share only what you own or have permission to share. We review everything before publishing.{" "}
          <Text onPress={onRules} accessibilityRole="link" style={s.link}>Read the contribution rules</Text>
        </Text>
      )}

      <LinkButton url={CONTACT.feedbackForm} label="Share Feedback & Contribute" icon="create-outline" color="#C2410C" style={s.btn} />
      <Text style={s.note}>Opens our Google Form in a new tab.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: Colors.cream, borderRadius: 22, borderWidth: 1, borderColor: Colors.creamBorder, padding: 20 },
  title: { fontFamily: Fonts.headingBold, fontSize: 22, lineHeight: 29, color: Colors.textPrimary },
  lead: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 23, color: Colors.textPrimary, marginTop: 8, maxWidth: 680 },
  ways: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 16 },
  way: { flexGrow: 1, flexShrink: 1, flexBasis: 250, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 14, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  wayIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  wayText: { flex: 1, minWidth: 0, fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20, color: Colors.textPrimary },
  rules: { marginTop: 20, gap: 8 },
  rulesTitle: { fontFamily: Fonts.heading, fontSize: 16, color: Colors.textPrimary, marginBottom: 2 },
  rule: { flexDirection: "row", gap: 8 },
  ruleText: { flex: 1, minWidth: 0, fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.textPrimary },
  short: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.textPrimary, marginTop: 16 },
  link: { fontFamily: Fonts.semiBold, textDecorationLine: "underline" },
  btn: { marginTop: 18, alignSelf: "flex-start", maxWidth: "100%" },
  note: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textPrimary, opacity: 0.8, marginTop: 8 },
});
