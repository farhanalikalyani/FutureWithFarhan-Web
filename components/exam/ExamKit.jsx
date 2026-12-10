// Building blocks shared by the exam layouts. The exam screen uses its own
// plain, high-contrast palette (not the site theme) so it looks the same for
// every student and nothing on screen competes with the question.
import { View, Text, Pressable, Modal, StyleSheet, Platform, Image, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Fonts } from "../../constants/fonts";
import MathText from "./MathText";
import { QSTATUS, formatClock } from "./useExamSession";

export const X = {
  bg: "#F4F6F8",
  panel: "#FFFFFF",
  ink: "#1B2631",
  sub: "#5D6D7E",
  faint: "#95A5A6",
  line: "#D5DBE1",
  head: "#1F3A4D",
  headInk: "#FFFFFF",
  accent: "#1F6FB2",
  accentSoft: "#E8F1FA",
  danger: "#C0392B",
  dangerSoft: "#FDEDEC",
  warn: "#B9770E",
  warnSoft: "#FEF5E7",
  ok: "#1E8449",
  okSoft: "#E9F7EF",
  review: "#6C3483",
};

export const STATUS_STYLE = {
  [QSTATUS.notVisited]: { bg: "#FFFFFF", border: "#AAB7B8", ink: X.ink, label: "Not visited" },
  [QSTATUS.notAnswered]: { bg: "#E74C3C", border: "#C0392B", ink: "#FFFFFF", label: "Not answered" },
  [QSTATUS.answered]: { bg: "#27AE60", border: "#1E8449", ink: "#FFFFFF", label: "Answered" },
  [QSTATUS.marked]: { bg: "#8E44AD", border: "#6C3483", ink: "#FFFFFF", label: "Marked for review" },
  [QSTATUS.answeredMarked]: { bg: "#8E44AD", border: "#6C3483", ink: "#FFFFFF", label: "Answered & marked", dot: true },
};

const web = Platform.OS === "web";
export const pointer = web ? { cursor: "pointer" } : null;
export const focus = web ? { outlineWidth: 2, outlineStyle: "solid", outlineColor: X.accent, outlineOffset: 2 } : null;

