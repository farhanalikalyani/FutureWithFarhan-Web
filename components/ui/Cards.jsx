import { useState, useEffect, useRef, Children } from "react";
import { View, Text, Pressable, Platform, Animated, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { useReducedMotion } from "./motion";

export const shadowSm = Platform.select({
  web: { boxShadow: "0 1px 2px rgba(23,43,54,0.05), 0 2px 8px rgba(23,43,54,0.04)" },
  default: { elevation: 1 },
});

export const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;

export const focusRing =
  Platform.OS === "web"
    ? { outlineWidth: 2, outlineStyle: "solid", outlineColor: Colors.orange, outlineOffset: 2 }
    : null;

const hoverLift = Platform.select({
  web: { boxShadow: "0 10px 24px rgba(23,43,54,0.10)", transform: [{ translateY: -2 }] },
  default: null,
});

export function FeatureCard({ icon, title, description, color = Colors.primary, onPress }) {
  const reduced = useReducedMotion();
  const transition =
    Platform.OS === "web" && !reduced
      ? { transitionProperty: "transform, box-shadow", transitionDuration: "160ms" }
      : null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ hovered, pressed, focused }) => [
        styles.card, shadowSm, webPress, transition,
        hovered && hoverLift,
        pressed && { opacity: 0.92 },
        focused && focusRing,
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: color + "1A" }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.title} numberOfLines={2}>{title}</Text>
      {!!description && <Text style={styles.desc} numberOfLines={3}>{description}</Text>}
    </Pressable>
  );
}

export function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle} accessibilityRole="header">{title}</Text>
      {!!actionLabel && (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({ focused }) => [focused && focusRing, webPress]}
        >
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

// Measures its own width and picks the number of columns, so no fixed breakpoints.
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
        <Ionicons name={icon} size={26} color={Colors.orange} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {!!text && <Text style={styles.emptyText}>{text}</Text>}
      {children}
    </View>
  );
}

export function Skeleton({ width = "100%", height = 16, radius = 8, style }) {
  const reduced = useReducedMotion();
  const o = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    if (reduced) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 1, duration: 800, useNativeDriver: false }),
        Animated.timing(o, { toValue: 0.5, duration: 800, useNativeDriver: false }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, o]);
  return (
    <Animated.View
      style={[{ width, height, borderRadius: radius, backgroundColor: Colors.border, opacity: reduced ? 0.7 : o }, style]}
    />
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.white, borderRadius: 18, borderWidth: 1, borderColor: Colors.border, padding: 14, minHeight: 112 },
  iconBox: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  title: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  desc: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 3, lineHeight: 17 },
  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  sectionTitle: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  sectionAction: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.orangeText },
  empty: { backgroundColor: Colors.white, borderRadius: 18, borderWidth: 1, borderColor: Colors.border, padding: 24, alignItems: "center" },
  emptyIcon: { width: 52, height: 52, borderRadius: 18, backgroundColor: Colors.cream, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  emptyTitle: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary, textAlign: "center" },
  emptyText: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, textAlign: "center", marginTop: 4, lineHeight: 19 },
});