import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { SectionHeader, Skeleton, shadowSm, webPress, focusRing } from "../ui/Cards";
import { daysUntil, countdownLabel, fmt12, formatLong } from "./helpers";

const CAT_COLOR = {
  Exam: "#E5484D", Test: Colors.orange, Lesson: Colors.primary,
  Admission: "#3B82F6", Scholarship: Colors.success,
};

const DEADLINE = ["Admission", "Scholarship"];

export default function Upcoming({ items, loading, onOpen }) {
  return (
    <View>
      <SectionHeader title="Upcoming" />
      {loading ? (
        <View style={{ gap: 8 }}><Skeleton height={52} radius={14} /><Skeleton height={52} radius={14} /></View>
      ) : items.length === 0 ? (
        <View style={[s.empty, shadowSm]}>
          <Ionicons name="time-outline" size={22} color={Colors.orange} />
          <Text style={s.emptyText} numberOfLines={2}>
            No tests, exams or deadlines coming up. Schedule a session or check exam guides.
          </Text>
          <Pressable onPress={() => onOpen("/exams")} accessibilityRole="button" style={({ focused }) => [focused && focusRing, webPress]}>
            <Text style={s.emptyLink}>Exams</Text>
          </Pressable>
        </View>
      ) : (
        items.map((u) => {
          const color = CAT_COLOR[u.category] || Colors.primary;
          const n = daysUntil(u.date);
          const label = n === 0 && u.time ? "Today " + fmt12(u.time) : countdownLabel(n);
          return (
            <Pressable
              key={u.key}
              onPress={() => onOpen(u.route)}
              accessibilityRole="button"
              accessibilityLabel={u.title + ", " + u.category + ", " + label}
              style={({ hovered, focused }) => [s.row, shadowSm, hovered && { backgroundColor: Colors.hover }, focused && focusRing, webPress]}
            >
              <View style={[s.dot, { backgroundColor: color }]} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.title} numberOfLines={4}>{u.title}</Text>
                <Text style={s.meta}>{u.category}  |  {DEADLINE.includes(u.category) ? "Until " : ""}{formatLong(u.date)}{u.tentative ? " (tentative)" : ""}</Text>
              </View>
              <View style={s.pill}><Text style={s.pillText}>{label}</Text></View>
            </Pressable>
          );
        })
      )}
      {!loading && items.some((u) => DEADLINE.includes(u.category)) && (
        <Text style={s.confirm}>Dates can change. Confirm on the official page before you apply.</Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  title: { fontFamily: Fonts.semiBold, fontSize: 14, lineHeight: 20, color: Colors.textPrimary },
  meta: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 17, color: Colors.textSecondary, marginTop: 1 },
  pill: { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  pillText: { fontFamily: Fonts.semiBold, fontSize: 11, color: "#FFFFFF" },
  confirm: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 18, color: Colors.textSecondary },
  empty: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 12 },
  emptyText: { flex: 1, fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
  emptyLink: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.orangeText },
});