export function Btn({ label, onPress, kind = "plain", icon, disabled, small, style, accessibilityLabel }) {
  const k = {
    plain: { bg: X.panel, border: X.line, ink: X.ink },
    primary: { bg: X.accent, border: X.accent, ink: "#FFFFFF" },
    good: { bg: X.ok, border: X.ok, ink: "#FFFFFF" },
    danger: { bg: X.danger, border: X.danger, ink: "#FFFFFF" },
    review: { bg: X.review, border: X.review, ink: "#FFFFFF" },
  }[kind];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ hovered, pressed, focused }) => [
        s.btn, small && s.btnSmall,
        { backgroundColor: k.bg, borderColor: k.border },
        hovered && !disabled && { opacity: 0.9 },
        pressed && { opacity: 0.8 },
        focused && focus, pointer,
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      {!!icon && <Ionicons name={icon} size={small ? 14 : 16} color={k.ink} />}
      <Text style={[s.btnText, small && { fontSize: 12 }, { color: k.ink }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export function Timer({ ms, label = "Time left", compact }) {
  const low = ms <= 5 * 60000;
  return (
    <View
      style={[s.timer, low && { backgroundColor: X.dangerSoft, borderColor: X.danger }]}
      accessibilityRole="timer"
      accessibilityLabel={`${label} ${formatClock(ms)}`}
    >
      {!compact && <Text style={[s.timerLabel, low && { color: X.danger }]}>{label}</Text>}
      <Text style={[s.timerValue, low && { color: X.danger }]}>{formatClock(ms)}</Text>
    </View>
  );
}

export function SaveState({ state }) {
  const map = {
    saved: { icon: "cloud-done-outline", text: "All answers saved", color: X.ok },
    saving: { icon: "cloud-upload-outline", text: "Saving…", color: X.sub },
    offline: { icon: "cloud-offline-outline", text: "Offline: answers kept on this device", color: X.warn },
    error: { icon: "alert-circle-outline", text: "Time is up: late answers are not accepted", color: X.danger },
  }[state] || { icon: "cloud-outline", text: "", color: X.sub };
  return (
    <View style={s.save} accessibilityLiveRegion="polite">
      <Ionicons name={map.icon} size={14} color={map.color} />
      <Text style={[s.saveText, { color: map.color }]}>{map.text}</Text>
    </View>
  );
}

export function SampleTag({ q }) {
  if (q?.sourceType !== "sample") return null;
  return (
    <View style={s.sample}>
      <Text style={s.sampleText}>FWF sample question, not from an official paper</Text>
    </View>
  );
}

export function QuestionBody({ q, number, total, sectionName, children }) {
  if (!q) return null;
  return (
    <View>
      <View style={s.qHead}>
        <Text style={s.qNumber} accessibilityRole="header">Question {number}{total ? ` of ${total}` : ""}</Text>
        {!!sectionName && <Text style={s.qSection}>{sectionName}</Text>}
      </View>
      <SampleTag q={q} />
      <MathText style={s.statement}>{q.statement}</MathText>
      {!!q.image && (
        <Image
          source={{ uri: q.image }}
          style={s.image}
          resizeMode="contain"
          accessibilityLabel="Question diagram"
        />
      )}
      {children}
    </View>
  );
}

export function Options({ q, selected, onSelect, disabled, letters = true }) {
  return (
    <View accessibilityRole="radiogroup" style={{ gap: 8, marginTop: 14 }}>
      {q.options.map((o) => {
        const on = selected === o.id;
        return (
          <Pressable
            key={o.id}
            onPress={() => onSelect(o.id)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled: !!disabled }}
            accessibilityLabel={`Option ${o.id}`}
            style={({ hovered, focused }) => [
              s.option,
              on && s.optionOn,
              hovered && !on && !disabled && { backgroundColor: "#F8FAFB" },
              focused && focus, pointer,
            ]}
          >
            <View style={[s.radio, on && s.radioOn]}>{on && <View style={s.radioDot} />}</View>
            {letters && <Text style={[s.optLetter, on && { color: X.accent }]}>{o.id}.</Text>}
            <View style={{ flex: 1, minWidth: 0 }}>
              <MathText style={s.optText}>{o.text}</MathText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Legend({ counts, allowReview = true }) {
  const keys = allowReview
    ? [QSTATUS.answered, QSTATUS.notAnswered, QSTATUS.notVisited, QSTATUS.marked, QSTATUS.answeredMarked]
    : [QSTATUS.answered, QSTATUS.notAnswered, QSTATUS.notVisited];
  return (
    <View style={s.legend}>
      {keys.map((k) => (
        <View key={k} style={s.legendRow}>
          <StatusChip status={k} label={String(counts[k] ?? 0)} size={26} />
          <Text style={s.legendText}>{STATUS_STYLE[k].label}</Text>
        </View>
      ))}
    </View>
  );
}

export function StatusChip({ status, label, size = 34, current, onPress, disabled, a11y }) {
  const st = STATUS_STYLE[status];
  const base = [
    s.chip,
    { width: size, height: size, backgroundColor: st.bg, borderColor: st.border },
    status === QSTATUS.notAnswered && { borderRadius: 4 },
    (status === QSTATUS.marked || status === QSTATUS.answeredMarked) && { borderRadius: size / 2 },
    current && { borderColor: X.ink, borderWidth: 2.5 },
    disabled && { opacity: 0.35 },
  ];
  const inner = (
    <>
      <Text style={[s.chipText, { color: st.ink, fontSize: size < 30 ? 11 : 13 }]}>{label}</Text>
      {st.dot && <View style={s.chipDot} />}
    </>
  );
  if (!onPress) return <View style={base}>{inner}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ focused }) => [...base, focused && focus, pointer]}
    >
      {inner}
    </Pressable>
  );
}

export function Dialog({ visible, title, children, actions, onClose }) {
  return (
    <Modal visible={!!visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.dialog} accessibilityRole="alert" accessibilityViewIsModal>
          <Text style={s.dialogTitle}>{title}</Text>
          <ScrollView style={{ maxHeight: 420 }}>{children}</ScrollView>
          <View style={s.dialogActions}>{actions}</View>
        </View>
      </View>
    </Modal>
  );
}

export function SummaryTable({ rows }) {
  return (
    <View style={s.table}>
      {rows.map(([k, v], i) => (
        <View key={k} style={[s.tableRow, i % 2 === 1 && { backgroundColor: "#F8FAFB" }]}>
          <Text style={s.tableKey}>{k}</Text>
          <Text style={s.tableVal}>{v}</Text>
        </View>
      ))}
    </View>
  );
}

export function Banner({ notice, onClose }) {
  if (!notice) return null;
  const err = notice.type === "error";
  return (
    <View style={[s.banner, err ? { backgroundColor: X.dangerSoft, borderColor: X.danger } : { backgroundColor: X.accentSoft, borderColor: X.accent }]} accessibilityLiveRegion="assertive">
      <Ionicons name={err ? "alert-circle" : "information-circle"} size={18} color={err ? X.danger : X.accent} />
      <Text style={[s.bannerText, { color: err ? X.danger : X.ink }]}>{notice.text}</Text>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Dismiss" style={pointer}>
        <Ionicons name="close" size={18} color={X.sub} />
      </Pressable>
    </View>
  );
}

export const s = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 6, borderWidth: 1 },
  btnSmall: { height: 32, paddingHorizontal: 10 },
  btnText: { fontFamily: Fonts.semiBold, fontSize: 14 },
  timer: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center" },
  timerLabel: { fontFamily: Fonts.medium, fontSize: 11, color: "rgba(255,255,255,0.8)" },
  timerValue: { fontFamily: Fonts.bold, fontSize: 20, color: "#FFFFFF", fontVariant: ["tabular-nums"] },
  save: { flexDirection: "row", alignItems: "center", gap: 6 },
  saveText: { fontFamily: Fonts.medium, fontSize: 12 },
  sample: { alignSelf: "flex-start", backgroundColor: X.warnSoft, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 8 },
  sampleText: { fontFamily: Fonts.medium, fontSize: 11, color: X.warn },
  qHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 10, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: X.line },
  qNumber: { fontFamily: Fonts.bold, fontSize: 16, color: X.ink },
  qSection: { fontFamily: Fonts.medium, fontSize: 13, color: X.sub },
  statement: { fontFamily: Fonts.regular, fontSize: 17, lineHeight: 27, color: X.ink },
  image: { width: "100%", height: 260, marginTop: 12, backgroundColor: "#FAFAFA" },
  option: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 6, borderWidth: 1, borderColor: X.line, backgroundColor: X.panel },
  optionOn: { borderColor: X.accent, backgroundColor: X.accentSoft },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: X.faint, alignItems: "center", justifyContent: "center" },
  radioOn: { borderColor: X.accent },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: X.accent },
  optLetter: { fontFamily: Fonts.bold, fontSize: 15, color: X.sub, width: 22 },
  optText: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 24, color: X.ink },
  legend: { gap: 6 },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendText: { fontFamily: Fonts.regular, fontSize: 12, color: X.sub },
  chip: { alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: 6 },
  chipText: { fontFamily: Fonts.semiBold },
  chipDot: { position: "absolute", right: -2, bottom: -2, width: 10, height: 10, borderRadius: 5, backgroundColor: "#27AE60", borderWidth: 1.5, borderColor: "#FFFFFF" },
  backdrop: { flex: 1, backgroundColor: "rgba(10,20,30,0.55)", alignItems: "center", justifyContent: "center", padding: 16 },
  dialog: { width: "100%", maxWidth: 520, backgroundColor: X.panel, borderRadius: 8, padding: 20 },
  dialogTitle: { fontFamily: Fonts.bold, fontSize: 18, color: X.ink, marginBottom: 12 },
  dialogActions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 16, flexWrap: "wrap" },
  table: { borderWidth: 1, borderColor: X.line, borderRadius: 6, overflow: "hidden" },
  tableRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 8 },
  tableKey: { fontFamily: Fonts.regular, fontSize: 14, color: X.sub },
  tableVal: { fontFamily: Fonts.semiBold, fontSize: 14, color: X.ink },
  banner: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderWidth: 1, borderRadius: 6, margin: 10, marginBottom: 0 },
  bannerText: { flex: 1, fontFamily: Fonts.medium, fontSize: 13 },
});
