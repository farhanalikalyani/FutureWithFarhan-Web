import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CONTACT } from "../../constants/contact";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import LinkButton from "../ui/LinkButton";

const BENEFITS = ["Official FWF announcements", "Exam updates and admission dates", "Study guidance and resources"];

// The quiet invitation on Home. The links come only from constants/contact.js.
// With a channel link, the channel comes first and the group is the second choice.
export default function OfficialCommunity({ style }) {
  if (!CONTACT.whatsappCommunity) return null;
  const channel = CONTACT.whatsappAnnouncements;
  return (
    <View style={[s.card, style]}>
      <Text style={s.title} accessibilityRole="header" aria-level={2}>Official FWF Student Community</Text>
      <Text style={s.text}>A WhatsApp group run by the FWF team for students preparing for entry tests.</Text>
      <View style={{ gap: 6, marginTop: 10 }}>
        {BENEFITS.map((b) => (
          <View key={b} style={s.row}>
            <Ionicons name="checkmark" size={16} color={Colors.success} />
            <Text style={s.benefit}>{b}</Text>
          </View>
        ))}
      </View>
      {!!channel && (
        <>
          <LinkButton url={channel} label="Follow the official channel" icon="megaphone-outline" color="transparent" textColor={Colors.textPrimary} style={s.btn} />
          <Text style={s.note}>Announcements only. Other followers cannot see your phone number.</Text>
        </>
      )}
      <View style={s.privacy}>
        <Ionicons name="eye-outline" size={16} color={Colors.textSecondary} />
        <Text style={s.privacyText}>If you join the group, other members can see your phone number.</Text>
      </View>
      <LinkButton url={CONTACT.whatsappCommunity} label="Open WhatsApp group" icon="logo-whatsapp" color="transparent" textColor={Colors.textPrimary} style={s.btn} />
      <Text style={s.note}>Free and optional. FWF works fully without it, and announcements are posted here too.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { padding: 16, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  title: { fontFamily: Fonts.heading, fontSize: 17, color: Colors.textPrimary },
  text: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.textSecondary, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  benefit: { flex: 1, fontFamily: Fonts.regular, fontSize: 14, color: Colors.textPrimary },
  btn: { marginTop: 14, alignSelf: "flex-start", borderWidth: 1, borderColor: Colors.border },
  privacy: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 12 },
  privacyText: { flex: 1, fontFamily: Fonts.medium, fontSize: 13, lineHeight: 18, color: Colors.textPrimary },
  note: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 18, color: Colors.textSecondary, marginTop: 10 },
});
