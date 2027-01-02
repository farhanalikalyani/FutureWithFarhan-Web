// Today's missions, each measured from server-written activity.
// Each mission is a tinted tile: a coloured icon, the task, a thick progress bar and a count chip.
import { View, Text, Pressable, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;

// Look per mission kind: icon and accent colour.
const KIND = {
  goal: { icon: "flash", color: Colors.orange },
  mistakes: { icon: "refresh", color: Colors.accents.purple },
  weak: { icon: "trending-up", color: Colors.accents.blue },
  mock: { icon: "timer-outline", color: Colors.accents.indigo },
};
const kindOf = (id) => KIND[String(id).split("-")[0]] || { icon: "star", color: Colors.orange };

export default function MissionList({ missions, onOpen }) {
  return (
    <View style={{ gap: 10 }}>
      {missions.map((m) => {
        const k = kindOf(m.id);
        const color = m.done ? Colors.success : k.color;
        const pct = Math.max(0, Math.min(1, m.target ? m.value / m.target : 0));
        return (
          <Pressable
            key={m.id}
            onPress={() => onOpen(m.route)}
            style={({ hovered, pressed }) => [
              s.tile,
              { backgroundColor: color + (m.done ? "12" : "0D"), borderColor: color + "33" },
              (hovered || pressed) && { borderColor: color + "88", transform: [{ translateY: -1 }] },
              webPress,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`${m.title}, ${Math.min(m.value, m.target)} of ${m.target}${m.done ? ", done" : ""}`}
          >
            <View style={[s.icon, { backgroundColor: color }]}>
              <Ionicons name={m.done ? "checkmark" : k.icon} size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
              <View style={s.head}>
                <Text style={[s.title, m.done && { color: Colors.textSecondary }]}>{m.title}</Text>
                <View style={[s.chip, { backgroundColor: color + "22" }]}>
                  <Text style={[s.chipText, { color }]}>
                    {m.done ? "Done" : `${Math.min(m.value, m.target)}/${m.target}`}
                  </Text>
                </View>
              </View>
              <View style={s.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}>
                <View style={[s.fill, { width: `${Math.max(pct * 100, pct > 0 ? 6 : 0)}%`, backgroundColor: color }]} />
              </View>
              {!!m.detail && <Text style={s.detail}>{m.detail}</Text>}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

// Summary strip: "2 of 3 done" with one segment per mission and a short encouragement.
export function MissionSummary({ missions }) {
  const done = missions.filter((m) => m.done).length;
  const total = missions.length;
  const msg = total === 0 ? "Nothing planned today."
    : done === total ? "All done for today. Great work!"
    : done === 0 ? "Pick one to start. Small steps count."
    : `${total - done} to go. Keep the momentum.`;
  return (
    <View style={s.summary}>
      <View style={s.summaryTop}>
        <Text style={s.summaryCount}>
          <Text style={{ color: Colors.orangeText }}>{done}</Text>
          <Text style={{ color: Colors.textMuted }}> / {total}</Text>
        </Text>
        <Text style={s.summaryMsg}>{msg}</Text>
      </View>
      <View style={s.segments}>
        {missions.map((m) => (
          <View key={m.id} style={[s.segment, { backgroundColor: m.done ? Colors.success : Colors.track }]} />
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  tile: { flexDirection: "row", gap: 12, alignItems: "flex-start", padding: 12, borderRadius: 16, borderWidth: 1 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  head: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  title: { flex: 1, fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, color: Colors.textPrimary, lineHeight: 20 },
  chip: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  chipText: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.bold },
  track: { height: 8, borderRadius: 999, backgroundColor: Colors.track, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 999 },
  detail: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, color: Colors.textSecondary, lineHeight: 17 },
  summary: { marginBottom: 14, gap: 10 },
  summaryTop: { flexDirection: "row", alignItems: "baseline", gap: 10, flexWrap: "wrap" },
  summaryCount: { fontSize: 26, fontFamily: Fonts.bold },
  summaryMsg: { flex: 1, fontSize: Fonts.sizes.sm, fontFamily: Fonts.medium || Fonts.regular, color: Colors.textSecondary },
  segments: { flexDirection: "row", gap: 6 },
  segment: { flex: 1, height: 6, borderRadius: 999 },
});
