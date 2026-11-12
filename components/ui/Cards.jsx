import { useState, Children } from "react";
import { View, Text, Pressable, Platform, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

export const shadowSm = Platform.select({
  web: { boxShadow: "0 1px 2px rgba(23,36,59,0.06), 0 1px 3px rgba(23,36,59,0.04)" },
  default: { elevation: 1 },
});

const webOnly =
  Platform.OS === "web"
    ? { cursor: "pointer", transitionProperty: "transform, box-shadow", transitionDuration: "150ms" }
    : null;

const hoverShadow = Platform.select({
  web: { boxShadow: "0 8px 20px rgba(23,36,59,0.10)", transform: [{ translateY: -2 }] },
  default: {},
});

export function FeatureCard({ icon, title, description, color = Colors.primary, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ hovered, pressed }) => [
        styles.card,
        shadowSm,
        hovered && hoverShadow,
        pressed && { opacity: 0.9 },
        webOnly,
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: color + "14" }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.title} numberOfLines={1}>{title}</Text>
      {!!description && <Text style={styles.desc} numberOfLines={2}>{description}</Text>}
    </Pressable>
  );
}

export function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle} accessibilityRole="header">{title}</Text>
      {!!actionLabel && (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={actionLabel}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

// Measures its own width and picks the number of columns, so no fixed breakpoints
export function ResponsiveGrid({ minItemWidth = 160, gap = 12, children }) {
  const [w, setW] = useState(0);
  const items = Children.toArray(children);
  const cols = w ? Math.max(1, Math.floor((w + gap) / (minItemWidth + gap))) : 1;
  const itemW = w ? Math.floor((w - gap * (cols - 1)) / cols) : undefined;

  return (
    <View
      onLayout={(e) => setW(Math.floor(e.nativeEvent.layout.width))}
      style={{ flexDirection: "row", flexWrap: "wrap", gap }}
    >
      {w > 0 && items.map((child, i) => (
        <View key={i} style={{ width: itemW }}>{child}</View>
      ))}
    </View>
  );
}

export function EmptyBlock({ icon = "albums-outline", title, text, children }) {
  return (
    <View style={[styles.empty, shadowSm]}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={26} color={Colors.textMuted} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {!!text && <Text style={styles.emptyText}>{text}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 14, minHeight: 110 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  title: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  desc: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 3, lineHeight: 17 },
  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  sectionTitle: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  sectionAction: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.primary },
  empty: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 24, alignItems: "center" },
  emptyIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center", marginBottom: 12 },
  emptyTitle: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary, textAlign: "center" },
  emptyText: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, textAlign: "center", marginTop: 4, lineHeight: 19 },
});