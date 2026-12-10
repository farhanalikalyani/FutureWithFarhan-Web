// Paper-based layout (MDCAT): a question booklet on the left and an OMR-style
// answer sheet on the right. On narrow screens the two are tabs.
// Answering in either place records the same answer.
import { useRef, useState } from "react";
import { View, Text, ScrollView, Pressable, useWindowDimensions, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Fonts } from "../../constants/fonts";
import { X, Btn, Timer, SaveState, SampleTag, pointer, focus } from "./ExamKit";
import MathText from "./MathText";

export default function OmrLayout({ exam, candidate, onSubmit, onFullscreen }) {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const [tab, setTab] = useState("booklet");
  const { session, questions, answers } = exam;
  const booklet = useRef(null);
  const positions = useRef({});
  const answered = Object.keys(answers).length;

  const jump = (i) => {
    if (!wide) setTab("booklet");
    exam.goTo(i);
    const qy = positions.current["q" + i];
    const sy = positions.current["s" + questions[i]?.sectionIndex];
    const y = qy != null && sy != null ? qy + sy : null;
    if (y != null) setTimeout(() => booklet.current?.scrollTo({ y: Math.max(0, y - 8), animated: false }), wide ? 0 : 60);
  };

  const Booklet = (
    <ScrollView ref={booklet} style={{ flex: 1 }} contentContainerStyle={st.booklet}>
      <View style={st.cover}>
        <Text style={st.coverTitle}>{session.shortName}: Question Booklet</Text>
        <Text style={st.coverSub}>{session.variantName} · {questions.length} questions · FWF practice simulation of a paper-based test</Text>
      </View>
      {session.sections.map((sec, si) => (
        <View key={sec.id + si} onLayout={(e) => { positions.current["s" + si] = e.nativeEvent.layout.y; }}>
          <Text style={st.part} accessibilityRole="header">{sec.name}</Text>
          {questions.map((q, i) => (q.sectionIndex !== si ? null : (
            <View
              key={q.id}
              onLayout={(e) => { positions.current["q" + i] = e.nativeEvent.layout.y; }}
              style={[st.bq, exam.index === i && st.bqOn]}
            >
              <View style={st.bqRow}>
                <Text style={st.bqNum}>{i + 1}.</Text>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <SampleTag q={q} />
                  <MathText style={st.bqText}>{q.statement}</MathText>
                  <View style={st.bqOptions}>
                    {q.options.map((o) => {
                      const on = answers[q.id] === o.id;
                      return (
                        <Pressable
                          key={o.id}
                          onPress={() => { exam.goTo(i); exam.selectFor(q.id, o.id); }}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: on }}
                          accessibilityLabel={`Question ${i + 1} option ${o.id}`}
                          style={({ focused }) => [st.bqOpt, on && st.bqOptOn, pointer, focused && focus]}
                        >
                          <Text style={[st.bqLetter, on && { color: "#FFFFFF", backgroundColor: X.ink }]}>{o.id}</Text>
                          <View style={{ flex: 1, minWidth: 0 }}><MathText style={st.bqOptText}>{o.text}</MathText></View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>
            </View>
          )))}
        </View>
      ))}
      <Text style={st.end}>End of booklet</Text>
    </ScrollView>
  );

  const Sheet = (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={st.sheet}>
      <Text style={st.sheetTitle}>Answer Sheet</Text>
      <Text style={st.sheetSub}>{candidate} · {answered}/{questions.length} filled</Text>
      {questions.map((q, i) => (
        <View key={q.id} style={[st.row, i % 5 === 4 && { marginBottom: 8 }]}>
          <Pressable onPress={() => jump(i)} accessibilityRole="link" accessibilityLabel={`Go to question ${i + 1}`} style={({ focused }) => [pointer, focused && focus]}>
            <Text style={[st.rowNum, exam.index === i && { color: X.accent, textDecorationLine: "underline" }]}>{i + 1}</Text>
          </Pressable>
          {q.options.map((o) => {
            const on = answers[q.id] === o.id;
            return (
              <Pressable
                key={o.id}
                onPress={() => exam.selectFor(q.id, o.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`Question ${i + 1} bubble ${o.id}`}
                style={({ focused }) => [st.bubble, on && st.bubbleOn, pointer, focused && focus]}
              >
                <Text style={[st.bubbleText, on && { color: "#FFFFFF" }]}>{o.id}</Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => exam.clear(q.id)}
            disabled={!answers[q.id]}
            accessibilityRole="button"
            accessibilityLabel={`Clear question ${i + 1}`}
            style={({ focused }) => [st.clear, !answers[q.id] && { opacity: 0 }, pointer, focused && focus]}
          >
            <Ionicons name="close" size={14} color={X.sub} />
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );

  return (
    <View style={st.root}>
      <View style={st.header}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.title} numberOfLines={1}>{session.shortName} paper</Text>
          <Text style={st.subtitle} numberOfLines={1}>Paper-based test · FWF practice simulation</Text>
        </View>
        {Platform.OS === "web" && wide && (
          <Pressable onPress={onFullscreen} accessibilityRole="button" accessibilityLabel="Full screen" style={({ focused }) => [st.iconBtn, pointer, focused && focus]}>
            <Ionicons name="expand-outline" size={18} color="#FFFFFF" />
          </Pressable>
        )}
        <Timer ms={exam.timerMs} compact={!wide} />
        <Btn kind="danger" small={!wide} label={wide ? "Hand in paper" : "Submit"} icon="checkmark-done" onPress={onSubmit} />
      </View>

      {!wide && (
        <View style={st.tabs}>
          {[["booklet", "Question booklet"], ["sheet", "Answer sheet"]].map(([k, label]) => (
            <Pressable key={k} onPress={() => setTab(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} style={({ focused }) => [st.tab, tab === k && st.tabOn, pointer, focused && focus]}>
              <Text style={[st.tabText, tab === k && { color: X.accent }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={{ flex: 1, flexDirection: "row" }}>
        {(wide || tab === "booklet") && <View style={{ flex: 1, minWidth: 0 }}>{Booklet}</View>}
        {(wide || tab === "sheet") && <View style={[wide ? st.sheetSide : { flex: 1 }]}>{Sheet}</View>}
      </View>
      <View style={st.footer}><SaveState state={exam.saveState} /></View>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#EDEDED" },
  header: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#2C3E50", paddingHorizontal: 14, paddingVertical: 10 },
  title: { fontFamily: Fonts.bold, fontSize: 17, color: "#FFFFFF" },
  subtitle: { fontFamily: Fonts.regular, fontSize: 12, color: "rgba(255,255,255,0.75)" },
  iconBtn: { width: 34, height: 34, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
  tabs: { flexDirection: "row", backgroundColor: X.panel, borderBottomWidth: 1, borderBottomColor: X.line },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderBottomWidth: 3, borderBottomColor: "transparent" },
  tabOn: { borderBottomColor: X.accent },
  tabText: { fontFamily: Fonts.semiBold, fontSize: 13, color: X.sub },
  booklet: { padding: 16, maxWidth: 860, width: "100%", alignSelf: "center", backgroundColor: "#FFFFFF", minHeight: "100%" },
  cover: { borderBottomWidth: 2, borderBottomColor: X.ink, paddingBottom: 10, marginBottom: 12 },
  coverTitle: { fontFamily: Fonts.bold, fontSize: 18, color: X.ink },
  coverSub: { fontFamily: Fonts.regular, fontSize: 12, color: X.sub, marginTop: 2 },
  part: { fontFamily: Fonts.bold, fontSize: 15, color: X.ink, backgroundColor: "#F2F3F4", paddingHorizontal: 10, paddingVertical: 6, marginTop: 14, marginBottom: 6 },
  bq: { paddingVertical: 10, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: "#ECECEC" },
  bqOn: { backgroundColor: "#FBFCFE" },
  bqRow: { flexDirection: "row", gap: 8 },
  bqNum: { fontFamily: Fonts.bold, fontSize: 15, color: X.ink, width: 34 },
  bqText: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 23, color: X.ink },
  bqOptions: { marginTop: 8, gap: 4 },
  bqOpt: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4, paddingHorizontal: 4, borderRadius: 4 },
  bqOptOn: { backgroundColor: "#F2F4F4" },
  bqLetter: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: X.ink, textAlign: "center", lineHeight: 20, fontFamily: Fonts.semiBold, fontSize: 12, color: X.ink, overflow: "hidden" },
  bqOptText: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22, color: X.ink },
  end: { textAlign: "center", fontFamily: Fonts.medium, fontSize: 12, color: X.sub, marginVertical: 20 },
  sheetSide: { width: 300, borderLeftWidth: 1, borderLeftColor: X.line, backgroundColor: "#FFFDF5" },
  sheet: { padding: 14, backgroundColor: "#FFFDF5" },
  sheetTitle: { fontFamily: Fonts.bold, fontSize: 15, color: "#7B241C", textAlign: "center" },
  sheetSub: { fontFamily: Fonts.regular, fontSize: 12, color: X.sub, textAlign: "center", marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 2 },
  rowNum: { width: 32, textAlign: "right", fontFamily: Fonts.semiBold, fontSize: 12, color: "#7B241C", marginRight: 4 },
  bubble: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.2, borderColor: "#C0392B", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  bubbleOn: { backgroundColor: "#17202A", borderColor: "#17202A" },
  bubbleText: { fontFamily: Fonts.medium, fontSize: 11, color: "#C0392B" },
  clear: { width: 22, height: 22, alignItems: "center", justifyContent: "center" },
  footer: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: X.panel, borderTopWidth: 1, borderTopColor: X.line, alignItems: "center" },
});
