import { View, Text, Pressable, Linking, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { SectionHeader, EmptyBlock, Skeleton, shadowSm, webPress, focusRing } from "../ui/Cards";
import { LEARNING_ROUTES, findItem } from "../nav/navItems";
import { timeAgo } from "./helpers";

export default function ContinueLearning({ visits, lastResult, lastResource, loading, onOpen }) {
  const res = lastResource && lastResource.title ? lastResource : null;
  const resItem = res ? findItem(res.route) : null;

  const recent = (visits || [])
    .filter((v) => LEARNING_ROUTES.includes(v.route) && !(res && v.route === res.route))
    .slice(0, res ? 2 : 3)
    .map((v) => ({ item: findItem(v.route), at: new Date(v.at) }))
    .filter((x) => x.item);

  const hasAnything = recent.length > 0 || !!lastResult || !!res;

  function resume() {
    if (res.url && res.route === "videos") Linking.openURL(res.url);
    else onOpen("/" + res.route);
  }

  return (
    <View>
      <SectionHeader title="Continue learning" />
      {loading ? (
        <View style={{ gap: 10 }}><Skeleton height={68} radius={16} /><Skeleton height={68} radius={16} /></View>
      ) : !hasAnything ? (
        <EmptyBlock icon="book-outline" title="Nothing to continue yet" text="Open a note, paper or video and it will show up here so you can pick up where you left off.">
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
          {!!res && (
            <View style={[s.card, shadowSm, s.featured]}>
              <View style={[s.icon, { backgroundColor: (resItem ? resItem.color : Colors.orange) + "1A" }]}>
                <Ionicons name={(resItem ? resItem.icon : "book") + "-outline"} size={20} color={resItem ? resItem.color : Colors.orange} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.title} numberOfLines={1}>{res.title}</Text>
                <Text style={s.meta} numberOfLines={1}>
                  {resItem ? resItem.label : "Resource"}{res.subject ? "  |  " + res.subject : ""}  |  opened {timeAgo(new Date(res.at))}
                </Text>
              </View>
              <Pressable
                onPress={resume}
                accessibilityRole="button"
                accessibilityLabel={"Resume " + res.title}
                style={({ hovered, focused }) => [s.resume, hovered && { backgroundColor: Colors.orangeDark }, focused && focusRing, webPress]}
              >
                <Text style={s.resumeText}>Resume</Text>
              </Pressable>
            </View>
          )}
          {recent.map(({ item, at }) => (
            <View key={item.name} style={[s.card, shadowSm]}>
              <View style={[s.icon, { backgroundColor: item.color + "1A" }]}>
                <Ionicons name={item.icon + "-outline"} size={20} color={item.color} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.title} numberOfLines={1}>{item.label}</Text>
                <Text style={s.meta} numberOfLines={1}>Opened {timeAgo(at)}</Text>
              </View>
              <Pressable
                onPress={() => onOpen("/" + item.name)}
                accessibilityRole="button"
                accessibilityLabel={"Resume " + item.label}
                style={({ hovered, focused }) => [s.ghost, hovered && { backgroundColor: Colors.cream }, focused && focusRing, webPress]}
              >
                <Text style={s.ghostText}>Open</Text>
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
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 12 },
  featured: { borderColor: Colors.creamBorder, backgroundColor: Colors.cream },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  meta: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  resume: { height: 34, paddingHorizontal: 14, borderRadius: 10, backgroundColor: Colors.orange, alignItems: "center", justifyContent: "center" },
  resumeText: { fontFamily: Fonts.semiBold, fontSize: 12, color: "#FFFFFF" },
  ghost: { height: 34, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  ghostText: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.textPrimary },
  ctaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14, justifyContent: "center" },
  track: { height: 6, borderRadius: 3, backgroundColor: Colors.track, overflow: "hidden", marginTop: 8 },
  fill: { height: 6, borderRadius: 3, backgroundColor: Colors.orange },
});