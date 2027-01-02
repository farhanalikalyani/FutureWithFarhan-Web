import { View, Text, Pressable, Linking, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { SectionHeader, Skeleton, webPress, focusRing } from "../ui/Cards";
import { LEARNING_ROUTES, findItem, routeFor } from "../nav/navItems";
import { timeAgo } from "./helpers";

// Up to two places to pick up from: a test left open, the last note, paper or
// video, then the last page visited on this device.
export default function ContinueLearning({ visits, sessions, lastResource, loading, onOpen }) {
  const res = lastResource && lastResource.title ? lastResource : null;
  const rows = [
    ...(sessions || []).map((a) => {
      const over = a.endsAt && a.endsAt < Date.now();
      return {
        key: a.id, icon: "timer", color: Colors.orange, title: `${a.shortName}: ${a.variantName}`,
        meta: over ? "Time is over. Your result is ready." : `Unfinished test${a.endsAt ? `, about ${Math.max(1, Math.round((a.endsAt - Date.now()) / 60000))} min left` : ""}`,
        action: over ? "See result" : "Resume", open: () => onOpen(`/exam-room?session=${a.id}`),
      };
    }),
    res && {
      key: "resource", icon: findItem(res.route)?.icon || "book", color: findItem(res.route)?.color || Colors.orange, title: res.title,
      meta: [findItem(res.route)?.label || "Resource", res.subject, `opened ${timeAgo(new Date(res.at))}`].filter(Boolean).join(", "),
      action: "Open", open: () => (res.url && res.route === "videos" ? Linking.openURL(res.url) : onOpen("/" + res.route)),
    },
    ...(visits || []).filter((v) => LEARNING_ROUTES.includes(v.route) && v.route !== res?.route && findItem(v.route)).map((v) => {
      const item = findItem(v.route);
      return { key: v.route, icon: item.icon, color: item.color, title: item.label, meta: `Opened ${timeAgo(new Date(v.at))}`, action: "Open", open: () => onOpen(routeFor(v.route)) };
    }),
  ].filter(Boolean).slice(0, 2);

  return (
    <View>
      <SectionHeader title="Continue learning" />
      {loading ? <Skeleton height={68} radius={16} /> : !rows.length ? (
        <Text style={s.none}>Nothing opened yet. Your last note, paper or test will wait for you here.</Text>
      ) : (
        <View style={s.card}>
          {rows.map((r, i) => (
            <Pressable key={r.key} onPress={r.open} accessibilityRole="button" accessibilityLabel={`${r.action}: ${r.title}`} style={({ hovered, focused }) => [s.row, i > 0 && s.line, hovered && { backgroundColor: Colors.hover }, webPress, focused && focusRing]}>
              <View style={[s.icon, { backgroundColor: r.color + "1A" }]}><Ionicons name={r.icon + "-outline"} size={20} color={r.color} /></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.title} numberOfLines={4}>{r.title}</Text>
                <Text style={s.meta} numberOfLines={2}>{r.meta}</Text>
              </View>
              <Text style={s.action}>{r.action}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, minHeight: 68 },
  line: { borderTopWidth: 1, borderTopColor: Colors.border },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  meta: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  action: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.primary },
  none: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.textSecondary },
});
