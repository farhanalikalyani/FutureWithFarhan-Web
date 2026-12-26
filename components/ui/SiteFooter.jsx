import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { CONTACT, MAILTO } from "../../constants/contact";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress } from "./Cards";
import { linkProps } from "./LinkButton";

function Item({ label, ...props }) {
  return (
    <Pressable {...props} style={({ focused }) => [s.item, webPress, focused && focusRing]}>
      {({ hovered }) => <Text style={[s.itemText, hovered && { textDecorationLine: "underline" }]}>{label}</Text>}
    </Pressable>
  );
}

export default function SiteFooter({ style }) {
  const router = useRouter();
  const go = (route, label) => ({ label, accessibilityRole: "link", onPress: () => router.push(route) });
  return (
    <View style={[s.footer, style]}>
      <Text style={s.brand}>Future With Farhan (FWF)</Text>
      <Text style={s.tag}>Your Future, Our Mission!</Text>
      <View style={s.row}>
        {!!CONTACT.whatsappCommunity && <Item label="WhatsApp community" {...linkProps(CONTACT.whatsappCommunity, "WhatsApp community")} />}
        <Item {...go("/feedback", "Feedback and contact")} />
        <Item {...go("/privacy", "Privacy policy")} />
      </View>
      <Item label={CONTACT.email} {...linkProps(MAILTO, "Email " + CONTACT.email)} />
    </View>
  );
}

const s = StyleSheet.create({
  footer: { marginTop: 32, paddingTop: 20, borderTopWidth: 1, borderTopColor: Colors.border, alignItems: "center" },
  brand: { fontFamily: Fonts.heading, fontSize: 15, color: Colors.textPrimary, textAlign: "center" },
  tag: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textPrimary, opacity: 0.8, marginTop: 2, marginBottom: 6 },
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: 18 },
  item: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4, borderRadius: 6 },
  itemText: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.textPrimary, textAlign: "center" },
});
