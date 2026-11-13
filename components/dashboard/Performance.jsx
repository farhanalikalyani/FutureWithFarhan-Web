import { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { SectionHeader, EmptyBlock, ResponsiveGrid, shadowSm, Skeleton } from "../ui/Cards";
import { useCountUp } from "../ui/motion";
import { lastNDays, lastNMonths } from "./helpers";

function BarChart({ data, color }) {
  const grow = useCountUp(100) / 100;
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <View style={s.bars}>
      {data.map((d) => (
        <View key={d.key} style={s.barCol} accessibilityLabel={d.label + ": " + d.count + " tests"}>
          <Text style={s.barValue}>{d.count > 0 ? d.count : ""}</Text>
          <View
            style={{
              width: 20, borderRadius: 8,
              height: Math.max(4, (d.count ? 8 + (d.count / max) * 64 : 4) * grow),
              backgroundColor: d.count ? color : Colors.border,
            }}
          />
          <Text style={s.barLabel}>{d.label}</Text>
        </View>
      ))}
    </View>
  );
}

function Card({ title, children }) {
  return (
    <View style={[s.card, shadowSm]}>
      <Text style={s.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function Performance({ results, loading }) {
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
    return Object.values(map)
      .map((x) => ({ name: x.name, avg: Math.round(x.sum / x.n), n: x.n }))
      .sort((a, b) => b.n - a.n);
  }, [results]);

  const avg = results.length ? Math.round(results.reduce((a, r) => a + (Number(r.score) || 0), 0) / results.length) : 0;
  const best = results.length ? Math.max(...results.map((r) => Number(r.score) || 0)) : 0;

  return (
    <View>
      <SectionHeader title="Learning performance" />
      {loading ? (
        <Skeleton height={180} radius={18} />
      ) : results.length === 0 ? (
        <EmptyBlock icon="stats-chart-outline" title="No test results yet" text="Complete a mock test and your monthly and weekly performance will appear here." />
      ) : (
        <View style={{ gap: 12 }}>
          <View style={s.summary}>
            {[
              { label: "Tests completed", value: results.length },
              { label: "Average score", value: avg + "%" },
              { label: "Best score", value: best + "%" },
            ].map((x) => (
              <View key={x.label} style={[s.sumCard, shadowSm]}>
                <Text style={s.sumValue}>{x.value}</Text>
                <Text style={s.sumLabel} numberOfLines={1}>{x.label}</Text>
              </View>
            ))}
          </View>
          <ResponsiveGrid minItemWidth={280}>
            <Card title="Monthly performance (tests per month)"><BarChart data={months} color={Colors.orange} /></Card>
            <Card title="Weekly learning activity (tests per day)"><BarChart data={week} color={Colors.primary} /></Card>
          </ResponsiveGrid>
          <Card title="Performance by exam (average score)">
            {byExam.map((e) => {
              const c = e.avg >= 70 ? Colors.success : e.avg >= 50 ? Colors.orange : Colors.error;
              return (
                <View key={e.name} style={{ marginTop: 10 }} accessibilityLabel={e.name + " average " + e.avg + " percent over " + e.n + " tests"}>
                  <View style={s.examRow}>
                    <Text style={s.examName} numberOfLines={1}>{e.name}</Text>
                    <Text style={s.examMeta}>{e.avg}%  |  {e.n} {e.n === 1 ? "test" : "tests"}</Text>
                  </View>
                  <View style={s.track}><View style={[s.fill, { width: e.avg + "%", backgroundColor: c }]} /></View>
                </View>
              );
            })}
          </Card>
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
  cardTitle: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary },
  bars: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", height: 120, marginTop: 12 },
  barCol: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 4 },
  barValue: { fontFamily: Fonts.semiBold, fontSize: 11, color: Colors.textSecondary, height: 14 },
  barLabel: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted },
  examRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6, gap: 8 },
  examName: { flex: 1, fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  examMeta: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
  track: { height: 8, borderRadius: 4, backgroundColor: "#EEF1F5", overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
});