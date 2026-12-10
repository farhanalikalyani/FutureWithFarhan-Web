// Computer-based test layout (NET, ECAT, NTS NAT, COMSATS): question on the
// left, question palette on the right, action bar at the bottom.
// On narrow screens the palette opens as a sheet.
import { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, Modal, Platform, useWindowDimensions, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Fonts } from "../../constants/fonts";
import { questionStatus } from "./useExamSession";
import { X, Btn, Timer, SaveState, QuestionBody, Options, Legend, StatusChip, pointer, focus } from "./ExamKit";

export default function CbtLayout({ exam, candidate, onSubmit, onFullscreen }) {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { session, questions, index, current, answers, marked, visited, counts } = exam;
  const nav = session.navigation || {};
  const allowReview = nav.allowReview !== false;
  const allowClear = nav.allowClear !== false;
  const isLast = index >= questions.length - 1;
  const section = session.sections[current?.sectionIndex] || {};

  // Keyboard: ← → move, A–F choose an option (web only).
  useEffect(() => {
    if (Platform.OS !== "web") return undefined;
    const onKey = (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "ArrowRight") { exam.next(); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { exam.prev(); e.preventDefault(); }
      else if (/^[a-fA-F]$/.test(e.key) && current) {
        const id = e.key.toUpperCase();
        if (current.options.some((o) => o.id === id)) exam.select(id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [exam, current]);

  const saveAndNext = () => { if (isLast) setPaletteOpen(!wide); else exam.next(); };
  const markAndNext = () => { exam.toggleMark(); if (!marked[current.id] && !isLast) exam.next(); };

  const palette = (
    <Palette exam={exam} allowReview={allowReview} onPick={(i) => { exam.goTo(i); setPaletteOpen(false); }} candidate={candidate} onSubmit={onSubmit} />
  );

  return (
    <View style={st.root}>
      {/* Header */}
      <View style={st.header}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.title} numberOfLines={1}>{session.shortName}</Text>
          <Text style={st.subtitle} numberOfLines={1}>{session.variantName}{session.mode !== "full" ? " · practice set" : ""}</Text>
        </View>
        {wide && <Text style={st.simTag}>FWF practice simulation</Text>}
        {Platform.OS === "web" && wide && (
          <Pressable onPress={onFullscreen} accessibilityRole="button" accessibilityLabel="Full screen" style={({ focused }) => [st.iconBtn, pointer, focused && focus]}>
            <Ionicons name="expand-outline" size={18} color="#FFFFFF" />
          </Pressable>
        )}
        <Timer ms={exam.timerMs} compact={!wide} />
      </View>

      {/* Section tabs (free navigation: jump to a subject) */}
      {session.sections.length > 1 && (
        <ScrollView horizontal style={st.tabs} contentContainerStyle={{ paddingHorizontal: 8 }} showsHorizontalScrollIndicator={false}>
          {session.sections.map((sec, si) => {
            const firstQ = questions.findIndex((q) => q.sectionIndex === si);
            const on = current?.sectionIndex === si;
            const done = questions.filter((q) => q.sectionIndex === si && answers[q.id]).length;
            return (
              <Pressable
                key={sec.id + si}
                onPress={() => exam.goTo(firstQ)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={({ focused }) => [st.tab, on && st.tabOn, pointer, focused && focus]}
              >
                <Text style={[st.tabText, on && st.tabTextOn]}>{sec.name}</Text>
                <Text style={[st.tabCount, on && { color: X.accent }]}>{done}/{sec.count}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <View style={st.body}>
        {/* Question */}
        <View style={{ flex: 1, minWidth: 0 }}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={st.qWrap}>
            <QuestionBody q={current} number={index + 1} total={questions.length} sectionName={section.name}>
              <Options q={current} selected={answers[current.id]} onSelect={exam.select} disabled={!exam.editable} />
            </QuestionBody>
          </ScrollView>

          {/* Action bar */}
          <View style={st.actions}>
            <View style={st.actionsLeft}>
              {allowReview && (
                <Btn
                  kind="review" small={!wide}
                  label={marked[current.id] ? "Unmark review" : wide ? "Mark for Review & Next" : "Review"}
                  icon="flag-outline" onPress={markAndNext}
                />
              )}
              {allowClear && <Btn small={!wide} label={wide ? "Clear Response" : "Clear"} icon="close-circle-outline" onPress={() => exam.clear()} disabled={!answers[current.id]} />}
            </View>
            <View style={st.actionsRight}>
              {nav.allowBack !== false && <Btn small={!wide} label={wide ? "Previous" : ""} icon="chevron-back" onPress={exam.prev} disabled={index === 0} accessibilityLabel="Previous question" />}
              <Btn small={!wide} kind="primary" label={isLast ? (wide ? "Save" : "Save") : wide ? "Save & Next" : "Next"} icon={isLast ? "checkmark" : "chevron-forward"} onPress={saveAndNext} />
              {!wide && <Btn small kind="plain" label="" icon="grid-outline" onPress={() => setPaletteOpen(true)} accessibilityLabel="Question palette" />}
            </View>
          </View>
          <View style={st.footer}>
            <SaveState state={exam.saveState} />
            {!wide && <Btn small kind="danger" label="Submit" onPress={onSubmit} />}
          </View>
        </View>

        {/* Palette */}
        {wide && <View style={st.side}>{palette}</View>}
      </View>

      {!wide && (
        <Modal visible={paletteOpen} transparent animationType="none" onRequestClose={() => setPaletteOpen(false)}>
          <View style={st.sheetBackdrop}>
            <View style={st.sheet}>
              <View style={st.sheetHead}>
                <Text style={st.sheetTitle}>Questions</Text>
                <Pressable onPress={() => setPaletteOpen(false)} accessibilityRole="button" accessibilityLabel="Close" style={pointer}>
                  <Ionicons name="close" size={22} color={X.ink} />
                </Pressable>
              </View>
              {palette}
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

function Palette({ exam, allowReview, onPick, candidate, onSubmit }) {
  const { session, questions, index, answers, marked, visited, counts } = exam;
  return (
    <View style={{ flex: 1 }}>
      <View style={st.candidate}>
        <Ionicons name="person-circle-outline" size={34} color={X.sub} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.candName} numberOfLines={1}>{candidate}</Text>
          <Text style={st.candSub}>{questions.length} questions</Text>
        </View>
      </View>
      <View style={{ paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: X.line }}>
        <Legend counts={counts} allowReview={allowReview} />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12 }}>
        {session.sections.map((sec, si) => (
          <View key={sec.id + si} style={{ marginBottom: 14 }}>
            <Text style={st.palSection}>{sec.name}</Text>
            <View style={st.grid}>
              {questions.map((q, i) => (q.sectionIndex !== si ? null : (
                <StatusChip
                  key={q.id}
                  status={questionStatus(q, answers, marked, visited)}
                  label={String(i + 1)}
                  current={i === index}
                  onPress={() => onPick(i)}
                  disabled={!exam.canOpen(i)}
                  a11y={`Question ${i + 1}`}
                />
              )))}
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={{ padding: 12, borderTopWidth: 1, borderTopColor: X.line }}>
        <Btn kind="danger" label="Submit Exam" icon="checkmark-done" onPress={onSubmit} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: X.bg },
  header: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: X.head, paddingHorizontal: 16, paddingVertical: 10 },
  title: { fontFamily: Fonts.bold, fontSize: 17, color: X.headInk },
  subtitle: { fontFamily: Fonts.regular, fontSize: 12, color: "rgba(255,255,255,0.75)", marginTop: 1 },
  simTag: { fontFamily: Fonts.medium, fontSize: 11, color: "rgba(255,255,255,0.7)", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  iconBtn: { width: 34, height: 34, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
  tabs: { flexGrow: 0, backgroundColor: X.panel, borderBottomWidth: 1, borderBottomColor: X.line },
  tab: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 3, borderBottomColor: "transparent", flexDirection: "row", gap: 6, alignItems: "baseline" },
  tabOn: { borderBottomColor: X.accent },
  tabText: { fontFamily: Fonts.semiBold, fontSize: 13, color: X.sub },
  tabTextOn: { color: X.accent },
  tabCount: { fontFamily: Fonts.regular, fontSize: 11, color: X.faint },
  body: { flex: 1, flexDirection: "row" },
  qWrap: { padding: 20, maxWidth: 900, width: "100%" },
  actions: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", padding: 10, backgroundColor: X.panel, borderTopWidth: 1, borderTopColor: X.line },
  actionsLeft: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  actionsRight: { flexDirection: "row", gap: 8 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 12, paddingVertical: 6, backgroundColor: X.panel, borderTopWidth: 1, borderTopColor: X.line },
  side: { width: 300, backgroundColor: X.panel, borderLeftWidth: 1, borderLeftColor: X.line },
  candidate: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderBottomWidth: 1, borderBottomColor: X.line },
  candName: { fontFamily: Fonts.semiBold, fontSize: 14, color: X.ink },
  candSub: { fontFamily: Fonts.regular, fontSize: 12, color: X.sub },
  palSection: { fontFamily: Fonts.semiBold, fontSize: 12, color: X.sub, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  sheetBackdrop: { flex: 1, backgroundColor: "rgba(10,20,30,0.5)", justifyContent: "flex-end" },
  sheet: { height: "80%", backgroundColor: X.panel, borderTopLeftRadius: 12, borderTopRightRadius: 12, overflow: "hidden" },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 14, borderBottomWidth: 1, borderBottomColor: X.line },
  sheetTitle: { fontFamily: Fonts.bold, fontSize: 16, color: X.ink },
});
