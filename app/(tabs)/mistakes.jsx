// Mistake notebook: every question the student got wrong in practice or in a
// submitted exam, written by the server. Re-trying is checked on the server; a
// right answer moves the question to "Cleared".
import { View, Text, StyleSheet, Pressable, ActivityIndicator, ScrollView, Platform } from "react-native";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { getMistakes, reviewMistake, removeMistake } from "../../firebase/learning";
import { examErrorMessage } from "../../firebase/exam";
import { subjectLabel } from "../../constants/examProfiles";
import MathText from "../../components/exam/MathText";
import { RefreshableScrollView } from "../../components/ui/PullToRefresh";
import { EmptyState } from "../../components/ui/EmptyState";
import { ScreenHeader, Card, Muted, ls } from "../../components/learning/ui";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { notify, confirmAction } from "../../utils/notify";

const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;
const fmtDate = (t) => (t?.toDate ? t.toDate().toLocaleDateString() : "");

export default function MistakesScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState("open");
  const [subject, setSubject] = useState("All");
  const [picked, setPicked] = useState({});
  const [checked, setChecked] = useState({});
  const [busy, setBusy] = useState({});

  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      setItems(await getMistakes(user.uid, { includeResolved: true }));
    } catch (e) {
      console.log("Mistakes error:", e);
      setError("Could not load your notebook. Check your connection and pull to refresh.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const open = items.filter((m) => !m.resolved);
  const cleared = items.filter((m) => m.resolved);
  const list = view === "open" ? open : cleared;
  const subjects = useMemo(() => ["All", ...new Set(list.map((m) => subjectLabel(m.subject)).filter(Boolean))], [list]);
  const shown = list.filter((m) => subject === "All" || subjectLabel(m.subject) === subject);

  async function retry(m) {
    const answer = picked[m.id];
    if (!answer) return;
    setBusy((b) => ({ ...b, [m.id]: true }));
    try {
      const res = await reviewMistake(m.id, answer);
      setChecked((c) => ({ ...c, [m.id]: res }));
    } catch (e) {
      notify("Could not check", examErrorMessage(e));
    } finally {
      setBusy((b) => ({ ...b, [m.id]: false }));
    }
  }

  function done(m) {
    const res = checked[m.id];
    setItems((all) => all.map((x) => (x.id === m.id ? { ...x, resolved: !!res?.correct || x.resolved, correct: res?.correctOption || x.correct } : x)));
    setPicked(({ [m.id]: _, ...rest }) => rest);
    setChecked(({ [m.id]: _, ...rest }) => rest);
  }

  function remove(m) {
    confirmAction("Remove from notebook?", "It comes back if you get it wrong again.", async () => {
      try {
        await removeMistake(user.uid, m.id);
        setItems((all) => all.filter((x) => x.id !== m.id));
      } catch (e) {
        notify("Error", "Could not remove it. Try again.");
      }
    });
  }

  if (!user) {
    return (
      <View style={ls.screen}>
        <ScreenHeader title="Mistake Notebook" subtitle="Questions you got wrong, ready for a second try" />
        <EmptyState icon="log-in-outline" title="Sign in to see your notebook" />
      </View>
    );
  }

  return (
    <View style={ls.screen}>
      <RefreshableScrollView refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }}>
        <ScreenHeader
          title="Mistake Notebook"
          subtitle="Every question you got wrong in practice or a test. Answer it right to clear it."
        />
        <View style={ls.body}>
          <View style={[ls.row, { flexWrap: "wrap" }]}>
            {[["open", `To review (${open.length})`], ["cleared", `Cleared (${cleared.length})`]].map(([id, label]) => (
              <Pressable
                key={id}
                onPress={() => { setView(id); setSubject("All"); }}
                style={[ls.chip, view === id && ls.chipActive, webPress]}
                accessibilityRole="button"
                accessibilityState={{ selected: view === id }}
              >
                <Text style={[ls.chipText, view === id && ls.chipTextActive]}>{label}</Text>
              </Pressable>
            ))}
          </View>
          {subjects.length > 2 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {subjects.map((s) => (
                <Pressable key={s} onPress={() => setSubject(s)} style={[ls.chip, subject === s && ls.chipActive, webPress]}
                  accessibilityRole="button" accessibilityState={{ selected: subject === s }}>
                  <Text style={[ls.chipText, subject === s && ls.chipTextActive]}>{s}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          {loading ? (
            <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
          ) : error ? (
            <Card><Muted style={{ color: Colors.error }}>{error}</Muted></Card>
          ) : shown.length === 0 ? (
            view === "open" ? (
              <EmptyState
                icon="checkmark-done-outline"
                title={items.length ? "Nothing left to review" : "Your notebook is empty"}
                subtitle={items.length
                  ? "You have cleared every question you got wrong. Keep practising."
                  : "When you answer a question wrong in MCQ practice or a test, it is saved here with the right answer."}
                actionLabel="Practise MCQs"
                onAction={() => router.push("/mcqs")}
              />
            ) : (
              <EmptyState icon="trophy-outline" title="No cleared questions yet" subtitle="Re-try a question and answer it right to clear it." />
            )
          ) : (
            shown.map((m) => {
              const res = checked[m.id];
              const mine = picked[m.id];
              const reviewing = view === "open";
              return (
                <Card key={m.id}>
                  <View style={[ls.row, { justifyContent: "space-between", marginBottom: 8, flexWrap: "wrap" }]}>
                    <Text style={styles.meta}>
                      {subjectLabel(m.subject)}{m.topic ? " · " + m.topic : ""}
                    </Text>
                    <Text style={styles.meta}>
                      Wrong {m.wrongCount || 1}× · {m.source === "exam" ? "test" : "practice"} · {fmtDate(m.lastWrongAt)}
                    </Text>
                  </View>
                  <MathText style={styles.statement}>{m.statement}</MathText>
                  <View style={{ gap: 8, marginTop: 12 }}>
                    {(m.options || []).map((o) => {
                      let state = null;
                      if (!reviewing) state = o.id === m.correct ? "right" : null;
                      else if (res) state = o.id === res.correctOption ? "right" : o.id === mine ? "wrong" : null;
                      const sel = reviewing && !res && mine === o.id;
                      return (
                        <Pressable
                          key={o.id}
                          disabled={!reviewing || !!res}
                          onPress={() => setPicked((p) => ({ ...p, [m.id]: o.id }))}
                          style={[
                            styles.option,
                            sel && styles.optionSel,
                            state === "right" && styles.optionRight,
                            state === "wrong" && styles.optionWrong,
                            reviewing && !res && webPress,
                          ]}
                          accessibilityRole="radio"
                          accessibilityLabel={`Option ${o.id}: ${o.text}${state === "right" ? ", correct answer" : state === "wrong" ? ", your answer, wrong" : ""}`}
                          accessibilityState={{ checked: sel, disabled: !reviewing || !!res }}
                        >
                          <Text style={styles.optionId}>{o.id}</Text>
                          <View style={{ flex: 1 }}><MathText style={styles.optionText}>{o.text}</MathText></View>
                          {state === "right" && <Ionicons name="checkmark-circle" size={18} color={Colors.success} />}
                          {state === "wrong" && <Ionicons name="close-circle" size={18} color={Colors.error} />}
                        </Pressable>
                      );
                    })}
                  </View>
                  {reviewing && !res && (
                    <Muted style={{ marginTop: 10 }}>
                      Last time you chose {m.chosen}. Try again without looking at the answer.
                    </Muted>
                  )}
                  {(res || !reviewing) && (
                    <View style={styles.explain}>
                      {res && (
                        <Text style={[styles.verdict, { color: res.correct ? Colors.success : Colors.error }]}>
                          {res.correct ? "Correct! Cleared from your notebook." : `Not yet: the answer is ${res.correctOption}.`}
                        </Text>
                      )}
                      {!!(res ? res.explanation : m.explanation) && (
                        <MathText style={styles.explainText}>{res ? res.explanation : m.explanation}</MathText>
                      )}
                    </View>
                  )}
                  <View style={[ls.row, { marginTop: 12, flexWrap: "wrap" }]}>
                    {reviewing && !res && (
                      <Pressable
                        onPress={() => retry(m)}
                        disabled={!mine || busy[m.id]}
                        style={[styles.primary, (!mine || busy[m.id]) && { opacity: 0.5 }, webPress]}
                        accessibilityRole="button"
                      >
                        {busy[m.id] ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.primaryText}>Check answer</Text>}
                      </Pressable>
                    )}
                    {res && (
                      <Pressable onPress={() => done(m)} style={[styles.primary, webPress]} accessibilityRole="button">
                        <Text style={styles.primaryText}>{res.correct ? "Done" : "Try later"}</Text>
                      </Pressable>
                    )}
                    <Pressable onPress={() => router.push({ pathname: "/mentor", params: { mode: "explain", questionId: m.id } })} style={[styles.ghost, webPress]} accessibilityRole="button">
                      <Text style={[styles.ghostText, { color: Colors.primary }]}>Explain with AI Mentor</Text>
                    </Pressable>
                    <Pressable onPress={() => remove(m)} style={[styles.ghost, webPress]} accessibilityRole="button">
                      <Text style={styles.ghostText}>Remove</Text>
                    </Pressable>
                  </View>
                </Card>
              );
            })
          )}
        </View>
      </RefreshableScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  meta: { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: Fonts.medium },
  statement: { fontSize: Fonts.sizes.md, color: Colors.textPrimary, fontFamily: Fonts.medium, lineHeight: 24 },
  option: {
    flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 12, padding: 12, backgroundColor: Colors.white,
  },
  optionSel: { borderColor: Colors.primary, backgroundColor: Colors.primary + "12" },
  optionRight: { borderColor: Colors.success, backgroundColor: Colors.success + "14" },
  optionWrong: { borderColor: Colors.error, backgroundColor: Colors.error + "12" },
  optionId: { fontFamily: Fonts.bold, color: Colors.textSecondary, width: 18 },
  optionText: { fontSize: Fonts.sizes.sm, color: Colors.textPrimary, lineHeight: 20 },
  explain: { marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: Colors.background, gap: 6 },
  verdict: { fontFamily: Fonts.bold, fontSize: Fonts.sizes.sm },
  explainText: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, lineHeight: 20 },
  primary: { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10, minWidth: 120, alignItems: "center" },
  primaryText: { color: "#FFFFFF", fontFamily: Fonts.semiBold, fontSize: Fonts.sizes.sm },
  ghost: { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: Colors.border },
  ghostText: { color: Colors.textSecondary, fontFamily: Fonts.semiBold, fontSize: Fonts.sizes.sm },
});
