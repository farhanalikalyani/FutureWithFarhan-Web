// "What are you preparing for?" Shown once to every student, and again from
// Profile > My exams (?edit=1). The choice decides what Home and the study pages show.
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { EDUCATION_LEVELS, PREP_EXAMS, PREP_GROUPS, findPrepExam, readPrep } from "../constants/prepExams";
import { getUniversityIndex } from "../firebase/universities";
import * as read from "../firebase/read";
import { markAsked, savePrep } from "../utils/prep";
import { DEGREE_FIELDS } from "../utils/uniExplorer";
import { Colors } from "../constants/colors";
import { Fonts } from "../constants/fonts";
import { FormError } from "../components/auth/AuthShell";
import { Select } from "../components/uni/ui";
import Button from "../components/ui/Button";
import Logo from "../components/ui/Logo";
import { ResponsiveGrid, focusRing, webPress } from "../components/ui/Cards";

const SAVE_LIMIT = 15000; // a write waits for the internet without ever failing
const within = (promise) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), SAVE_LIMIT))]);

export default function ExamChoice() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, loading: authLoading } = useAuth();
  const editing = useLocalSearchParams().edit === "1";
  const [ready, setReady] = useState(false);
  const [exams, setExams] = useState([]);
  const [university, setUniversity] = useState("");
  const [field, setField] = useState("");
  const [education, setEducation] = useState("");
  const [savedEducation, setSavedEducation] = useState("");
  const [unis, setUnis] = useState([]);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace("/(auth)/login"); return; }
    getUniversityIndex().then(setUnis).catch(() => {}); // optional question; left out if it cannot load
    read.getDoc(read.doc(read.rdb, "users", user.uid)).then((snap) => {
      const data = snap.exists() ? snap.data() : {};
      const prep = readPrep(data);
      if (prep) { setExams(prep.exams); setUniversity(prep.university); setField(prep.field); }
      setEducation(data.educationLevel || "");
      setSavedEducation(data.educationLevel || "");
    }).catch(() => {}).finally(() => setReady(true));
  }, [authLoading, user]);

  const toggle = (id) => { setProblem(""); setExams((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id])); };
  const leave = () => (editing && router.canGoBack() ? router.back() : router.replace(editing ? "/profile" : "/(tabs)"));

  async function save() {
    if (!exams.length) { setProblem("Choose at least one exam."); return; }
    setSaving(true);
    setProblem("");
    try {
      await within(savePrep(user.uid, { exams, university, field }, education === savedEducation ? undefined : education));
      leave();
    } catch (e) {
      console.log("Exam choice:", e.code || e.message);
      setProblem("Your choice could not be saved. Check your internet and try again.");
    } finally {
      setSaving(false);
    }
  }

  function skip() {
    markAsked(user.uid);
    leave();
  }

  if (!ready || !user) {
    return <View style={[s.screen, { alignItems: "center", justifyContent: "center" }]}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  }

  // An older profile may hold its own wording, which stays selectable.
  const levels = savedEducation && !EDUCATION_LEVELS.includes(savedEducation) ? [savedEducation, ...EDUCATION_LEVELS] : EDUCATION_LEVELS;

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={[s.page, { paddingTop: insets.top + 24 }]}>
        <View style={s.top}>
          <Logo size={44} />
          <Pressable onPress={editing ? leave : skip} accessibilityRole="button" style={({ focused }) => [s.skip, webPress, focused && focusRing]}>
            <Text style={s.skipText}>{editing ? "Cancel" : "Skip for now"}</Text>
          </Pressable>
        </View>
        <Text style={s.title} accessibilityRole="header" aria-level={1}>What are you preparing for?</Text>
        <Text style={s.sub}>Choose one or more. Home and your study pages will show what you need for them, and you can change this any time in Profile.</Text>

        {PREP_GROUPS.map((g) => (
          <View key={g.id} style={{ marginTop: 22 }}>
            <Text style={s.group}>{g.title}</Text>
            <ResponsiveGrid minItemWidth={240} gap={10}>
              {PREP_EXAMS.filter((e) => e.group === g.id).map((e) => {
                const on = exams.includes(e.id);
                return (
                  <Pressable
                    key={e.id}
                    onPress={() => toggle(e.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    aria-checked={on}
                    accessibilityLabel={e.name}
                    style={({ hovered, focused }) => [s.exam, on && s.examOn, hovered && !on && { backgroundColor: Colors.hover }, webPress, focused && focusRing]}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={s.examName}>{e.name}</Text>
                      <Text style={s.examDesc}>{e.desc}</Text>
                    </View>
                    <Ionicons name={on ? "checkmark-circle" : "ellipse-outline"} size={22} color={on ? Colors.orange : Colors.textMuted} />
                  </Pressable>
                );
              })}
            </ResponsiveGrid>
          </View>
        ))}

        {exams.length > 1 && (
          <View style={{ marginTop: 22 }}>
            <Text style={s.group}>Which one comes first?</Text>
            <View style={s.chips} accessibilityRole="radiogroup">
              {exams.map((id, i) => (
                <Chip key={id} label={findPrepExam(id).name} on={i === 0} role="radio" onPress={() => setExams((l) => [id, ...l.filter((x) => x !== id)])} />
              ))}
            </View>
          </View>
        )}

        <View style={s.optional}>
          <Text style={s.optionalTitle}>A little more, if you like</Text>
          <Text style={s.examDesc}>Optional. Only you and the FWF team can see it.</Text>
          <Text style={s.label}>Your education</Text>
          <View style={s.chips} accessibilityRole="radiogroup">
            {levels.map((l) => <Chip key={l} label={l} on={education === l} role="radio" onPress={() => setEducation(education === l ? "" : l)} />)}
          </View>
          {unis.length > 0 && (
            <>
              <Text style={s.label}>University you are aiming for</Text>
              <View style={{ alignSelf: "flex-start", maxWidth: "100%" }}>
                <Select label="Not decided yet" value={university} onChange={setUniversity} options={[["", "Not decided yet"], ...unis.map((u) => [u.uniId, u.name])]} />
              </View>
            </>
          )}
          <Text style={s.label}>Subject you want to study</Text>
          <View style={{ alignSelf: "flex-start", maxWidth: "100%" }}>
            <Select label="Not decided yet" value={field} onChange={setField} options={[["", "Not decided yet"], ...Object.entries(DEGREE_FIELDS).map(([k, v]) => [k, v.label])]} />
          </View>
        </View>
      </ScrollView>

      <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={s.barInner}>
          <FormError>{problem}</FormError>
          <Button title={editing ? "Save" : "Continue"} onPress={save} loading={saving} disabled={!exams.length} />
        </View>
      </View>
    </View>
  );
}

