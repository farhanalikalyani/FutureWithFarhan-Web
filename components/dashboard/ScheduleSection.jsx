import { useMemo, useState } from "react";
import { View, Text, Pressable, Modal, TextInput, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { EmptyBlock, Skeleton, shadowSm, webPress, focusRing } from "../ui/Cards";
import {
  SUBJECTS, subjectColor, ymd, fmt12, formatShort, isValidYmd, addMinutes,
  normalizeItem, endOf,
} from "./helpers";

const KINDS = [{ id: "study", label: "Study" }, { id: "test", label: "Test" }, { id: "exam", label: "Exam" }];
const TARGETS = [
  { id: "notes", label: "Notes" }, { id: "mcqs", label: "MCQs" }, { id: "mocktests", label: "Tests" },
  { id: "papers", label: "Past papers" }, { id: "videos", label: "Videos" }, { id: "exams", label: "Exams" },
];
const DURATIONS = [15, 30, 45, 60, 90, 120];
const FILTERS = [{ id: "today", label: "Today" }, { id: "upcoming", label: "Upcoming" }, { id: "done", label: "Completed" }];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const emptyForm = (date) => ({
  title: "", subject: "Biology", desc: "", date, start: "09:00", duration: "60", kind: "study", route: "notes",
});

const toStore = (i) => ({
  id: i.id, title: i.title, subject: i.subject, desc: i.desc, date: i.date,
  start: i.start, duration: i.duration, kind: i.kind, route: i.route, done: !!i.done,
});

function Field({ label, value, onChangeText, placeholder, multiline, keyboardType }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        multiline={multiline}
        keyboardType={keyboardType}
        maxLength={multiline ? 140 : 60}
        style={[s.input, multiline && { height: 64, textAlignVertical: "top", paddingTop: 10 }]}
        accessibilityLabel={label}
      />
    </View>
  );
}

