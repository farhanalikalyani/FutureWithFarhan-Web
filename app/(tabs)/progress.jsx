// My Progress: weekly report, today's missions, recommendations, weak and strong
// topics, and mock-test trends. Built only from server-written records; where
// there is not enough data yet, the screen says so instead of guessing.
import { View, Text, StyleSheet, ActivityIndicator, Pressable, Platform } from "react-native";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { useLearningData, dailyGoalOf } from "../../components/learning/useLearningData";
import { ScreenHeader, Card, Muted, Bar, LinkButton, accuracyColor, ls } from "../../components/learning/ui";
import MissionList, { MissionSummary } from "../../components/learning/MissionList";
import { RefreshableScrollView } from "../../components/ui/PullToRefresh";
import { EmptyState } from "../../components/ui/EmptyState";
import WeeklyAccuracy from "../../components/learning/WeeklyAccuracy";
import { subjectLabel } from "../../constants/examProfiles";
import {
  weeklyReport, weeklyAccuracy, weakTopics, strongTopics, recommendations, dailyMissions,
  mockAnalytics, daysSinceLastMock, activityDay, subjectProgress, overallProgress, COVERED_AT,
} from "../../utils/insights";
import { getTopics, loadTestHistory } from "../../firebase/exam";
import Performance from "../../components/dashboard/Performance";
import SubjectPerformance from "../../components/dashboard/SubjectPerformance";
import { normalizeItem } from "../../components/dashboard/helpers";
import { computeStreakFrom, dayQuestionMap } from "../../components/dashboard/activityStats";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;
const pct = (x) => (x == null ? "–" : Math.round(x * 100) + "%");

