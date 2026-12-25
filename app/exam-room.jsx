// The exam itself. A root-level screen, so the site's sidebar and tab bar are
// not shown. The session id is a query parameter (?session=...) so a browser
// refresh on GitHub Pages reloads this same page and resumes the attempt.
import { useCallback, useState } from "react";
import { View, Text, ActivityIndicator, Platform, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "../context/AuthContext";
import { Fonts } from "../constants/fonts";
import useExamSession from "../components/exam/useExamSession";
import CbtLayout from "../components/exam/CbtLayout";
import FastLayout from "../components/exam/FastLayout";
import OmrLayout from "../components/exam/OmrLayout";
import { X, Btn, Dialog, SummaryTable, Banner } from "../components/exam/ExamKit";
import { formatClock } from "../components/exam/useExamSession";
import { useEffect } from "react";
import Protected from "../components/ui/Protected";

export default function ExamRoom() {
  const { session: sessionId } = useLocalSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && !user) router.replace("/(auth)/login");
  }, [authLoading, user]);

  if (authLoading || !user || !sessionId) {
    return (
      <View style={st.center}>
        {!sessionId && !authLoading ? <Text style={st.msg}>No exam selected.</Text> : <ActivityIndicator size="large" color={X.accent} />}
      </View>
    );
  }
  return <Room sessionId={String(sessionId)} user={user} />;
}

function Room({ sessionId, user }) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);

  const onFinished = useCallback((resultId) => {
    if (Platform.OS === "web" && typeof document !== "undefined" && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    router.replace({ pathname: "/exam-result", params: { id: resultId } });
  }, [router]);

  const exam = useExamSession(sessionId, { onFinished });
  const candidate = user.displayName || user.email || "Candidate";

  const toggleFullscreen = () => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  if (exam.loading && !exam.session) {
    return (
      <View style={st.center}>
        <ActivityIndicator size="large" color={X.accent} />
        <Text style={[st.msg, { marginTop: 12 }]}>Loading your exam…</Text>
      </View>
    );
  }
  if (exam.error && !exam.session) {
    return (
      <View style={st.center}>
        <Text style={st.msg}>{exam.error}</Text>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          <Btn label="Try again" kind="primary" onPress={exam.reload} />
          <Btn label="Exam Simulator" onPress={() => router.replace("/simulator")} />
        </View>
      </View>
    );
  }
  if (!exam.session || !exam.current) {
    return <View style={st.center}><ActivityIndicator size="large" color={X.accent} /></View>;
  }

  const { counts, session } = exam;
  const layout = session.layout;
  const allowReview = session.navigation?.allowReview !== false;
  const isFast = layout === "fast";

  const props = { exam, candidate, onSubmit: () => setConfirmOpen(true), onFullscreen: toggleFullscreen };

  return (
    <View style={{ flex: 1 }}>
      <Banner notice={exam.notice} onClose={exam.dismissNotice} />
      <Protected seed={sessionId} style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
        {layout === "fast" ? (
          <FastLayout {...props} onShowInstructions={() => setInstructionsOpen(true)} />
        ) : layout === "omr" ? (
          <OmrLayout {...props} />
        ) : (
          <CbtLayout {...props} />
        )}
      </Protected>

      {/* Final submission */}
      <Dialog
        visible={confirmOpen}
        title={isFast ? "Log out and end the test?" : layout === "omr" ? "Hand in your paper?" : "Submit examination?"}
        onClose={() => setConfirmOpen(false)}
        actions={[
          <Btn key="no" label={isFast ? "No" : "Return to exam"} onPress={() => setConfirmOpen(false)} disabled={exam.submitting} />,
          <Btn
            key="yes"
            kind="danger"
            label={exam.submitting ? "Submitting…" : isFast ? "Yes, log out" : "Submit"}
            onPress={() => exam.submit("manual")}
            disabled={exam.submitting}
          />,
        ]}
      >
        <Text style={st.dialogText}>
          {isFast
            ? "Once you log out the test is over and you cannot go back to any section."
            : "After submitting you cannot change any answer."}
        </Text>
        <View style={{ height: 12 }} />
        <SummaryTable rows={[
          ["Total questions", String(exam.questions.length)],
          ["Answered", String(counts.answered + counts.answeredMarked)],
          ["Not answered", String(counts.notAnswered + counts.marked + counts.notVisited)],
          ...(allowReview ? [["Marked for review", String(counts.marked + counts.answeredMarked)]] : []),
          ["Not visited", String(counts.notVisited)],
          [isFast ? "Time left in this section" : "Time left", formatClock(exam.timerMs)],
        ]} />
      </Dialog>

      {/* Time warnings */}
      <Dialog
        visible={!!exam.warning}
        title="Time warning"
        onClose={exam.dismissWarning}
        actions={<Btn kind="primary" label="Continue" onPress={exam.dismissWarning} />}
      >
        <Text style={[st.dialogText, { fontFamily: Fonts.semiBold, fontSize: 16 }]}>{exam.warning}</Text>
        <Text style={[st.dialogText, { marginTop: 6 }]}>
          {session.sectional && exam.currentSection < session.sections.length - 1
            ? "When this section's time ends you will move to the next section automatically."
            : "When the time ends your exam is submitted automatically with the answers you have saved."}
        </Text>
      </Dialog>

      {/* FAST: instructions can be viewed during the test */}
      <Dialog
        visible={instructionsOpen}
        title="Instructions"
        onClose={() => setInstructionsOpen(false)}
        actions={<Btn label="Back to test" kind="primary" onPress={() => setInstructionsOpen(false)} />}
      >
        <SummaryTable rows={session.sections.map((s, i) => [
          `${i + 1}. ${s.name}`,
          `${s.count} Q · ${Math.round(s.minutes)} min · weight ${s.marks}${s.negative > 0 ? " · negative" : ""}`,
        ])} />
        <Text style={[st.dialogText, { marginTop: 12 }]}>
          You can move back and forth inside a section, but you cannot return to a section after leaving it.
          "Reset" de-selects an answer. "Log Off" on the last question ends the test.
        </Text>
      </Dialog>

      {exam.submitting && (
        <View style={st.overlay} accessibilityLiveRegion="assertive">
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={st.overlayText}>Submitting your answers…</Text>
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: X.bg },
  msg: { fontFamily: Fonts.medium, fontSize: 15, color: X.ink, textAlign: "center" },
  dialogText: { fontFamily: Fonts.regular, fontSize: 14, color: X.ink, lineHeight: 21 },
  overlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(10,20,30,0.6)", alignItems: "center", justifyContent: "center" },
  overlayText: { fontFamily: Fonts.semiBold, fontSize: 15, color: "#FFFFFF", marginTop: 12 },
});
