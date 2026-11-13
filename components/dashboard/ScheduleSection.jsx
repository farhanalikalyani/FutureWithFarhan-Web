import { useMemo, useState } from "react";
import { View, Text, Pressable, Modal, TextInput, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { EmptyBlock, Skeleton, shadowSm, webPress, focusRing } from "../ui/Cards";
import { ymd, fmt12, formatShort } from "./helpers";

const SWATCHES = ["#F7652A", "#3B82F6", "#20A779", "#8B5CF6", "#E5A00D"];
const KINDS = [{ id: "study", label: "Study" }, { id: "test", label: "Test" }, { id: "exam", label: "Exam" }];
const TARGETS = [
  { id: "notes", label: "Notes" }, { id: "mcqs", label: "MCQs" }, { id: "mocktests", label: "Mock tests" },
  { id: "papers", label: "Past papers" }, { id: "videos", label: "Videos" }, { id: "exams", label: "Exams" },
  { id: "planner", label: "Planner" },
];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const emptyForm = (today) => ({ title: "", desc: "", date: today, start: "09:00", end: "10:00", kind: "study", route: "notes", color: SWATCHES[0] });

function Field({ label, value, onChangeText, placeholder, multiline }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        multiline={multiline}
        maxLength={multiline ? 140 : 60}
        style={[s.input, multiline && { height: 64, textAlignVertical: "top", paddingTop: 10 }]}
        accessibilityLabel={label}
      />
    </View>
  );
}

