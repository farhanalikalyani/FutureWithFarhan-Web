import { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { SectionHeader, EmptyBlock, ResponsiveGrid, shadowSm, Skeleton } from "../ui/Cards";
import { useCountUp } from "../ui/motion";
import {
  DASH, subjectColor, ymd, answeredOf, lastNDays, lastNMonths, formatMinutes, startOfDay,
} from "./helpers";

// value === null means "no data" (shown as a dash); 0 means a real zero
function BarChart({ data, max, color }) {
  const grow = useCountUp(100) / 100;
  return (
    <View style={s.bars}>
      {data.map((d) => {
        const none = d.value === null;
        const h = none || d.value === 0 ? 4 : 8 + (d.value / Math.max(1, max)) * 64;
        return (
          <View key={d.key} style={s.barCol} accessibilityLabel={d.label + ": " + (none ? "no data" : d.display)}>
            <Text style={s.barValue}>{none ? DASH : d.display}</Text>
            <View style={{ width: 20, borderRadius: 8, height: Math.max(4, h * grow), backgroundColor: none || d.value === 0 ? Colors.border : color }} />
            <Text style={s.barLabel}>{d.label}</Text>
            {!!d.sub && <Text style={s.barSub}>{d.sub}</Text>}
          </View>
        );
      })}
    </View>
  );
}

function Card({ title, note, children }) {
  return (
    <View style={[s.card, shadowSm]}>
      <Text style={s.cardTitle}>{title}</Text>
      {!!note && <Text style={s.note}>{note}</Text>}
      {children}
    </View>
  );
}

function ProgressRow({ name, value, text, color, a11y }) {
  return (
    <View style={{ marginTop: 10 }} accessibilityLabel={a11y}>
      <View style={s.rowTop}>
        <Text style={s.rowName} numberOfLines={1}>{name}</Text>
        <Text style={s.rowMeta}>{text}</Text>
      </View>
      <View style={s.track}><View style={[s.fill, { width: Math.min(100, value) + "%", backgroundColor: color }]} /></View>
    </View>
  );
}

export default function Performance({ results, schedule, loading }) {
  const week = useMemo(() => lastNDays(results, 7), [results]);
  const months = useMemo(() => lastNMonths(results, 6), [results]);

  const byExam = useMemo(() => {
    const map = {};
    results.forEach((r) => {
      const k = r.examName || "Other";
      if (!map[k]) map[k] = { name: k, sum: 0, n: 0 };
      map[k].sum += Number(r.score) || 0;
      map[k].n += 1;
    });
    return Object.values(map).map((x) => ({ name: x.name, avg: Math.round(x.sum / x.n), n: x.n })).sort((a, b) => b.n - a.n);
  }, [results]);

  const studyBySubject = useMemo(() => {
    const map = {};
    schedule.filter((i) => i.done).forEach((i) => { map[i.subject] = (map[i.subject] || 0) + i.duration; });
    return Object.keys(map).map((k) => ({ subject: k, minutes: map[k] })).sort((a, b) => b.minutes - a.minutes);
  }, [schedule]);

  const weekPlan = useMemo(() => {
    const today = startOfDay(new Date());
    const from = new Date(today);
    from.setDate(today.getDate() - 6);
    const a = ymd(from);
    const b = ymd(today);
    const inWindow = schedule.filter((i) => i.date >= a && i.date <= b);
    return { total: inWindow.length, done: inWindow.filter((i) => i.done).length };
  }, [schedule]);

  const hasTests = results.length > 0;
  const hasPlan = schedule.length > 0;
  const avg = hasTests ? Math.round(results.reduce((a, r) => a + (Number(r.score) || 0), 0) / results.length) : null;
  const answered = results.reduce((a, r) => a + answeredOf(r), 0);
  const weekQuestions = week.reduce((a, d) => a + d.questions, 0);

  const weekData = week.map((d) => ({ key: d.key, label: d.label, value: d.questions, display: String(d.questions) }));
  const monthData = months.map((m) => ({
    key: m.key, label: m.label, value: m.avg, display: m.avg === null ? "" : m.avg + "%",
    sub: m.tests ? m.tests + (m.tests === 1 ? " test" : " tests") : "",
  }));

  return (
    <View>
      <SectionHeader title="Learning analytics" />
      {loading ? (
        <Skeleton height={180} radius={18} />
      ) : !hasTests && !hasPlan ? (
        <EmptyBlock icon="stats-chart-outline" title="No analytics yet" text="Take a mock test or complete a scheduled activity and your progress will appear here." />
      ) : (
        <View style={{ gap: 12 }}>
          <View style={s.summary}>
            {[
              { label: "Tests completed", value: String(results.length) },
              { label: "Average score", value: avg === null ? DASH : avg + "%" },
              { label: "Questions answered", value: String(answered) },
            ].map((x) => (
              <View key={x.label} style={[s.sumCard, shadowSm]}>
                <Text style={s.sumValue}>{x.value}</Text>
                <Text style={s.sumLabel} numberOfLines={1}>{x.label}</Text>
              </View>
            ))}
          </View>

          {hasTests ? (
            <>
              <ResponsiveGrid minItemWidth={280}>
                <Card title="Weekly activity" note={weekQuestions + " questions answered in the last 7 days"}>
                  <BarChart data={weekData} max={Math.max(1, ...week.map((d) => d.questions))} color={Colors.primary} />
                </Card>
                <Card title="Monthly performance" note="Average test score per month. A dash means no tests that month.">
                  <BarChart data={monthData} max={100} color={Colors.orange} />
                </Card>
              </ResponsiveGrid>
              <Card title="Score by exam" note="Tests are recorded per exam, not per subject.">
                {byExam.map((e) => (
                  <ProgressRow
                    key={e.name}
                    name={e.name}
                    value={e.avg}
                    text={e.avg + "%  |  " + e.n + (e.n === 1 ? " test" : " tests")}
                    color={e.avg >= 70 ? Colors.success : e.avg >= 50 ? Colors.orange : Colors.error}
                    a11y={e.name + " average " + e.avg + " percent over " + e.n + " tests"}
                  />
                ))}
              </Card>
            </>
          ) : (
            <EmptyBlock icon="clipboard-outline" title="No test data yet" text="Weekly activity, monthly scores and exam breakdowns appear after your first mock test." />
          )}

          <ResponsiveGrid minItemWidth={280}>
            <Card title="Study time by subject" note="From completed scheduled activities.">
              {studyBySubject.length === 0 ? (
                <Text style={s.none}>Complete a scheduled activity to see study time by subject.</Text>
              ) : (
                studyBySubject.map((x) => (
                  <ProgressRow
                    key={x.subject}
                    name={x.subject}
                    value={(x.minutes / studyBySubject[0].minutes) * 100}
                    text={formatMinutes(x.minutes)}
                    color={subjectColor(x.subject)}
                    a11y={x.subject + ", " + formatMinutes(x.minutes)}
                  />
                ))
              )}
            </Card>
            <Card title="Learning progress" note="Scheduled activities completed in the last 7 days.">
              {weekPlan.total === 0 ? (
                <Text style={s.none}>No activities were scheduled in the last 7 days.</Text>
              ) : (
                <ProgressRow
                  name="Schedule completion"
                  value={(weekPlan.done / weekPlan.total) * 100}
                  text={weekPlan.done + " of " + weekPlan.total + " done"}
                  color={Colors.success}
                  a11y={weekPlan.done + " of " + weekPlan.total + " scheduled activities done"}
                />
              )}
            </Card>
          </ResponsiveGrid>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  summary: { flexDirection: "row", gap: 10 },
  sumCard: { flex: 1, backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 12 },
  sumValue: { fontFamily: Fonts.headingBold, fontSize: 22, color: Colors.primary },
  sumLabel: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  card: { backgroundColor: Colors.white, borderRadius: 18, borderWidth: 1, borderColor: Colors.border, padding: 16 },
  cardTitle: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  note: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  none: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 10, lineHeight: 18 },
  bars: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", minHeight: 130, marginTop: 12 },
  barCol: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 4 },
  barValue: { fontFamily: Fonts.semiBold, fontSize: 11, color: Colors.textSecondary, minHeight: 14 },
  barLabel: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted },
  barSub: { fontFamily: Fonts.regular, fontSize: 10, color: Colors.textMuted, minHeight: 12 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6, gap: 8 },
  rowName: { flex: 1, fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  rowMeta: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
  track: { height: 8, borderRadius: 4, backgroundColor: Colors.track, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
});