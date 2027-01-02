// Accuracy in each of the last four weeks, from the daily counts the server saves.
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

const PLOT = 110;

export default function WeeklyAccuracy({ weeks }) {
  const said = weeks.map((w) => `${w.label}: ${w.accuracy == null ? "no answers" : `${Math.round(w.accuracy * 100)}% of ${w.questions}`}`).join(". ");
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Accuracy by week. ${said}`}>
      <View style={s.plot}>
        {weeks.map((w) => (
          <View key={w.label} style={s.col}>
            {w.accuracy == null ? <Text style={s.none}>–</Text> : (
              <>
                <Text style={s.value}>{Math.round(w.accuracy * 100)}%</Text>
                <View style={[s.bar, { height: Math.max(2, w.accuracy * PLOT) }]} />
              </>
            )}
          </View>
        ))}
      </View>
      <View style={s.labels}>
        {weeks.map((w) => (
          <View key={w.label} style={s.col}>
            <Text style={s.label}>{w.label}</Text>
            <Text style={s.label}>{w.questions ? `${w.questions} ${w.questions === 1 ? "answer" : "answers"}` : "No answers"}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  plot: { flexDirection: "row", alignItems: "flex-end", height: PLOT + 26, borderBottomWidth: 1, borderBottomColor: Colors.textMuted },
  labels: { flexDirection: "row", marginTop: 8 },
  col: { flex: 1, alignItems: "center", justifyContent: "flex-end", paddingHorizontal: 2 },
  bar: { width: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: Colors.primary },
  value: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary, marginBottom: 5 },
  none: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary, marginBottom: 5 },
  label: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 17, color: Colors.textSecondary, textAlign: "center" },
});