export default function ProgressScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const data = useLearningData(user);
  const [refreshing, setRefreshing] = useState(false);
  const { profile, topics, unresolved, examResults } = data;
  const [available, setAvailable] = useState({}); // topics in the question bank, by subject
  const [history, setHistory] = useState([]);
  const [showCharts, setShowCharts] = useState(false);
  useEffect(() => { if (user) getTopics().then(setAvailable).catch(() => {}); }, [user]);
  // The charts also use tests from before the Exam Simulator, so they load only when opened.
  useEffect(() => { if (user && showCharts) loadTestHistory(user.uid).then(setHistory).catch(() => {}); }, [user, showCharts]);

  const view = useMemo(() => {
    const activity = profile?.activity || {};
    const report = weeklyReport(activity);
    const weak = weakTopics(topics);
    const strong = strongTopics(topics);
    const lastMockDays = daysSinceLastMock(examResults.map((r) => ({ ...r, createdAt: r.submittedAt })));
    const opts = { weak, unresolved, lastMockDays, report, subjectLabel };
    const subjects = subjectProgress(topics, available);
    return {
      subjects, overall: overallProgress(subjects), streak: computeStreakFrom(activity, []),
      days: Object.entries(dayQuestionMap(activity, [])).map(([day, questions]) => ({ day, questions, tests: Number(activity[day]?.tests) || 0, opens: Number(activity[day]?.opens) || 0 }))
        .filter((d) => d.questions || d.tests || d.opens).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 7),
      report, weak, strong, lastMockDays, weeks: weeklyAccuracy(activity),
      recs: recommendations(opts),
      missions: dailyMissions({ ...opts, today: activity[activityDay()], dailyGoal: dailyGoalOf(profile) }),
      mocks: mockAnalytics(examResults),
      practisedTopics: topics.filter((t) => t.attempts > 0).length,
    };
  }, [profile, topics, unresolved, examResults, available]);

  if (!user) {
    return (
      <View style={ls.screen}>
        <ScreenHeader title="My Progress" />
        <EmptyState icon="log-in-outline" title="Sign in to see your progress" />
      </View>
    );
  }

  const { report, weak, strong, recs, missions, mocks, subjects, overall } = view;
  const w = report.week;

  return (
    <View style={ls.screen}>
      <RefreshableScrollView refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await data.reload(); setRefreshing(false); }}>
        <ScreenHeader title="My Progress" subtitle="Counted only from questions you answered and tests you finished." />
        <View style={ls.body}>
          {data.loading ? <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} /> : (
            <>
              {!!data.error && <Card><Muted style={{ color: Colors.error }}>{data.error}</Muted></Card>}

              <Card title="Overall progress">
                {!overall.attempts ? (
                  <View style={{ gap: 10 }}>
                    <Muted>Nothing to count yet. Answer practice questions or take a test, and your progress starts here.</Muted>
                    <LinkButton label="Start practising" onPress={() => router.push("/mcqs")} />
                  </View>
                ) : (
                  <>
                    <View style={[ls.row, { justifyContent: "space-between", marginBottom: 6 }]}>
                      <Text style={styles.topicName}>Topics covered</Text>
                      <Text style={styles.topicPct}>{overall.covered} of {overall.topics}</Text>
                    </View>
                    <Bar value={overall.covered / overall.topics} color={Colors.success} />
                    <Muted style={{ marginTop: 6 }}>A topic counts as covered after {COVERED_AT} answers. Only subjects you have started are included.</Muted>
                    <View style={[styles.stats, { marginTop: 14 }]}>
                      <Stat label="Answered" value={overall.attempts} />
                      <Stat label="Accuracy" value={pct(overall.accuracy)} sub={`${overall.correct} correct`} />
                      <Stat label="Tests finished" value={examResults.length} />
                      <Stat label="Day streak" value={view.streak} />
                    </View>
                  </>
                )}
              </Card>

              {subjects.length > 0 && (
                <Card title="Subjects">
                  {subjects.map((x) => (
                    <View key={x.subject} style={styles.topic}>
                      <View style={[ls.row, { justifyContent: "space-between" }]}>
                        <Text style={styles.topicName} numberOfLines={1}>{subjectLabel(x.subject)}</Text>
                        <Text style={styles.topicPct}>{pct(x.accuracy)} correct</Text>
                      </View>
                      <Bar value={x.covered / x.topics} color={Colors.success} />
                      <Text style={styles.small}>{x.covered} of {x.topics} topics covered, {x.attempts} answered</Text>
                    </View>
                  ))}
                </Card>
              )}

              <Card title="Today's missions">
                <MissionSummary missions={missions} />
                <MissionList missions={missions} onOpen={(r) => router.push(r)} />
              </Card>

              <Card title="This week" right={<Text style={styles.small}>last 7 days</Text>}>
                {report.empty ? (
                  <Muted>No activity in the last 7 days yet. Answer a few questions and your weekly report appears here.</Muted>
                ) : (
                  <>
                    <View style={styles.stats}>
                      <Stat label="Questions" value={w.questions} delta={report.change} />
                      <Stat label="Accuracy" value={pct(w.accuracy)} sub={report.prev.accuracy != null ? `was ${pct(report.prev.accuracy)}` : null} />
                      <Stat label="Tests" value={w.tests} />
                      <Stat label="Active days" value={`${w.activeDays}/7`} />
                    </View>
                    {(report.best || report.weakest) && (
                      <View style={{ gap: 4, marginTop: 12 }}>
                        {report.best && <Muted>Best subject this week: <Text style={styles.strong}>{report.best.label}</Text> ({pct(report.best.accuracy)} of {report.best.answered})</Muted>}
                        {report.weakest && <Muted>Needs work: <Text style={styles.strong}>{report.weakest.label}</Text> ({pct(report.weakest.accuracy)} of {report.weakest.answered})</Muted>}
                      </View>
                    )}
                    {!!w.reviews && <Muted style={{ marginTop: 4 }}>You re-tried {w.reviews} question{w.reviews > 1 ? "s" : ""} from your notebook.</Muted>}
                  </>
                )}
              </Card>

              {view.weeks.some((x) => x.questions > 0) && (
                <Card title="Accuracy by week" right={<Text style={styles.small}>last 4 weeks</Text>}>
                  <WeeklyAccuracy weeks={view.weeks} />
                </Card>
              )}

              <Card title="What to do next">
                {recs.length === 0 ? (
                  <Muted>Nothing urgent. Keep up your daily practice; recommendations appear as soon as a topic or habit needs attention.</Muted>
                ) : recs.map((r) => (
                  <View key={r.id} style={styles.rec}>
                    <View style={{ flex: 1, minWidth: 200 }}>
                      <Text style={styles.recTitle}>{r.title}</Text>
                      <Muted>{r.reason}</Muted>
                    </View>
                    <LinkButton label={r.action} onPress={() => router.push(r.route)} kind="ghost" />
                  </View>
                ))}
              </Card>

              <Card title="Topics" right={<Pressable onPress={() => router.push("/mistakes")} style={webPress} accessibilityRole="link"><Text style={styles.link}>Notebook ({unresolved})</Text></Pressable>}>
                {view.practisedTopics === 0 ? (
                  <Muted>No topics yet. Practise MCQs or take a test; each answer is counted under its topic.</Muted>
                ) : (
                  <>
                    <Text style={ls.label}>Weak (under 60%, at least 5 answers)</Text>
                    {weak.length ? weak.map((t) => <TopicRow key={t.key} t={t} />) : <Muted style={styles.gap}>None so far.</Muted>}
                    <Text style={[ls.label, { marginTop: 14 }]}>Strong (80% or more)</Text>
                    {strong.length ? strong.map((t) => <TopicRow key={t.key} t={t} />) : <Muted style={styles.gap}>None yet.</Muted>}
                    {weak.length + strong.length < view.practisedTopics && (
                      <Muted style={{ marginTop: 10 }}>
                        {view.practisedTopics - weak.length - strong.length} other topic(s) need more answers or sit in between.
                      </Muted>
                    )}
                  </>
                )}
              </Card>

              <Card title="Mock test trends" right={<Pressable onPress={() => router.push("/results")} style={webPress} accessibilityRole="link"><Text style={styles.link}>All results</Text></Pressable>}>
                {mocks.length === 0 ? (
                  <View style={{ gap: 10 }}>
                    <Muted>No server-scored tests yet. Take a test in the Exam Simulator to see your score trend, timing and completion.</Muted>
                    <LinkButton label="Choose a test" onPress={() => router.push("/simulator")} />
                  </View>
                ) : mocks.map((m) => <MockRow key={m.key} m={m} onOpen={(id) => router.push(`/exam-result?id=${id}`)} />)}
              </Card>

              <Card title="Recent activity">
                {!view.days.length ? <Muted>The days you practise will be listed here.</Muted> : view.days.map((d) => (
                  <View key={d.day} style={styles.day}>
                    <Text style={styles.topicName}>{new Date(d.day + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}</Text>
                    <Text style={styles.small}>{[d.questions && `${d.questions} answered`, d.tests && `${d.tests} test${d.tests > 1 ? "s" : ""}`, d.opens && `${d.opens} opened`].filter(Boolean).join(", ")}</Text>
                  </View>
                ))}
              </Card>

              <LinkButton label={showCharts ? "Hide charts" : "Show more charts"} icon={showCharts ? "chevron-up" : "chevron-down"} kind="ghost" onPress={() => setShowCharts(!showCharts)} />
              {showCharts && (
                <>
                  <Performance results={history} schedule={(profile?.schedule || []).map(normalizeItem)} loading={false} />
                  <SubjectPerformance activity={profile?.activity} />
                </>
              )}
            </>
          )}
        </View>
      </RefreshableScrollView>
    </View>
  );
}