function Chip({ label, on, onPress, role }) {
  return (
    <Pressable onPress={onPress} accessibilityRole={role} accessibilityState={{ checked: on }} aria-checked={on} style={({ hovered, focused }) => [s.chip, on && s.chipOn, hovered && !on && { backgroundColor: Colors.hover }, webPress, focused && focusRing]}>
      <Text style={[s.chipText, on && { color: "#FFFFFF" }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  page: { width: "100%", maxWidth: 800, alignSelf: "center", paddingHorizontal: 20, paddingBottom: 32 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 },
  skip: { minHeight: 44, justifyContent: "center", paddingHorizontal: 6 },
  skipText: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.primary },
  title: { fontFamily: Fonts.headingBold, fontSize: 26, lineHeight: 33, color: Colors.textPrimary },
  sub: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22, color: Colors.textSecondary, marginTop: 6 },
  group: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary, marginBottom: 10 },
  exam: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 88, padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white },
  examOn: { borderColor: Colors.orange, backgroundColor: Colors.cream },
  examName: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary },
  examDesc: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 18, color: Colors.textSecondary, marginTop: 2 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 42, justifyContent: "center", paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.textPrimary },
  optional: { marginTop: 32, paddingTop: 22, borderTopWidth: 1, borderTopColor: Colors.border },
  optionalTitle: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  label: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary, marginTop: 18, marginBottom: 8 },
  bar: { borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.white, paddingTop: 12, paddingHorizontal: 20 },
  barInner: { width: "100%", maxWidth: 760, alignSelf: "center" },
});
