// The exam a student prepares for, at the top of Home, Study and Practice.
// With several exams it also switches between them.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { findPrepExam } from "../../constants/prepExams";
import { chooseExam, usePrep } from "../../utils/prep";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { Skeleton, focusRing, webPress } from "../ui/Cards";

export default function ExamSwitcher({ note, style }) {
  const router = useRouter();
  const { prep, current, ready } = usePrep();
  const edit = () => router.push("/onboarding?edit=1");
  if (!ready) return <Skeleton height={74} radius={16} style={style} />;

  if (!current) {
    return (
      <Pressable onPress={edit} accessibilityRole="button" style={({ hovered, focused }) => [s.card, s.choose, hovered && { borderColor: Colors.orange }, webPress, focused && focusRing, style]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.name}>Choose your exam</Text>
          <Text style={s.note}>FWF will then show the notes, questions and tests you need.</Text>
        </View>
        <Ionicons name="arrow-forward" size={20} color={Colors.orange} />
      </Pressable>
    );
  }

  return (
    <View style={[s.card, style]}>
      <View style={s.head}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.kicker}>Preparing for</Text>
          <Text style={s.name} accessibilityRole="header" aria-level={2}>{findPrepExam(current).name}</Text>
        </View>
        <Pressable onPress={edit} accessibilityRole="button" accessibilityLabel="Change my exams" style={({ focused }) => [s.change, webPress, focused && focusRing]}>
          <Text style={s.changeText}>Change</Text>
        </Pressable>
      </View>
      {!!note && <Text style={s.note}>{note}</Text>}
      {prep.exams.length > 1 && (
        <View style={s.chips} accessibilityRole="tablist">
          {prep.exams.map((id) => {
            const on = id === current;
            return (
              <Pressable key={id} onPress={() => chooseExam(id)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={({ hovered, focused }) => [s.chip, on && s.chipOn, hovered && !on && { backgroundColor: Colors.hover }, webPress, focused && focusRing]}>
                <Text style={[s.chipText, on && { color: "#FFFFFF" }]}>{findPrepExam(id).name}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { padding: 16, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  choose: { flexDirection: "row", alignItems: "center", gap: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  kicker: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary },
  name: { fontFamily: Fonts.heading, fontSize: 18, lineHeight: 25, color: Colors.textPrimary },
  note: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 19, color: Colors.textSecondary, marginTop: 2 },
  change: { minHeight: 44, minWidth: 60, alignItems: "flex-end", justifyContent: "center" },
  changeText: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.primary },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  chip: { minHeight: 40, justifyContent: "center", paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: Colors.border },
  chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.textPrimary },
});
