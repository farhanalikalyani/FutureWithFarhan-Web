import { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { shadowSm } from "../ui/Cards";
import { subjectColor } from "./helpers";
import { subjectTotals } from "./activityStats";

export default function SubjectPerformance({ activity }) {
  const rows = useMemo(() => {
    const t = subjectTotals(activity, 30);
    return Object.keys(t)
      .map((name) => ({ name, answered: t[name].answered, correct: t[name].correct }))
      .filter((r) => r.answered > 0)
      .sort((a, b) => b.answered - a.answered);
  }, [activity]);

  return (
    <View style={[s.card, shadowSm]}>
      <Text style={s.title}>Accuracy by subject</Text>
      <Text style={s.note}>Last 30 days, from MCQs and tests answered after this update.</Text>
      {rows.length === 0 ? (
        <Text style={s.none}>Answer some MCQs or take a test and your accuracy per subject will appear here. Questions without a subject are grouped under Other.</Text>
      ) : (
        rows.map((r) => {
          const acc = Math.round((r.correct / r.answered) * 100);
          return (
            <View key={r.name} style={{ marginTop: 10 }} accessibilityLabel={r.name + ", " + acc + " percent correct from " + r.answered + " questions"}>
              <View style={s.top}>
                <Text style={s.name} numberOfLines={1}>{r.name}</Text>
                <Text style={s.meta}>{acc}% correct  |  {r.answered} {r.answered === 1 ? "question" : "questions"}</Text>
              </View>
              <View style={s.track}><View style={[s.fill, { width: acc + "%", backgroundColor: subjectColor(r.name) }]} /></View>
            </View>
          );
        })
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: Colors.white, borderRadius: 18, borderWidth: 1, borderColor: Colors.border, padding: 16 },
  title: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  note: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  none: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 10, lineHeight: 18 },
  top: { flexDirection: "row", justifyContent: "space-between", gap: 8, marginBottom: 6 },
  name: { flex: 1, fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  meta: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
  track: { height: 8, borderRadius: 4, backgroundColor: Colors.track, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
});