function Chip({ label, active, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ focused }) => [s.chip, active && s.chipActive, focused && focusRing, webPress]}
    >
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export default function ScheduleSection({ items, onSave, loading }) {
  const router = useRouter();
  const today = ymd(new Date());
  const [filter, setFilter] = useState("today");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm(today));
  const [error, setError] = useState("");
  const list = items || [];

  const shown = useMemo(() => {
    const f = list.filter((i) => (filter === "today" ? i.date === today : i.date > today));
    return f.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  }, [list, filter, today]);

  const set = (k) => (v) => setForm((p) => ({ ...p, [k]: v }));

  function submit() {
    const title = form.title.trim();
    if (!title) { setError("Please enter a title."); return; }
    if (!DATE_RE.test(form.date) || isNaN(Date.parse(form.date))) { setError("Date must look like 2026-11-20."); return; }
    if (!TIME_RE.test(form.start) || !TIME_RE.test(form.end)) { setError("Times must look like 09:00 or 14:30 (24-hour)."); return; }
    if (form.end <= form.start) { setError("End time must be after the start time."); return; }
    if (list.length >= 60) { setError("You can keep up to 60 activities. Remove some first."); return; }
    onSave([...list, {
      id: String(Date.now()), title, desc: form.desc.trim(), date: form.date, start: form.start, end: form.end,
      kind: form.kind, route: form.route, color: form.color, done: false,
    }]);
    setOpen(false);
    setForm(emptyForm(today));
    setError("");
  }

  const toggle = (id) => onSave(list.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
  const remove = (id) => onSave(list.filter((i) => i.id !== id));

  return (
    <View>
      <View style={s.head}>
        <Text style={s.title} accessibilityRole="header">Learning schedule</Text>
        <View style={s.headRight}>
          <View style={s.seg}>
            {[{ id: "today", label: "Today" }, { id: "upcoming", label: "Upcoming" }].map((f) => (
              <Pressable
                key={f.id}
                onPress={() => setFilter(f.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: filter === f.id }}
                style={({ focused }) => [s.segBtn, filter === f.id && s.segBtnActive, focused && focusRing, webPress]}
              >
                <Text style={[s.segText, filter === f.id && s.segTextActive]}>{f.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            onPress={() => { setError(""); setOpen(true); }}
            accessibilityRole="button"
            accessibilityLabel="Add activity"
            style={({ hovered, focused }) => [s.addBtn, hovered && { backgroundColor: Colors.orangeDark }, focused && focusRing, webPress]}
          >
            <Ionicons name="add" size={20} color={Colors.white} />
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={{ gap: 10 }}><Skeleton height={64} radius={16} /><Skeleton height={64} radius={16} /></View>
      ) : shown.length === 0 ? (
        <EmptyBlock
          icon="calendar-outline"
          title={filter === "today" ? "Nothing scheduled for today" : "No upcoming activities"}
          text="Plan your study time and tests. They will appear here with their times."
        >
          <Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={({ focused }) => [s.primary, { marginTop: 14 }, focused && focusRing, webPress]}>
            <Text style={s.primaryText}>Add an activity</Text>
          </Pressable>
        </EmptyBlock>
      ) : (
        <View>
          {shown.map((i) => (
            <View key={i.id} style={s.row}>
              <View style={s.timeCol}>
                <Text style={s.time}>{fmt12(i.start)}</Text>
              </View>
              <Pressable
                onPress={() => router.push("/" + i.route)}
                accessibilityRole="button"
                accessibilityLabel={i.title + ", " + fmt12(i.start) + " to " + fmt12(i.end)}
                style={({ hovered, focused }) => [s.card, shadowSm, hovered && { backgroundColor: "#FCFCFD" }, focused && focusRing, webPress]}
              >
                <View style={[s.bar, { backgroundColor: i.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.cardTitle, i.done && s.done]} numberOfLines={1}>{i.title}</Text>
                  {!!i.desc && <Text style={s.cardDesc} numberOfLines={1}>{i.desc}</Text>}
                  <Text style={s.until}>
                    Until {fmt12(i.end)}{filter === "upcoming" ? "  |  " + formatShort(i.date) : ""}
                  </Text>
                </View>
                <Pressable
                  onPress={() => toggle(i.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: !!i.done }}
                  accessibilityLabel={"Mark " + i.title + " complete"}
                  hitSlop={8}
                  style={({ focused }) => [focused && focusRing, webPress]}
                >
                  <Ionicons name={i.done ? "checkmark-circle" : "ellipse-outline"} size={24} color={i.done ? Colors.success : Colors.textMuted} />
                </Pressable>
                <Pressable
                  onPress={() => remove(i.id)}
                  accessibilityRole="button"
                  accessibilityLabel={"Remove " + i.title}
                  hitSlop={8}
                  style={({ focused }) => [{ marginLeft: 10 }, focused && focusRing, webPress]}
                >
                  <Ionicons name="trash-outline" size={18} color={Colors.textMuted} />
                </Pressable>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={s.backdrop}>
          <View style={s.sheet}>
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>New activity</Text>
              <Pressable onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Close" style={({ focused }) => [focused && focusRing, webPress]}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Field label="Title" value={form.title} onChangeText={set("title")} placeholder="e.g. Biology chapter 5" />
              <Field label="Short description (optional)" value={form.desc} onChangeText={set("desc")} placeholder="What will you cover?" multiline />
              <Field label="Date (YYYY-MM-DD)" value={form.date} onChangeText={set("date")} placeholder="2026-11-20" />
              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}><Field label="Start (24h)" value={form.start} onChangeText={set("start")} placeholder="09:00" /></View>
                <View style={{ flex: 1 }}><Field label="End (24h)" value={form.end} onChangeText={set("end")} placeholder="10:00" /></View>
              </View>
              <Text style={s.label}>Type</Text>
              <View style={s.chips}>{KINDS.map((k) => <Chip key={k.id} label={k.label} active={form.kind === k.id} onPress={() => set("kind")(k.id)} />)}</View>
              <Text style={s.label}>Opens when tapped</Text>
              <View style={s.chips}>{TARGETS.map((t) => <Chip key={t.id} label={t.label} active={form.route === t.id} onPress={() => set("route")(t.id)} />)}</View>
              <Text style={s.label}>Color</Text>
              <View style={s.chips}>
                {SWATCHES.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => set("color")(c)}
                    accessibilityRole="button"
                    accessibilityLabel={"Color " + c}
                    accessibilityState={{ selected: form.color === c }}
                    style={({ focused }) => [s.swatch, { backgroundColor: c }, form.color === c && s.swatchActive, focused && focusRing, webPress]}
                  />
                ))}
              </View>
              {!!error && <Text style={s.error} accessibilityRole="alert">{error}</Text>}
              <Pressable onPress={submit} accessibilityRole="button" style={({ hovered, focused }) => [s.primary, { marginTop: 14 }, hovered && { backgroundColor: Colors.orangeDark }, focused && focusRing, webPress]}>
                <Text style={s.primaryText}>Save activity</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 8, flexWrap: "wrap" },
  title: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  headRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  seg: { flexDirection: "row", backgroundColor: "#EEF1F5", borderRadius: 999, padding: 3 },
  segBtn: { paddingHorizontal: 12, height: 30, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  segBtnActive: { backgroundColor: Colors.orange },
  segText: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSecondary },
  segTextActive: { color: Colors.white, fontFamily: Fonts.semiBold },
  addBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.orange, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "stretch", marginBottom: 10 },
  timeCol: { width: 64, paddingTop: 14 },
  time: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSecondary },
  card: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 12 },
  bar: { width: 4, alignSelf: "stretch", borderRadius: 2 },
  cardTitle: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  done: { textDecorationLine: "line-through", color: Colors.textMuted },
  cardDesc: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  until: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 3 },
  primary: { backgroundColor: Colors.orange, borderRadius: 12, height: 44, paddingHorizontal: 20, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.white },
  backdrop: { flex: 1, backgroundColor: "rgba(15,38,48,0.45)", alignItems: "center", justifyContent: "center", padding: 16 },
  sheet: { width: "100%", maxWidth: 480, maxHeight: "92%", backgroundColor: Colors.white, borderRadius: 22, padding: 18 },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sheetTitle: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  label: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.textPrimary, marginBottom: 6 },
  input: { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, paddingHorizontal: 12, height: 44, fontFamily: Fonts.regular, fontSize: 14, color: Colors.textPrimary },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  chip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 999, paddingHorizontal: 12, height: 32, alignItems: "center", justifyContent: "center", backgroundColor: Colors.white },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: "transparent" },
  swatchActive: { borderColor: Colors.primary },
  error: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.error, marginTop: 4 },
});