// Degree programmes across universities. ?key= opens one subject.
import { useMemo, useState } from "react";
import { View, Text, TextInput, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getUniversityIndex } from "../../../firebase/universities";
import { DEGREE_FIELDS, matchesQuery, money, programmeDirectory } from "../../../utils/uniExplorer";
import { Colors } from "../../../constants/colors";
import { webPress, focusRing, shadowSm } from "../../../components/ui/Cards";
import { Btn, Card, More, Note, P, Page, Pill, Select, Table, profileHref, st, useLoad } from "../../../components/uni/ui";
import { AdmissionPill } from "../../../components/uni/records";

export default function Programmes() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const load = useLoad(getUniversityIndex);
  const [q, setQ] = useState("");
  const [field, setField] = useState(DEGREE_FIELDS[params.field] ? params.field : "");
  const unis = load.data || [];
  const dir = useMemo(() => programmeDirectory(unis), [unis]);
  const one = params.key ? dir.find((d) => d.key === params.key) : null;
  const shown = dir.filter((d) => (!field || d.field === field) && (matchesQuery(d.name, q) || d.at.some((a) => matchesQuery(a.programme, q))));

  if (params.key && !load.loading) {
    return (
      <Page id="programmes" load={load} isEmpty={!one} emptyText="This subject is not listed at any published university." back={{ href: "/universities/programmes", label: "All programmes" }} title={one?.name || "Degree programme"} subtitle={one ? `${DEGREE_FIELDS[one.field].label} · found at ${new Set(one.at.map((a) => a.uniId)).size} universities` : ""}>
        {() => <Subject d={one} unis={unis} />}
      </Page>
    );
  }
  return (
    <Page id="programmes" load={load} isEmpty={!dir.length} title="Degree Programmes" subtitle="Pick a subject to see every university where we confirmed it on an official page.">
      <TextInput value={q} onChangeText={setQ} placeholder="Search a subject, such as Computer Science" placeholderTextColor={Colors.textSecondary} style={st.input} accessibilityLabel="Search subjects" />
      <View style={[st.row, { marginVertical: 10 }]}>
        <Select label="All fields" value={field} onChange={setField} options={[["", "All fields"], ...Object.entries(DEGREE_FIELDS).map(([k, v]) => [k, v.label])]} />
        <Text style={st.p}>{shown.length} subjects</Text>
      </View>
      {!shown.length && <P>No subject matches. Try a shorter word.</P>}
      <More key={q + field} items={shown} first={25} gap={8} render={(d) => (
        <Pressable key={d.key} onPress={() => router.push({ pathname: "/universities/programmes", params: { key: d.key } })} accessibilityRole="link" style={({ hovered, focused }) => [st.card, shadowSm, { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11 }, hovered && { borderColor: Colors.orange }, webPress, focused && focusRing]}>
          <Ionicons name={DEGREE_FIELDS[d.field].icon} size={19} color={DEGREE_FIELDS[d.field].color} />
          <View style={{ flex: 1 }}>
            <Text style={st.h3}>{d.name}</Text>
            <Text style={st.small} numberOfLines={1}>{[...new Set(d.at.map((a) => a.short))].join(", ")}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
        </Pressable>
      )} />
    </Page>
  );
}

function Subject({ d, unis }) {
  const router = useRouter();
  const by = Object.fromEntries(unis.map((u) => [u.uniId, u]));
  const ids = [...new Set(d.at.map((a) => a.uniId))];
  return (
    <View style={{ gap: 12 }}>
      <Note>A university missing here may still offer this subject: we list only what we found on an official page. Similar subjects with a different name have their own page.</Note>
      <Table caption={`Universities offering ${d.name}`} cols={[{ label: "University", w: 2, min: 150 }, { label: "Programme", w: 3, min: 190 }, { label: "Campus", w: 2, min: 130 }, { label: "Tests", w: 1.5, min: 110 }, { label: "Admission", w: 2, min: 190 }]}
        rows={d.at.map((a) => {
          const u = by[a.uniId];
          return [
            <Text key="u" accessibilityRole="link" onPress={() => router.navigate(profileHref(a.uniId, "programmes"))} style={st.link}>{a.short}</Text>,
            a.programme, a.campuses.join(", ") || a.city, u.tests.slice(0, 4).join(", ") || "Not confirmed", <AdmissionPill key="a" windows={u.windows} />,
          ];
        })} />
      <P>Tests listed are those used anywhere in the university. Open the profile for the rules of this programme.</P>
      <View style={st.row}>
        {ids.length > 1 && <Btn primary icon="git-compare-outline" label={ids.length > 4 ? "Compare the first 4" : "Compare these"} onPress={() => router.navigate({ pathname: "/universities/compare", params: { ids: ids.slice(0, 4).join(",") } })} />}
        <Btn icon="briefcase-outline" label={`Careers in ${DEGREE_FIELDS[d.field].label}`} onPress={() => router.navigate({ pathname: "/universities/careers", params: { field: d.field } })} />
      </View>
      <Card title="Semester fees published by these universities">
        <P>The range covers all programmes at the university, not only this one.</P>
        <View style={[st.row, { marginTop: 8 }]}>{ids.map((id) => by[id]).filter((u) => u.feeMin).map((u) => <Pill key={u.uniId} text={`${u.short}: ${u.feeMin === u.feeMax ? money(u.feeMin) : `${money(u.feeMin)} to ${money(u.feeMax)}`}`} />)}</View>
      </Card>
    </View>
  );
}
