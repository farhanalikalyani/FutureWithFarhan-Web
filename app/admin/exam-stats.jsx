// Admin: Exam Simulator participation and results.
import { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { collection, getDocs, query, where, limit } from "firebase/firestore";
import { db } from "../../firebase/config";
import { getAllExamResults } from "../../firebase/exam";
import { getAllUsers } from "../../firebase/admin";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { webPress, shadowSm, ResponsiveGrid } from "../../components/ui/Cards";
import { formatDuration } from "../../components/exam/format";

export default function AdminExamStats() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [results, setResults] = useState(null);
  const [users, setUsers] = useState({});
  const [activeNow, setActiveNow] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getAllExamResults().then(setResults).catch((e) => { setError(e.message); setResults([]); });
    getAllUsers().then((list) => setUsers(Object.fromEntries(list.map((u) => [u.id, u])))).catch(() => {});
    getDocs(query(collection(db, "examSessions"), where("status", "==", "active"), limit(500)))
      .then((s) => setActiveNow(s.size)).catch(() => setActiveNow(null));
  }, []);

  const byExam = useMemo(() => {
    const m = {};
    (results || []).forEach((r) => {
      const k = r.profileId;
      const a = m[k] || (m[k] = { name: r.shortName || r.profileName, attempts: 0, students: new Set(), pct: 0, acc: 0, timeouts: 0, full: 0, time: 0 });
      a.attempts += 1;
      a.students.add(r.userId);
      a.pct += Number(r.percentage) || 0;
      a.acc += Number(r.accuracy) || 0;
      a.time += r.timeUsedSec || 0;
      if (r.submitReason === "timeout") a.timeouts += 1;
      if (r.mode === "full") a.full += 1;
    });
    return Object.entries(m).map(([id, a]) => ({ id, ...a, students: a.students.size, pct: a.pct / a.attempts, acc: a.acc / a.attempts }))
      .sort((x, y) => y.attempts - x.attempts);
  }, [results]);

  const totalStudents = useMemo(() => new Set((results || []).map((r) => r.userId)).size, [results]);
  const nameOf = (uid) => users[uid]?.name || users[uid]?.displayName || users[uid]?.email || uid.slice(0, 8) + "…";

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <View style={[st.header, { paddingTop: insets.top + 14 }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/admin"))} accessibilityRole="button" accessibilityLabel="Back" style={webPress}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <Text style={st.headerTitle}>Exam Simulator Statistics</Text>
      </View>
      <ScrollView contentContainerStyle={st.page}>
        {!!error && <Text style={[st.p, { color: Colors.error }]}>{error}</Text>}
        {!results ? <ActivityIndicator color={Colors.primary} /> : (
          <>
            <ResponsiveGrid minItemWidth={150} gap={10}>
              <Tile label="Attempts submitted" value={results.length} />
              <Tile label="Students taking tests" value={totalStudents} />
              <Tile label="In progress now" value={activeNow ?? "-"} />
              <Tile label="Timed out" value={results.filter((r) => r.submitReason === "timeout").length} />
            </ResponsiveGrid>
            {results.length >= 1000 && <Text style={st.small}>Showing the latest 1000 attempts.</Text>}

            <Text style={st.h2}>By exam</Text>
            <View style={[st.panel, shadowSm, { padding: 0 }]}>
              <View style={[st.tr, st.th]}>
                {["Exam", "Attempts", "Students", "Full papers", "Avg score", "Avg accuracy", "Time spent"].map((h, i) => (
                  <Text key={h} style={[st.td, i === 0 && { flex: 1.6 }]}>{h}</Text>
                ))}
              </View>
              {byExam.length === 0 && <Text style={[st.p, { padding: 12 }]}>No attempts yet.</Text>}
              {byExam.map((e) => (
                <View key={e.id} style={st.tr}>
                  <Text style={[st.td, { flex: 1.6 }]}>{e.name}</Text>
                  <Text style={st.td}>{e.attempts}</Text>
                  <Text style={st.td}>{e.students}</Text>
                  <Text style={st.td}>{e.full}</Text>
                  <Text style={st.td}>{e.pct.toFixed(1)}%</Text>
                  <Text style={st.td}>{e.acc.toFixed(1)}%</Text>
                  <Text style={st.td}>{formatDuration(e.time)}</Text>
                </View>
              ))}
            </View>

            <Text style={st.h2}>Recent attempts</Text>
            <View style={[st.panel, shadowSm, { padding: 0 }]}>
              {results.slice(0, 50).map((r) => (
                <View key={r.id} style={st.tr}>
                  <Text style={[st.td, { flex: 1.6 }]} numberOfLines={1}>{nameOf(r.userId)}</Text>
                  <Text style={[st.td, { flex: 1.6 }]} numberOfLines={1}>{r.shortName} · {r.mode === "full" ? "full" : r.mode}</Text>
                  <Text style={st.td}>{r.percentage}%</Text>
                  <Text style={st.td}>{r.correct}/{r.totalQuestions}</Text>
                  <Text style={st.td}>{r.submittedAt?.toDate?.().toLocaleDateString() || ""}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Tile({ label, value }) {
  return (
    <View style={[st.tile, shadowSm]}>
      <Text style={st.tileValue}>{String(value)}</Text>
      <Text style={st.small}>{label}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: Colors.primaryDark, paddingHorizontal: 16, paddingBottom: 14 },
  headerTitle: { color: "#FFFFFF", fontSize: 19, fontFamily: Fonts.headingBold },
  page: { padding: 16, paddingBottom: 40, maxWidth: 1100, width: "100%", alignSelf: "center" },
  h2: { fontFamily: Fonts.heading, fontSize: 17, color: Colors.textPrimary, marginTop: 22, marginBottom: 8 },
  p: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary },
  small: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  panel: { backgroundColor: Colors.surface, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, overflow: "hidden" },
  tile: { backgroundColor: Colors.surface, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 14 },
  tileValue: { fontFamily: Fonts.headingBold, fontSize: 22, color: Colors.textPrimary },
  tr: { flexDirection: "row", borderTopWidth: 1, borderTopColor: Colors.border },
  th: { borderTopWidth: 0, backgroundColor: Colors.tint },
  td: { flex: 1, padding: 10, fontFamily: Fonts.medium, fontSize: 12, color: Colors.textPrimary },
});
