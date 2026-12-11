// Small shared pieces for the learning screens (notebook, progress, plan).
import { View, Text, Pressable, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;

export function ScreenHeader({ title, subtitle }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[ls.header, { paddingTop: insets.top + 28 }]}>
      <View style={ls.inner}>
        <Text style={ls.headerTitle} accessibilityRole="header">{title}</Text>
        {!!subtitle && <Text style={ls.headerSubtitle}>{subtitle}</Text>}
      </View>
    </View>
  );
}

export function Card({ title, right, children, style }) {
  return (
    <View style={[ls.card, style]}>
      {(title || right) && (
        <View style={ls.cardHead}>
          {!!title && <Text style={ls.cardTitle} accessibilityRole="header">{title}</Text>}
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

export function LinkButton({ label, onPress, icon = "arrow-forward", kind = "primary" }) {
  const primary = kind === "primary";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ hovered, pressed }) => [
        ls.btn,
        primary ? ls.btnPrimary : ls.btnGhost,
        hovered && { opacity: 0.9 },
        pressed && { opacity: 0.8 },
        webPress,
      ]}
    >
      <Text style={[ls.btnText, !primary && { color: Colors.primary }]}>{label}</Text>
      {!!icon && <Ionicons name={icon} size={14} color={primary ? "#FFFFFF" : Colors.primary} />}
    </Pressable>
  );
}

export function Bar({ value, color = Colors.primary }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <View style={ls.barTrack} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }}>
      <View style={[ls.barFill, { width: `${pct}%`, backgroundColor: color }]} />
    </View>
  );
}

export function Muted({ children, style }) {
  return <Text style={[ls.muted, style]}>{children}</Text>;
}

export const accuracyColor = (a) => (a >= 0.75 ? Colors.success : a >= 0.5 ? Colors.warning : Colors.error);

export const ls = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingBottom: 24, paddingHorizontal: 20 },
  inner: { width: "100%", maxWidth: 960, alignSelf: "center" },
  headerTitle: { color: "#FFFFFF", fontSize: Fonts.sizes.xxl, fontFamily: Fonts.heading },
  headerSubtitle: { color: "rgba(255,255,255,0.82)", fontSize: Fonts.sizes.sm, marginTop: 6, fontFamily: Fonts.regular },
  body: { width: "100%", maxWidth: 960, alignSelf: "center", padding: 16, paddingBottom: 48, gap: 14 },
  card: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.border,
  },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10, gap: 8 },
  cardTitle: { fontSize: Fonts.sizes.md, fontFamily: Fonts.bold, color: Colors.textPrimary, flexShrink: 1 },
  btn: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, alignSelf: "flex-start" },
  btnPrimary: { backgroundColor: Colors.primary },
  btnGhost: { backgroundColor: "transparent", borderWidth: 1, borderColor: Colors.border },
  btnText: { color: "#FFFFFF", fontFamily: Fonts.semiBold, fontSize: Fonts.sizes.sm },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: Colors.border, overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4 },
  muted: { color: Colors.textSecondary, fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, lineHeight: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.semiBold, color: Colors.textSecondary },
  chipTextActive: { color: "#FFFFFF" },
  label: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.semiBold, color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  value: { fontSize: Fonts.sizes.xl, fontFamily: Fonts.bold, color: Colors.textPrimary },
});
