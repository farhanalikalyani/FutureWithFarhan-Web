import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import WhatsAppCard from "../../components/community/WhatsAppCard";
import FeedbackSection from "../../components/community/FeedbackSection";
import LinkButton from "../../components/ui/LinkButton";
import SiteFooter from "../../components/ui/SiteFooter";
import { shadowSm } from "../../components/ui/Cards";
import { CONTACT, MAILTO } from "../../constants/contact";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

// Feedback, contributions and contact. Opens without logging in.
export default function FeedbackScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pad = width < 600 ? 16 : 24;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.background }} contentContainerStyle={[s.page, { padding: pad, paddingTop: insets.top + pad }]}>
      <Text style={s.h1} accessibilityRole="header">Feedback and contact</Text>
      <Text style={s.sub}>Help improve FWF, share your notes, or talk to us.</Text>
      <FeedbackSection showRules style={{ marginTop: 20 }} />
      <WhatsAppCard style={{ marginTop: 20 }} />
      <View style={[s.contact, shadowSm]}>
        <Text style={s.h2} accessibilityRole="header" aria-level={2}>Contact us</Text>
        <Text style={s.text}>For account help, privacy requests or anything else, email us.</Text>
        <Text style={s.email} selectable>{CONTACT.email}</Text>
        <LinkButton url={MAILTO} label="Email FWF" icon="mail-outline" color="#173746" style={s.btn} />
      </View>
      <SiteFooter />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { paddingBottom: 32, maxWidth: 900, width: "100%", alignSelf: "center" },
  h1: { fontFamily: Fonts.headingBold, fontSize: 26, color: Colors.textPrimary },
  sub: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22, color: Colors.textPrimary, marginTop: 4 },
  contact: { marginTop: 20, padding: 20, borderRadius: 22, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  h2: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  text: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.textPrimary, marginTop: 6 },
  email: { fontFamily: Fonts.semiBold, fontSize: 16, color: Colors.textPrimary, marginTop: 10 },
  btn: { marginTop: 14, alignSelf: "flex-start", borderWidth: 1, borderColor: "#2B5669" },
});
