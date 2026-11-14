import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { SectionHeader, EmptyBlock, Skeleton, shadowSm, webPress, focusRing } from "../ui/Cards";
import { LEARNING_ROUTES, findItem } from "../nav/navItems";
import { timeAgo } from "./helpers";

export default function ContinueLearning({ visits, lastResult, loading, onOpen }) {
  const recent = (visits || [])
    .filter((v) => LEARNING_ROUTES.includes(v.route))
    .slice(0, 3)
    .map((v) => ({ item: findItem(v.route), at: new Date(v.at) }))
    .filter((x) => x.item);

  const hasAnything = recent.length > 0 || !!lastResult;

  return (
    <View>
      <SectionHeader title="Continue learning" />
      {loading ? (
        <View style={{ gap: 10 }}><Skeleton height={68} radius={16} /><Skeleton height={68} radius={16} /></View>
      ) : !hasAnything ? (
        <EmptyBlock icon="book-outline" title="Nothing to continue yet" text="Open a learning resource and it will show up here so you can pick up where you left off.">
          <View style={s.ctaRow}>
            {[{ label: "Browse notes", route: "/notes" }, { label: "Past papers", route: "/papers" }, { label: "Practice MCQs", route: "/mcqs" }].map((c) => (
              <Pressable key={c.route} onPress={() => onOpen(c.route)} accessibilityRole="button" style={({ hovered, focused }) => [s.ghost, hovered && { backgroundColor: Colors.cream }, focused && focusRing, webPress]}>
                <Text style={s.ghostText}>{c.label}</Text>
              </Pressable>
            ))}
          </View>
        </EmptyBlock>
      ) : (
        <View style={{ gap: 10 }}>
          {recent.map(({ item, at }, idx) => (
            <View key={item.name} style={[s.card, shadowSm]}>
              <View style={[s.icon, { backgroundColor: item.color + "1A" }]}>
                <Ionicons name={item.icon + "-outline"} size={20} color={item.color} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.title} numberOfLines={1}>{item.label}</Text>
                <Text style={s.meta} numberOfLines={1}>{idx === 0 ? "Last opened " : "Opened "}{timeAgo(at)}</Text>
              </View>
              <Pressable
                onPress={() => onOpen("/" + item.name)}
                accessibilityRole="button"
                accessibilityLabel={"Resume " + item.label}
                style={({ hovered, focused }) => [s.resume, hovered && { backgroundColor: Colors.orangeDark }, focused && focusRing, webPress]}
              >
                <Text style={s.resumeText}>Resume</Text>
              </Pressable>
            </View>
          ))}
          {!!lastResult && (
            <View style={[s.card, shadowSm, { alignItems: "flex-start" }]}>
              <View style={[s.icon, { backgroundColor: Colors.orange + "1A" }]}>
                <Ionicons name="clipboard-outline" size={20} color={Colors.orange} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.title} numberOfLines={1}>Last test: {lastResult.examName || "Mock test"}</Text>
                <Text style={s.meta}>Score {Number(lastResult.score) || 0}%  |  {timeAgo(lastResult.when)}</Text>
                <View style={s.track}><View style={[s.fill, { width: Math.min(100, Number(lastResult.score) || 0) + "%" }]} /></View>
              </View>
              <Pressable
                onPress={() => onOpen("/results")}
                accessibilityRole="button"
                accessibilityLabel="Review results"
                style={({ hovered, focused }) => [s.ghost, hovered && { backgroundColor: Colors.cream }, focused && focusRing, webPress]}
              >
                <Text style={s.ghostText}>Review</Text>
              </Pressable>
            </View>
          )}
          <Text style={s.note}>Recent screens are remembered on this device.</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 12 },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  meta: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  resume: { height: 34, paddingHorizontal: 14, borderRadius: 10, backgroundColor: Colors.orange, alignItems: "center", justifyContent: "center" },
  resumeText: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.white },
  ghost: { height: 34, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  ghostText: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.textPrimary },
  ctaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14, justifyContent: "center" },
  track: { height: 6, borderRadius: 3, backgroundColor: "#EEF1F5", overflow: "hidden", marginTop: 8 },
  fill: { height: 6, borderRadius: 3, backgroundColor: Colors.orange },
  note: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted },
});