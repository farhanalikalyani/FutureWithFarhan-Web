import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CONTACT } from "../../constants/contact";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import LinkButton from "../ui/LinkButton";

const BENEFITS = ["Official FWF announcements", "Exam updates and admission dates", "Study guidance and resources"];

// The quiet invitation on Home. The link comes only from constants/contact.js.
export default function OfficialCommunity({ style }) {
  if (!CONTACT.whatsappCommunity) return null;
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
      <LinkButton url={CONTACT.whatsappCommunity} label="Open WhatsApp group" icon="logo-whatsapp" color="transparent" textColor={Colors.textPrimary} style={s.btn} />
      <Text style={s.note}>Free and optional. FWF works fully without it. Other members can see your phone number.</Text>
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
  note: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 18, color: Colors.textSecondary, marginTop: 10 },
});
