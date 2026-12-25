import { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, TextInput, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { CHECKED, LEVELS, OPPORTUNITIES, TYPES, daysLeft, sortOpportunities, statusOf } from "../../constants/opportunities";
import { EmptyBlock, Skeleton } from "../../components/ui/Cards";
import { Btn, Card, Ext, H2, KV, Note, P, Pill, Select, st } from "../../components/uni/ui";
import { todayIso } from "../../utils/uniExplorer";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

const SECTIONS = [
  ["open", "Open now", "Closest deadline first."],
  ["upcoming", "Opening soon", "Applications have not started yet."],
  ["recurring", "Next dates not announced", "The last round is over. Check the official page for the next one."],
  ["closed", "Closed", ""],
];

function badge(o, status, today) {
  if (status === "closed") return ["Closed", Colors.textMuted];
  if (status === "recurring") return ["Dates not announced", Colors.textSecondary];
  if (status === "upcoming") return [`Opens ${day(o.opens)}`, Colors.info];
  if (!o.closes) return [o.when === "rolling" ? "Open all year" : "Open, no closing date given", Colors.success];
  const n = daysLeft(o.closes, today);
  return [n === 0 ? "Closes today" : n === 1 ? "Closes tomorrow" : `${n} days left`, n <= 7 ? Colors.error : Colors.success];
}

function Item({ o, today }) {
  const status = statusOf(o, today);
  const [text, color] = badge(o, status, today);
  return (
    <Card title={o.title} right={<Pill text={text} color={color} />}>
      <P>{o.org}</P>
      <View style={[st.row, { marginVertical: 8 }]}>
        <Pill text={o.type} />
        <Pill text={o.place} icon="location-outline" />
      </View>
      <P style={{ color: Colors.textPrimary, marginBottom: 6 }}>{o.about}</P>
      <KV k="Apply by" v={o.closes && day(o.closes)} />
      <KV k="Dates" v={o.dates} />
      <KV k="Last round" v={o.last} />
      <KV k="Who can apply" v={o.who} />
      <KV k="Cost or funding" v={o.cost} />
      <View style={[st.row, { marginTop: 8, columnGap: 18 }]}>
        <Ext url={o.source} label="Official page" />
        <Ext url={o.more} label="Rules and FAQs" />
      </View>
    </Card>
  );
}

export default function OpportunitiesScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pad = width < 600 ? 14 : 24;
  // Set after loading, because the page itself is built ahead of time.
  const [today, setToday] = useState(null);
  const [type, setType] = useState("");
  const [level, setLevel] = useState("");
  const [search, setSearch] = useState("");
  const [showClosed, setShowClosed] = useState(false);
  useEffect(() => setToday(todayIso()), []);

  const list = useMemo(() => {
    if (!today) return [];
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return sortOpportunities(OPPORTUNITIES, today).filter((o) => {
      const text = [o.title, o.org, o.type, o.place, o.about, o.who].join(" ").toLowerCase();
      return (!type || o.type === type) && (!level || o.levels.includes(level)) && words.every((w) => text.includes(w));
    });
  }, [today, type, level, search]);

  const groups = SECTIONS.map(([id, title, sub]) => ({ id, title, sub, items: list.filter((o) => statusOf(o, today) === id) }));
  const closed = groups[3].items.length;
  const shown = groups.filter((g) => g.items.length && (g.id !== "closed" || showClosed));
  const filtered = type || level || search;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.background }} keyboardShouldPersistTaps="handled">
      <View style={[st.header, { paddingTop: insets.top + 22, paddingHorizontal: pad }]}>
        <View style={st.inner}>
          <Text style={st.title} accessibilityRole="header" aria-level={1}>Opportunities</Text>
          <Text style={st.subtitle}>Competitions, internships, research programmes and events for students in Pakistan, taken from each organiser's own page.</Text>
        </View>
      </View>
      <View style={[st.inner, { padding: pad, paddingBottom: 48 }]}>
        <TextInput style={st.input} value={search} onChangeText={setSearch} placeholder="Search by name, organiser or city" placeholderTextColor={Colors.textMuted} accessibilityLabel="Search opportunities" />
        <View style={[st.row, { marginTop: 10 }]}>
          <Select label="All types" value={type} onChange={setType} options={[["", "All types"], ...TYPES.map((t) => [t, t])]} />
          <Select label="All levels" value={level} onChange={setLevel} options={[["", "All levels"], ...LEVELS]} />
          {!!filtered && <Btn label="Clear" icon="close" onPress={() => { setType(""); setLevel(""); setSearch(""); }} />}
        </View>
        <Note>Details were checked on {day(CHECKED)}. Organisers can change dates and fees, so read the official page before you apply or pay.</Note>

        {!today ? (
          <View style={{ gap: 12, marginTop: 16 }}>{[0, 1, 2].map((i) => <Skeleton key={i} height={150} radius={16} />)}</View>
        ) : (
          <>
            {shown.map((g) => (
              <View key={g.id}>
                <H2 sub={g.sub}>{`${g.title} (${g.items.length})`}</H2>
                <View style={{ gap: 12 }}>{g.items.map((o) => <Item key={o.id} o={o} today={today} />)}</View>
              </View>
            ))}
            {!shown.length && <View style={{ marginTop: 16 }}><EmptyBlock icon="search-outline" title="Nothing matches" text="Try another word, type or level." /></View>}
            {closed > 0 && <View style={{ marginTop: 18, alignItems: "center" }}><Btn label={showClosed ? "Hide closed" : `Show closed (${closed})`} onPress={() => setShowClosed(!showClosed)} /></View>}
          </>
        )}
      </View>
    </ScrollView>
  );
}