function Stat({ label, value, sub, delta }) {
  return (
    <View style={styles.stat}>
      <Text style={ls.label}>{label}</Text>
      <Text style={ls.value}>{value}</Text>
      {delta != null && (
        <Text style={[styles.small, { color: delta >= 0 ? Colors.success : Colors.error }]}>
          {delta >= 0 ? "▲" : "▼"} {Math.abs(Math.round(delta * 100))}% vs last week
        </Text>
      )}
      {!!sub && <Text style={styles.small}>{sub}</Text>}
    </View>
  );
}

function TopicRow({ t }) {
  return (
    <View style={styles.topic}>
      <View style={[ls.row, { justifyContent: "space-between" }]}>
        <Text style={styles.topicName} numberOfLines={1}>{t.topic} <Text style={styles.small}>· {subjectLabel(t.subject)}</Text></Text>
        <Text style={[styles.topicPct, { color: accuracyColor(t.accuracy) }]}>{t.correct}/{t.attempts}</Text>
      </View>
      <Bar value={t.accuracy} color={accuracyColor(t.accuracy)} />
    </View>
  );
}

function MockRow({ m, onOpen }) {
  const max = 100;
  return (
    <View style={styles.mock}>
      <View style={[ls.row, { justifyContent: "space-between", flexWrap: "wrap" }]}>
        <Text style={styles.recTitle}>{m.name}</Text>
        <Text style={styles.small}>{m.attempts} attempt{m.attempts > 1 ? "s" : ""}</Text>
      </View>
      <View style={styles.spark} accessibilityLabel={`Scores: ${m.points.map((p) => p.score + "%").join(", ")}`}>
        {m.points.slice(-12).map((p) => (
          <Pressable key={p.id} onPress={() => onOpen(p.id)} style={[styles.sparkCol, webPress]} accessibilityRole="button" accessibilityLabel={`Open result, ${p.score}%`}>
            <View style={[styles.sparkBar, { height: Math.max(4, (Math.max(0, p.score) / max) * 56), backgroundColor: accuracyColor(p.score / 100) }]} />
          </Pressable>
        ))}
      </View>
      <View style={[ls.row, { flexWrap: "wrap", gap: 14 }]}>
        <Text style={styles.small}>Latest <Text style={styles.strong}>{m.latest}%</Text></Text>
        <Text style={styles.small}>Best <Text style={styles.strong}>{m.best}%</Text></Text>
        <Text style={styles.small}>Average <Text style={styles.strong}>{m.average}%</Text></Text>
        {m.trend != null && (
          <Text style={[styles.small, { color: m.trend >= 0 ? Colors.success : Colors.error }]}>
            {m.trend >= 0 ? "+" : ""}{m.trend} points since first
          </Text>
        )}
        <Text style={styles.small}>Answered {m.completion}% of questions</Text>
        {m.points[m.points.length - 1].secPerQuestion != null && (
          <Text style={styles.small}>{m.points[m.points.length - 1].secPerQuestion}s per answered question (latest)</Text>
        )}
      </View>
      {!m.scoringVerified && (
        <Text style={[styles.small, { marginTop: 4 }]}>
          Scores here are the share of questions answered correctly: the official marking for this paper is not verified yet.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  small: { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: Fonts.medium },
  strong: { fontFamily: Fonts.bold, color: Colors.textPrimary },
  link: { color: Colors.primary, fontFamily: Fonts.semiBold, fontSize: Fonts.sizes.sm },
  gap: { marginTop: 4, marginBottom: 4 },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  stat: { flexGrow: 1, flexBasis: 120, backgroundColor: Colors.background, borderRadius: 12, padding: 12, gap: 2 },
  rec: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.border },
  recTitle: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.bold, color: Colors.textPrimary, marginBottom: 2 },
  topic: { gap: 6, marginTop: 10 },
  topicName: { flex: 1, fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  topicPct: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.bold, color: Colors.textPrimary },
  day: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, borderTopWidth: 1, borderTopColor: Colors.border },
  mock: { gap: 8, paddingVertical: 12, borderTopWidth: 1, borderTopColor: Colors.border },
  spark: { flexDirection: "row", alignItems: "flex-end", gap: 6, height: 60 },
  sparkCol: { width: 18, height: 60, justifyContent: "flex-end" },
  sparkBar: { width: 18, borderRadius: 4 },
});
