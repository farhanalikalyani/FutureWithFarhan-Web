// FAST-NUCES style layout, following the FAST Admission Test Guide:
// - each section has its own timer shown on every page
// - Skip Back / Skip Forward move inside the current section only
// - a red notice marks the first and last question of a section
// - "Next Section" appears on the last question and asks for confirmation
// - "View Unanswered Questions" lists blanks in the current section
// - "Reset" de-selects an answer
// - on the last question of the last section, "Log Off" ends the test
// - the test is mouse-only, so there are no keyboard shortcuts here
import { useState } from "react";
import { View, Text, ScrollView, Pressable, useWindowDimensions, StyleSheet } from "react-native";
import { Fonts } from "../../constants/fonts";
import { X, Btn, Timer, SaveState, SampleTag, Options, Dialog, SummaryTable, pointer, focus } from "./ExamKit";
import MathText from "./MathText";

export default function FastLayout({ exam, candidate, onSubmit, onShowInstructions }) {
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  const { session, questions, index, current, answers, currentSection } = exam;
  const [unansweredOpen, setUnansweredOpen] = useState(false);
  const [confirmSection, setConfirmSection] = useState(false);

  const sec = session.sections[currentSection] || {};
  const inSection = questions.map((q, i) => ({ q, i })).filter((x) => x.q.sectionIndex === currentSection);
  const pos = inSection.findIndex((x) => x.i === index);
  const isFirst = pos === 0;
  const isLastInSection = pos === inSection.length - 1;
  const isLastSection = currentSection === session.sections.length - 1;
  const unanswered = inSection.filter((x) => !answers[x.q.id]);
  const negative = Number(sec.negative) > 0;

  return (
    <View style={st.root}>
      {/* Top bar: candidate, programme, section, time left for this section */}
      <View style={st.top}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.topTitle} numberOfLines={1}>{session.shortName} Admission Test (practice)</Text>
          <Text style={st.topSub} numberOfLines={1}>{candidate} · {session.variantName}</Text>
        </View>
        <View style={st.topLinks}>
          <Pressable onPress={onShowInstructions} accessibilityRole="button" style={({ focused }) => [pointer, focused && focus]}>
            <Text style={st.link}>Instructions</Text>
          </Pressable>
          <Pressable onPress={onSubmit} accessibilityRole="button" accessibilityLabel="Log out and end the test" style={({ focused }) => [pointer, focused && focus]}>
            <Text style={[st.link, { color: "#FFB4A8" }]}>Log Out</Text>
          </Pressable>
        </View>
      </View>

      <View style={st.infoBar}>
        <View style={st.infoItem}>
          <Text style={st.infoKey}>Section</Text>
          <Text style={st.infoVal}>{sec.name} ({currentSection + 1} of {session.sections.length})</Text>
        </View>
        <View style={st.infoItem}>
          <Text style={st.infoKey}>Questions in this section</Text>
          <Text style={st.infoVal}>{inSection.length}</Text>
        </View>
        <View style={st.infoItem}>
          <Text style={st.infoKey}>Weight / question</Text>
          <Text style={st.infoVal}>{sec.marks}{negative ? `  (negative: −${sec.negative * sec.marks})` : ""}</Text>
        </View>
        <View style={{ marginLeft: "auto" }}>
          <View style={st.timerBox}><Timer ms={exam.sectionRemainingMs} label="Time left for this section" /></View>
        </View>
      </View>

      {(isFirst || isLastInSection) && (
        <Text style={st.redNote} accessibilityLiveRegion="polite">
          {isLastInSection
            ? isLastSection
              ? "This is the last question of the test."
              : "This is the last question of this section. After you move to the next section you will NOT be able to return to it."
            : "This is the first question of this section."}
        </Text>
      )}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={[st.page, wide && { paddingHorizontal: 32 }]}>
        <Text style={st.qNum}>Question {pos + 1} of {inSection.length}</Text>
        <SampleTag q={current} />
        <MathText style={st.statement}>{current.statement}</MathText>
        <Options q={current} selected={answers[current.id]} onSelect={exam.select} disabled={!exam.editable} />
        <View style={{ flexDirection: "row", marginTop: 12 }}>
          <Btn small label="Reset" icon="refresh" onPress={() => exam.clear()} disabled={!answers[current.id]} accessibilityLabel="Reset: de-select your answer" />
        </View>
      </ScrollView>

      <View style={st.bottom}>
        <Btn label="Skip Back" icon="play-back" onPress={exam.prev} disabled={isFirst} small={!wide} />
        <Btn label={wide ? "View Unanswered Questions" : "Unanswered"} icon="list" onPress={() => setUnansweredOpen(true)} small={!wide} />
        {!isLastInSection && <Btn kind="primary" label="Skip Forward" icon="play-forward" onPress={exam.next} small={!wide} />}
        {isLastInSection && !isLastSection && <Btn kind="primary" label="Next Section" icon="arrow-forward-circle" onPress={() => setConfirmSection(true)} small={!wide} />}
        {isLastInSection && isLastSection && <Btn kind="danger" label="Log Off" icon="log-out-outline" onPress={onSubmit} small={!wide} />}
      </View>
      <View style={st.footer}><SaveState state={exam.saveState} /></View>

      <Dialog
        visible={unansweredOpen}
        title={`Unanswered questions in ${sec.name}`}
        onClose={() => setUnansweredOpen(false)}
        actions={<Btn label="Back" onPress={() => setUnansweredOpen(false)} />}
      >
        {unanswered.length === 0 ? (
          <Text style={st.dialogText}>You have answered every question in this section.</Text>
        ) : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {unanswered.map((x) => (
              <Pressable
                key={x.q.id}
                onPress={() => { exam.goTo(x.i); setUnansweredOpen(false); }}
                accessibilityRole="link"
                style={({ focused }) => [st.unLink, pointer, focused && focus]}
              >
                <Text style={st.unLinkText}>Question {inSection.findIndex((y) => y.i === x.i) + 1}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </Dialog>

      <Dialog
        visible={confirmSection}
        title="Confirm section change"
        onClose={() => setConfirmSection(false)}
        actions={[
          <Btn key="no" label="No" onPress={() => setConfirmSection(false)} />,
          <Btn key="yes" kind="primary" label="Yes, go to the next section" onPress={() => { setConfirmSection(false); exam.leaveSection("manual"); }} />,
        ]}
      >
        <Text style={st.dialogText}>
          If you click Yes you cannot return to {sec.name} under any circumstances.
        </Text>
        <View style={{ height: 12 }} />
        <SummaryTable rows={[
          ["Answered in this section", String(inSection.length - unanswered.length)],
          ["Unanswered in this section", String(unanswered.length)],
          ["Time left for this section", formatShort(exam.sectionRemainingMs)],
        ]} />
      </Dialog>
    </View>
  );
}

function formatShort(ms) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m} min ${s} s`;
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  top: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#22313F", paddingHorizontal: 16, paddingVertical: 10 },
  topTitle: { fontFamily: Fonts.bold, fontSize: 16, color: "#FFFFFF" },
  topSub: { fontFamily: Fonts.regular, fontSize: 12, color: "rgba(255,255,255,0.75)" },
  topLinks: { flexDirection: "row", gap: 16 },
  link: { fontFamily: Fonts.semiBold, fontSize: 13, color: "#FFFFFF", textDecorationLine: "underline" },
  infoBar: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 18, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: "#ECF0F1", borderBottomWidth: 1, borderBottomColor: X.line },
  infoItem: {},
  infoKey: { fontFamily: Fonts.regular, fontSize: 11, color: X.sub },
  infoVal: { fontFamily: Fonts.semiBold, fontSize: 14, color: X.ink },
  timerBox: { backgroundColor: "#22313F", borderRadius: 6, padding: 2 },
  redNote: { backgroundColor: X.dangerSoft, color: X.danger, fontFamily: Fonts.semiBold, fontSize: 13, paddingHorizontal: 16, paddingVertical: 8, textAlign: "center" },
  page: { padding: 18, maxWidth: 900, width: "100%", alignSelf: "center" },
  qNum: { fontFamily: Fonts.bold, fontSize: 15, color: X.ink, marginBottom: 10 },
  statement: { fontFamily: Fonts.regular, fontSize: 17, lineHeight: 27, color: X.ink },
  bottom: { flexDirection: "row", justifyContent: "center", gap: 10, flexWrap: "wrap", padding: 10, borderTopWidth: 1, borderTopColor: X.line, backgroundColor: "#F8F9F9" },
  footer: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: "#F8F9F9", alignItems: "center" },
  dialogText: { fontFamily: Fonts.regular, fontSize: 14, color: X.ink, lineHeight: 21 },
  unLink: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 4, borderWidth: 1, borderColor: X.accent },
  unLinkText: { fontFamily: Fonts.semiBold, fontSize: 13, color: X.accent, textDecorationLine: "underline" },
});
