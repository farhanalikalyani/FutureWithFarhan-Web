import { Linking, Platform, Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress } from "./Cards";

// Props that make any Pressable a real link. On the web it can be opened in a new
// tab, copied or read by a screen reader; email links stay in the same tab.
export function linkProps(url, label) {
  const access = { accessibilityRole: "link", accessibilityLabel: label };
  if (Platform.OS !== "web") return { ...access, onPress: () => Linking.openURL(url).catch(() => {}) };
  if (url.startsWith("mailto:")) return { ...access, href: url };
  return { ...access, accessibilityLabel: label + " (opens in a new tab)", href: url, hrefAttrs: { target: "_blank", rel: "noopener noreferrer" } };
}

export default function LinkButton({ url, label, icon, color, textColor = "#FFFFFF", style }) {
  return (
    <Pressable
      {...linkProps(url, label)}
      style={({ hovered, pressed, focused }) => [s.btn, { backgroundColor: color }, webPress, (hovered || pressed) && { opacity: 0.9 }, focused && focusRing, style]}
    >
      {!!icon && <Ionicons name={icon} size={20} color={textColor} />}
      <Text style={[s.text, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 48, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12 },
  text: { fontFamily: Fonts.semiBold, fontSize: 15, flexShrink: 1, textAlign: "center" },
});