function Chip({ label, active, onPress, color }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ focused }) => [s.chip, active && { backgroundColor: color || Colors.primary, borderColor: color || Colors.primary }, focused && focusRing, webPress]}
    >
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export default function ScheduleSection({ items, onSave, loading }) {
  const router = useRouter();
  const today = ymd(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = ymd(tomorrowDate);

  const [filter, setFilter] = useState("today");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm(today));
  const [error, setError] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);

  const list = useMemo(() => (items || []).map(normalizeItem), [items]);

  const shown = useMemo(() => {
    let f;
    if (filter === "today") f = list.filter((i) => i.date === today || (!i.done && i.date < today));
    else if (filter === "upcoming") f = list.filter((i) => !i.done && i.date > today);
    else f = list.filter((i) => i.done);
    const sorted = f.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    return filter === "done" ? sorted.reverse() : sorted;
  }, [list, filter, today]);

  const todays = list.filter((i) => i.date === today);
  const doneToday = todays.filter((i) => i.done).length;

  const set = (k) => (v) => setForm((p) => ({ ...p, [k]: v }));

  function openAdd() {
    setEditingId(null); setForm(emptyForm(today)); setError(""); setConfirmDel(false); setOpen(true);
  }
  function openEdit(i) {
    setEditingId(i.id);
    setForm({ title: i.title, subject: i.subject, desc: i.desc, date: i.date, start: i.start, duration: String(i.duration), kind: i.kind, route: i.route });
    setError(""); setConfirmDel(false); setOpen(true);
  }

  function submit() {
    const title = form.title.trim();
    const dur = Number(form.duration);
    if (!title) { setError("Please enter a title."); return; }
    if (!isValidYmd(form.date)) { setError("Date must be a real date like 2026-11-20."); return; }
    if (!TIME_RE.test(form.start)) { setError("Start time must look like 09:00 or 14:30 (24-hour)."); return; }
    if (!Number.isInteger(dur) || dur < 5 || dur > 600) { setError("Duration must be a whole number of minutes from 5 to 600."); return; }
    if (!addMinutes(form.start, dur)) { setError("The activity must finish before midnight."); return; }
    if (!editingId && list.length >= 60) { setError("You can keep up to 60 activities. Remove some first."); return; }
    const data = { title, subject: form.subject, desc: form.desc.trim(), date: form.date, start: form.start, duration: dur, kind: form.kind, route: form.route };
    const next = editingId
      ? list.map((i) => (i.id === editingId ? { ...i, ...data } : i))
      : list.concat([{ id: String(Date.now()), done: false, ...data }]);
    onSave(next.map(toStore));
    setOpen(false);
  }

  function remove() {
    if (!confirmDel) { setConfirmDel(true); return; }
    onSave(list.filter((i) => i.id !== editingId).map(toStore));
    setOpen(false);
  }

  const toggle = (id) => onSave(list.map((i) => (i.id === id ? { ...i, done: !i.done } : i)).map(toStore));

  const emptyTitle = filter === "today" ? "Nothing scheduled for today" : filter === "upcoming" ? "No upcoming activities" : "No completed activities yet";

  return (
    <View>
      <View style={s.head}>
        <View>
          <Text style={s.title} accessibilityRole="header">Learning schedule</Text>
          {filter === "today" && todays.length > 0 && (
            <Text style={s.sub}>{doneToday} of {todays.length} done today</Text>
          )}
        </View>
        <Pressable
          onPress={openAdd}
          accessibilityRole="button"
          accessibilityLabel="Add activity"
          style={({ hovered, focused }) => [s.addBtn, hovered && { backgroundColor: Colors.orangeDark }, focused && focusRing, webPress]}
        >
          <Ionicons name="add" size={18} color={Colors.white} />
          <Text style={s.addText}>Add</Text>
        </Pressable>
      </View>

      <View style={s.seg} accessibilityRole="tablist">
        {FILTERS.map((f) => (
          <Pressable
            key={f.id}
            onPress={() => setFilter(f.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: filter === f.id }}
            style={({ focused }) => [s.segBtn, filter === f.id && s.segBtnActive, focused && focusRing, webPress]}
          >
            <Text style={[s.segText, filter === f.id && s.segTextActive]}>{f.label}</Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={{ gap: 10 }}><Skeleton height={64} radius={16} /><Skeleton height={64} radius={16} /></View>
      ) : shown.length === 0 ? (
        <EmptyBlock icon="calendar-outline" title={emptyTitle} text="Plan your study time and tests. They appear here on a timeline.">
          {filter !== "done" && (
            <Pressable onPress={openAdd} accessibilityRole="button" style={({ focused }) => [s.primary, { marginTop: 14 }, focused && focusRing, webPress]}>
              <Text style={s.primaryText}>Add an activity</Text>
            </Pressable>
          )}
        </EmptyBlock>
      ) : (
        <View>
          {shown.map((i) => {
            const color = subjectColor(i.subject);
            const overdue = !i.done && i.date < today;
            return (
              <View key={i.id} style={s.row}>
                <View style={s.timeCol}>
                  <Text style={s.time}>{fmt12(i.start)}</Text>
                  {filter !== "today" && <Text style={s.timeDate}>{formatShort(i.date)}</Text>}
                </View>
                <View style={s.rail}>
                  <View style={s.line} />
                  <View style={[s.dot, { backgroundColor: i.done ? Colors.success : color }]} />
                </View>
                <Pressable
                  onPress={() => router.push("/" + i.route)}
                  accessibilityRole="button"
                  accessibilityLabel={i.title + ", " + i.subject + ", " + fmt12(i.start) + " to " + fmt12(endOf(i))}
                  style={({ hovered, focused }) => [s.card, shadowSm, hovered && { backgroundColor: "#FCFCFD" }, focused && focusRing, webPress]}
                >
                  <View style={[s.bar, { backgroundColor: color }]} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[s.cardTitle, i.done && s.done]} numberOfLines={1}>{i.title}</Text>
                    <Text style={s.cardMeta} numberOfLines={1}>
                      {i.subject}  |  {i.duration} min  |  until {fmt12(endOf(i))}
                    </Text>
                    {!!i.desc && <Text style={s.cardDesc} numberOfLines={1}>{i.desc}</Text>}
                    {overdue && <Text style={s.overdue}>Overdue from {formatShort(i.date)}</Text>}
                  </View>
                  <Pressable
                    onPress={() => openEdit(i)}
                    accessibilityRole="button"
                    accessibilityLabel={"Edit " + i.title}
                    hitSlop={8}
                    style={({ focused }) => [focused && focusRing, webPress]}
                  >
                    <Ionicons name="create-outline" size={19} color={Colors.textSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={() => toggle(i.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: i.done }}
                    accessibilityLabel={"Mark " + i.title + (i.done ? " not complete" : " complete")}
                    hitSlop={8}
                    style={({ focused }) => [focused && focusRing, webPress]}
                  >
                    <Ionicons name={i.done ? "checkmark-circle" : "ellipse-outline"} size={25} color={i.done ? Colors.success : Colors.textMuted} />
                  </Pressable>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={s.backdrop}>
          <View style={s.sheet}>
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>{editingId ? "Edit activity" : "New activity"}</Text>
              <Pressable onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Close" style={({ focused }) => [focused && focusRing, webPress]}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Field label="Title" value={form.title} onChangeText={set("title")} placeholder="e.g. Cell biology revision" />
              <Text style={s.label}>Subject</Text>
              <View style={s.chips}>
                {SUBJECTS.map((x) => <Chip key={x.id} label={x.id} color={x.color} active={form.subject === x.id} onPress={() => set("subject")(x.id)} />)}
              </View>
              <Field label="Description (optional)" value={form.desc} onChangeText={set("desc")} placeholder="What will you cover?" multiline />
              <Field label="Date (YYYY-MM-DD, your local date)" value={form.date} onChangeText={set("date")} placeholder="2026-11-20" />
              <View style={[s.chips, { marginTop: -4 }]}>
                <Chip label="Today" active={form.date === today} onPress={() => set("date")(today)} />
                <Chip label="Tomorrow" active={form.date === tomorrow} onPress={() => set("date")(tomorrow)} />
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}><Field label="Start (24-hour)" value={form.start} onChangeText={set("start")} placeholder="09:00" /></View>
                <View style={{ flex: 1 }}><Field label="Duration (minutes)" value={form.duration} onChangeText={set("duration")} placeholder="60" keyboardType="numeric" /></View>
              </View>
              <View style={[s.chips, { marginTop: -4 }]}>
                {DURATIONS.map((d) => <Chip key={d} label={d + " min"} active={form.duration === String(d)} onPress={() => set("duration")(String(d))} />)}
              </View>
              <Text style={s.label}>Type</Text>
              <View style={s.chips}>{KINDS.map((k) => <Chip key={k.id} label={k.label} active={form.kind === k.id} onPress={() => set("kind")(k.id)} />)}</View>
              <Text style={s.label}>Opens when tapped</Text>
              <View style={s.chips}>{TARGETS.map((t) => <Chip key={t.id} label={t.label} active={form.route === t.id} onPress={() => set("route")(t.id)} />)}</View>
              {!!error && <Text style={s.error} accessibilityRole="alert">{error}</Text>}
              <Pressable onPress={submit} accessibilityRole="button" style={({ hovered, focused }) => [s.primary, { marginTop: 12 }, hovered && { backgroundColor: Colors.orangeDark }, focused && focusRing, webPress]}>
                <Text style={s.primaryText}>{editingId ? "Save changes" : "Save activity"}</Text>
              </Pressable>
              {!!editingId && (
                <Pressable onPress={remove} accessibilityRole="button" style={({ focused }) => [s.danger, focused && focusRing, webPress]}>
                  <Text style={s.dangerText}>{confirmDel ? "Tap again to delete" : "Delete activity"}</Text>
                </Pressable>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  title: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  sub: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: Colors.orange, borderRadius: 999, height: 36, paddingHorizontal: 14 },
  addText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.white },
  seg: { flexDirection: "row", alignSelf: "flex-start", backgroundColor: "#EEF1F5", borderRadius: 999, padding: 3, marginBottom: 14 },
  segBtn: { paddingHorizontal: 14, height: 32, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  segBtnActive: { backgroundColor: Colors.orange },
  segText: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSecondary },
  segTextActive: { color: Colors.white, fontFamily: Fonts.semiBold },
  row: { flexDirection: "row", alignItems: "stretch", marginBottom: 10 },
  timeCol: { width: 62, paddingTop: 12 },
  time: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.textPrimary },
  timeDate: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  rail: { width: 18, alignItems: "center", marginRight: 8 },
  line: { position: "absolute", top: 0, bottom: -10, width: 2, backgroundColor: Colors.border },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 16, borderWidth: 2, borderColor: Colors.white },
  card: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 12 },
  bar: { width: 4, alignSelf: "stretch", borderRadius: 2 },
  cardTitle: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  done: { textDecorationLine: "line-through", color: Colors.textMuted },
  cardMeta: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  cardDesc: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  overdue: { fontFamily: Fonts.semiBold, fontSize: 11, color: Colors.error, marginTop: 3 },
  primary: { backgroundColor: Colors.orange, borderRadius: 12, height: 44, paddingHorizontal: 20, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.white },
  danger: { height: 44, alignItems: "center", justifyContent: "center", marginTop: 6 },
  dangerText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.error },
  backdrop: { flex: 1, backgroundColor: "rgba(15,38,48,0.45)", alignItems: "center", justifyContent: "center", padding: 16 },
  sheet: { width: "100%", maxWidth: 480, maxHeight: "92%", backgroundColor: Colors.white, borderRadius: 22, padding: 18 },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sheetTitle: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  label: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.textPrimary, marginBottom: 6 },
  input: { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, paddingHorizontal: 12, height: 44, fontFamily: Fonts.regular, fontSize: 14, color: Colors.textPrimary },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  chip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 999, paddingHorizontal: 12, height: 32, alignItems: "center", justifyContent: "center", backgroundColor: Colors.white },
  chipText: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  error: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.error, marginTop: 4 },
});