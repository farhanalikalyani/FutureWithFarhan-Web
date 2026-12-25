import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { useInstall } from "../../utils/install";
import { focusRing, webPress } from "./Cards";

const KEY = "fwf_install_hidden";

// Home page card. Shown only when the browser can install the site right away,
// and never again once the student closes it. Profile keeps a permanent option.
export default function InstallCard() {
  const { installed, ready, install } = useInstall();
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    try { setHidden(window.localStorage.getItem(KEY) === "1"); } catch (e) { setHidden(false); }
  }, []);
  if (hidden || installed || !ready) return null;

  function close() {
    setHidden(true);
    try { window.localStorage.setItem(KEY, "1"); } catch (e) { /* storage unavailable: hidden until reload */ }
  }

  return (
    <View style={s.card}>
      <Ionicons name="download-outline" size={20} color={Colors.primary} />
      <View style={s.body}>
        <Text style={s.title}>Install FWF on this device</Text>
        <Text style={s.text}>Open it from its own icon. It still needs internet.</Text>
      </View>
      <Pressable onPress={install} accessibilityRole="button" style={({ focused }) => [s.btn, webPress, focused && focusRing]}>
        <Text style={s.btnText}>Install</Text>
      </Pressable>
      <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close install message" hitSlop={8} style={({ focused }) => [s.close, webPress, focused && focusRing]}>
        <Ionicons name="close" size={18} color={Colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 16, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  body: { flex: 1, minWidth: 0 },
  title: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  text: { fontFamily: Fonts.regular, fontSize: 12.5, color: Colors.textSecondary, marginTop: 2, lineHeight: 18 },
  btn: { backgroundColor: Colors.orange, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9 },
  btnText: { fontFamily: Fonts.semiBold, fontSize: 13, color: "#FFFFFF" },
  close: { padding: 4 },
});
