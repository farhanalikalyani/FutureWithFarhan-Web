// A page listing one kind of record across universities, with search and filters.
import { useMemo, useState } from "react";
import { View, Text, TextInput } from "react-native";
import { useRouter } from "expo-router";
import { getSection, getUniversityIndex } from "../../firebase/universities";
import { GENERAL_ID, matchesQuery } from "../../utils/uniExplorer";
import { Colors } from "../../constants/colors";
import { Btn, H2, More, P, Page, Select, profileHref, st, useLoad } from "./ui";
import { RecordCard } from "./records";

export async function loadTopic(section) {
  const [index, list] = await Promise.all([getUniversityIndex(), getSection(section)]);
  const names = Object.fromEntries(index.map((u) => [u.uniId, u.short]));
  return list.flatMap(({ uniId, records }) => (records || []).map((r) => ({ ...r, uniId, uni: uniId === GENERAL_ID ? "National" : names[uniId] })))
    .filter((r) => r.uni).sort((a, b) => (a.uniId === GENERAL_ID ? -1 : 0) - (b.uniId === GENERAL_ID ? -1 : 0) || a.uni.localeCompare(b.uni) || a.title.localeCompare(b.title));
}

// groups: [[type, heading, sub]]. filters: [{ label, options, test(record, value) }].
export function TopicPage({ id, title, subtitle, section, tab, groups, filters = [], textOf = () => "", intro, search }) {
  const router = useRouter();
  const load = useLoad(() => loadTopic(section), section);
  const [q, setQ] = useState("");
  const [uni, setUni] = useState("");
  const [vals, setVals] = useState({});
  const all = load.data || [];
  const unis = useMemo(() => [...new Map(all.map((r) => [r.uniId, r.uni]))], [all]);
  const shown = all.filter((r) => (!uni || r.uniId === uni) && filters.every((f, i) => !vals[i] || f.test(r, vals[i])) && matchesQuery([r.uni, r.title, textOf(r)].join(" | "), q));
  return (
    <Page id={id} load={load} isEmpty={!all.length} title={title} subtitle={subtitle}>
      {() => (
        <>
          {typeof intro === "function" ? intro() : intro}
          <TextInput value={q} onChangeText={setQ} placeholder={search} placeholderTextColor={Colors.textSecondary} style={[st.input, { marginTop: 10 }]} accessibilityLabel="Search" />
          <View style={[st.row, { marginTop: 10 }]}>
            <Select label="All universities" value={uni} onChange={setUni} options={[["", "All universities"], ...unis]} />
            {filters.map((f, i) => <Select key={f.label} label={f.label} value={vals[i] || ""} onChange={(v) => setVals((o) => ({ ...o, [i]: v }))} options={[["", f.label], ...f.options.map((o) => (Array.isArray(o) ? o : [o, o]))]} />)}
          </View>
          {!shown.length && <View style={{ marginTop: 14 }}><P>Nothing matches. Try fewer filters or a different word.</P></View>}
          {groups.map(([type, heading, sub]) => {
            const list = shown.filter((r) => r.type === type);
            if (!list.length) return null;
            return (
              <View key={type}>
                <H2 sub={sub}>{`${heading} (${list.length})`}</H2>
                <More key={q + uni + JSON.stringify(vals)} items={list} first={10} gap={12} render={(r) => (
                  <RecordCard key={r.id} r={r} title={`${r.uni}: ${r.title}`} right={r.uniId === GENERAL_ID ? null : <Btn label="Profile" onPress={() => router.navigate(profileHref(r.uniId, typeof tab === "function" ? tab(r) : tab))} />} />
                )} />
              </View>
            );
          })}
        </>
      )}
    </Page>
  );
}
