import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CONTACT } from "../../constants/contact";
import { Fonts } from "../../constants/fonts";
import LinkButton from "../ui/LinkButton";

const TOPICS = ["University admissions", "Entrance exams", "Preparation strategies", "Educational resources", "Opportunities"];
const GREEN = "#25D366";

// Invitation to the student WhatsApp group. It is part of the page, never a popup.
// compact: a short version for pages that have their own content.
export default function WhatsAppCard({ compact = false, style }) {
  if (!CONTACT.whatsappCommunity) return null;
  return (
    <View style={[s.card, compact && s.cardCompact, style]}>
      {!compact && <Ionicons name="logo-whatsapp" size={150} color={GREEN} style={s.deco} />}
      <View style={s.main}>
        <View style={s.head}>
          <View style={s.icon}><Ionicons name="logo-whatsapp" size={24} color="#0F2630" /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            {!compact && <Text style={s.kicker}>STUDENT COMMUNITY</Text>}
            <Text style={[s.title, compact && s.titleCompact]} accessibilityRole="header" aria-level={2}>
              {compact ? "Also on WhatsApp" : "Join the FWF community on WhatsApp"}
            </Text>
          </View>
        </View>
        <Text style={s.text}>
          {compact
            ? "Discuss admissions, entrance exams and resources with other students."
            : "You don't have to prepare alone. Ask questions, share what works and learn with other students."}
        </Text>
        {!compact && (
          <View style={s.topics}>
            {TOPICS.map((t) => <View key={t} style={s.topic}><Text style={s.topicText}>{t}</Text></View>)}
          </View>
        )}
      </View>
      <View style={[s.actions, compact && s.actionsCompact]}>
        <LinkButton url={CONTACT.whatsappCommunity} label="Join WhatsApp Community" icon="logo-whatsapp" color={GREEN} textColor="#0F2630" />
        {!compact && !!CONTACT.whatsappAnnouncements && (
          <LinkButton url={CONTACT.whatsappAnnouncements} label="Get FWF announcements" icon="megaphone-outline" color="#2B5669" />
        )}
        {!compact && <Text style={s.note}>Free and optional. Other members of a WhatsApp group can see your phone number.</Text>}
      </View>
    </View>
  );
}

// Fixed dark colors, so the card looks the same in light and dark mode.
const s = StyleSheet.create({
  card: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 18, marginTop: 16, padding: 20, borderRadius: 22, backgroundColor: "#173746", borderWidth: 1, borderColor: "#2B5669", overflow: "hidden" },
  cardCompact: { gap: 12, marginTop: 0, padding: 14, borderRadius: 16 },
  deco: { position: "absolute", right: -30, bottom: -36, opacity: 0.1 },
  main: { flexGrow: 1, flexShrink: 1, flexBasis: 270, minWidth: 0 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: GREEN, alignItems: "center", justifyContent: "center" },
  kicker: { fontFamily: Fonts.semiBold, fontSize: 11, letterSpacing: 0.8, color: "#7FE3A8", marginBottom: 2 },
  title: { fontFamily: Fonts.headingBold, fontSize: 19, lineHeight: 25, color: "#FFFFFF" },
  titleCompact: { fontSize: 16, lineHeight: 21 },
  text: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: "#DCE7EC", marginTop: 10 },
  topics: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 },
  topic: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: "#24495A" },
  topicText: { fontFamily: Fonts.medium, fontSize: 12, color: "#FFFFFF" },
  actions: { flexGrow: 1, flexShrink: 1, flexBasis: 270, minWidth: 0, gap: 8 },
  actionsCompact: { flexGrow: 0, flexBasis: 270 },
  note: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 17, color: "#C3D3DA", textAlign: "center" },
});
