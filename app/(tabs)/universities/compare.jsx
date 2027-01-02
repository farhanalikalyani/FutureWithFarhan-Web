// Compare up to four universities. No winner and no score: the student chooses
// what matters, and those rows come first.
import { useState } from "react";
import { Pressable, View, Text, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { getUniversity, getUniversityIndex } from "../../../firebase/universities";
import { DEGREE_FIELDS, NO_EMPLOYMENT_DATA, applyWindows, feePlans, lakh, matchesQuery, money, recordsOf, scholarshipStatus, semesterAmounts } from "../../../utils/uniExplorer";
import { usePrep } from "../../../utils/prep";
import { Colors } from "../../../constants/colors";
import { focusRing, webPress } from "../../../components/ui/Cards";
import { Btn, H2, Monogram, More, Note, P, Page, Select, Table, place, profileHref, st, useLoad } from "../../../components/uni/ui";
import { AdmissionPill } from "../../../components/uni/records";

const NONE = "Not confirmed";
const Lines = ({ items }) => (items.length ? <View style={{ gap: 5 }}>{items.map((x, i) => <Text key={i} style={st.v}>{x}</Text>)}</View> : <Text style={st.p}>{NONE}</Text>);
const cut = (list, n) => (list.length > n ? [...list.slice(0, n), `and ${list.length - n} more on the profile`] : list);

const GROUPS = [
  ["location", "Location"], ["programmes", "Programmes"], ["admission", "Admission"], ["fees", "Fees"],
  ["scholarships", "Scholarships"], ["faculty", "Faculty & facilities"], ["careers", "Careers"],
];

function rowsFor(group, s, field) {
  const get = (t) => recordsOf(s, t);
  const u = get("university")[0].data;
  switch (group) {
    case "location": return [["City", place(u)], ["Public or private", u.sector], ["Campuses", <Lines key="c" items={cut(get("campus").map((c) => [c.data.name, c.data.city].filter((x, i, a) => x && !a.slice(0, i).some((y) => y.includes(x))).join(", ")), 6)} />]];
    case "programmes": {
      const list = get("programme").filter((p) => !field || p.data.field === field);
      const n = {};
      list.forEach((p) => { n[p.data.field] = (n[p.data.field] || 0) + 1; });
      return [
        [field ? DEGREE_FIELDS[field].label : "Confirmed programmes", <Lines key="p" items={field ? list.map((p) => p.data.name) : Object.entries(n).sort((a, b) => b[1] - a[1]).map(([f, c]) => `${DEGREE_FIELDS[f].label}: ${c}`)} />],
        ["Accreditation listed", <Lines key="a" items={get("accreditation").map((a) => `${a.data.body}${a.data.campus ? `, ${a.data.campus}` : ""}: ${a.data.programmes.length}`)} />],
      ];
    }
    case "admission": return [
      ["Status", <AdmissionPill key="s" windows={applyWindows(get("cycle"))} />],
      ["Minimum marks", <Lines key="m" items={get("admission").filter((a) => a.data.minInter || a.data.minMatric).map((a) => `${a.data.scope}: ${[a.data.minMatric && `Matric ${a.data.minMatric}`, a.data.minInter && `Inter ${a.data.minInter}`].filter(Boolean).join(", ")}`)} />],
      ["Entry tests", <Lines key="t" items={[...new Set([...get("test").map((t) => t.data.name), ...get("admission").flatMap((a) => a.data.tests || [])])]} />],
      ["Merit formula", <Lines key="f" items={get("admission").filter((a) => a.data.formula?.length).map((a) => `${a.data.scope}: ${a.data.formula.map((x) => `${x.label} ${x.weight}%`).join(" + ")}`)} />],
    ];
    case "fees": {
      const f = get("fee");
      const plans = f.flatMap((x) => feePlans(x).rows);
      const amounts = f.flatMap(semesterAmounts);
      const range = (list) => (Math.min(...list) === Math.max(...list) ? `Rs ${lakh(list[0])}` : `Rs ${lakh(Math.min(...list))} to ${lakh(Math.max(...list))}`);
      return [
        ["One semester, about", plans.length ? range(plans.map((x) => x.semester)) : NONE],
        ["Full degree, about", plans.length ? range(plans.map((x) => x.degree)) : NONE],
        ["Per semester", amounts.length ? (Math.min(...amounts) === Math.max(...amounts) ? money(amounts[0]) : `${money(Math.min(...amounts))} to ${money(Math.max(...amounts))}`) : NONE],
        ["Per credit hour", <Lines key="c" items={f.flatMap((x) => (x.data.items || []).filter((i) => i.unit === "per credit hour").map((i) => `${i.label}: ${money(i.amount)}`))} />],
        ["Year and category", <Lines key="y" items={[...new Set(f.map((x) => [x.data.year, x.data.category].filter(Boolean).join(", ")))]} />],
      ];
    }
    case "scholarships": return [["Schemes", <Lines key="s" items={cut(get("scholarship").map((x) => `${x.title} (${scholarshipStatus(x.data)})`), 6)} />]];
    case "faculty": return [
      ["Named on official pages", <Lines key="n" items={get("faculty").map((x) => `${x.data.name}, ${x.data.role}`)} />],
      ["Facilities", <Lines key="f" items={get("facility").map((x) => `${x.data.name} (${x.data.campus})`)} />],
    ];
    default: return [
      ["Career office", <Lines key="o" items={get("facility").filter((x) => /career/i.test(x.data.kind || "")).map((x) => x.data.name)} />],
      ["Employment data", recordsOf(s, "stat").length ? <Lines key="e" items={get("stat").map((x) => `${x.data.value} ${x.data.label} (${x.data.period}, ${x.data.independent ? "independent" : "reported by the university"})`)} /> : NO_EMPLOYMENT_DATA],
    ];
  }
}

// The start of a comparison: pick universities from a searchable list. The one
// the student is aiming for (Profile > My Exams) comes first, then A to Z.
function Picker({ index, chosen, onPick }) {
  const { prep } = usePrep();
  const [q, setQ] = useState("");
  const left = index.filter((u) => !chosen.includes(u.uniId));
  const target = left.find((u) => u.uniId === prep?.university);
  const found = q.trim() ? left.filter((u) => [u.name, u.short, u.city].some((x) => matchesQuery(x || "", q))) : [...(target ? [target] : []), ...left.filter((u) => u !== target)];
  return (
    <View style={{ marginTop: 6 }}>
      <H2 sub={chosen.length ? "Add one more to see them side by side." : "You will see fees, admission rules, programmes, scholarships and more in one table."}>{chosen.length ? "Choose the second university" : "Choose the first university"}</H2>
      <TextInput value={q} onChangeText={setQ} placeholder="Search by name or city" placeholderTextColor={Colors.textSecondary} style={st.input} accessibilityLabel="Search universities to compare" />
      <View style={{ height: 12 }} />
      {!found.length ? <P>No university matches. Try another word.</P> : (
        <More key={q + chosen.length} items={found} first={8} render={(u) => (
          <Pressable key={u.uniId} onPress={() => onPick(u.uniId)} accessibilityRole="button" accessibilityLabel={`Add ${u.name}`} style={({ hovered, focused }) => [st.card, { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }, hovered && { borderColor: Colors.orange }, webPress, focused && focusRing]}>
            <Monogram text={u.short} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.h3}>{u.name}</Text>
              <Text style={st.small}>{[u.city, u.sector, u === target && "your target"].filter(Boolean).join(" · ")}</Text>
            </View>
            <Ionicons name="add-circle-outline" size={24} color={Colors.orange} />
          </Pressable>
        )} />
      )}
    </View>
  );
}

export default function Compare() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const ids = [...new Set(String(params.ids || "").split(",").filter((x) => /^[a-z0-9-]+$/.test(x) && !/^(index|general|sec-)/.test(x)))].slice(0, 4);
  const key = ids.join(",");
  const load = useLoad(async () => {
    const [index, ...snaps] = await Promise.all([getUniversityIndex(), ...ids.map(getUniversity)]);
    return { index, snaps: snaps.filter((s) => recordsOf(s, "university").length) };
  }, key);
  const [first, setFirst] = useState([]);
  const [field, setField] = useState("");
  const setIds = (l) => router.setParams({ ids: l.join(",") });
  const { index = [], snaps = [] } = load.data || {};
  const order = [...first, ...GROUPS.map(([k]) => k).filter((k) => !first.includes(k))];

  return (
    <Page id="compare" load={load} isEmpty={!index.length} title="Compare Universities" subtitle="Put up to four universities side by side. We do not pick a winner: it depends on what matters to you.">
      {() => (
        <>
          <View style={st.row}>
            {snaps.map((s) => <Btn key={s.uniId} icon="close" label={recordsOf(s, "university")[0].data.short} onPress={() => setIds(ids.filter((x) => x !== s.uniId))} />)}
            {snaps.length > 0 && snaps.length < 4 && <Select label="Add a university" value="" onChange={(id) => id && setIds([...ids, id])} options={[["", "Add a university"], ...index.filter((u) => !ids.includes(u.uniId)).map((u) => [u.uniId, u.name])]} />}
          </View>
          {snaps.length < 2 ? <Picker index={index} chosen={ids} onPick={(id) => setIds([...ids, id])} /> : (
            <>
              <H2 sub="Tap in order of importance. Those rows move to the top.">What matters most to you?</H2>
              <View style={st.row}>
                {GROUPS.map(([k, l]) => <Btn key={k} on={first.includes(k)} label={first.includes(k) ? `${first.indexOf(k) + 1}. ${l}` : l} onPress={() => setFirst((f) => (f.includes(k) ? f.filter((x) => x !== k) : [...f, k]))} />)}
              </View>
              <View style={{ marginTop: 10, alignSelf: "flex-start" }}>
                <Select label="Programmes in all fields" value={field} onChange={setField} options={[["", "Programmes in all fields"], ...Object.entries(DEGREE_FIELDS).map(([k, v]) => [k, v.label])]} />
              </View>
              {order.map((g) => {
                const each = snaps.map((s) => rowsFor(g, s, field));
                return (
                  <View key={g}>
                    <H2>{GROUPS.find(([k]) => k === g)[1]}</H2>
                    <Table caption={g} cols={[{ label: "Detail", w: 1, min: 110 }, ...snaps.map((s) => ({ label: recordsOf(s, "university")[0].data.short, w: 2, min: 165 }))]}
                      rows={each[0].map(([label], i) => [<Text key="l" style={st.k}>{label}</Text>, ...each.map((e) => e[i][1])])} />
                  </View>
                );
              })}
              <Note>{"\"Not confirmed\" means we did not find it on an official page. It does not mean the university lacks it."}</Note>
              <View style={[st.row, { marginTop: 14 }]}>
                {snaps.map((s) => { const u = recordsOf(s, "university")[0].data; return <Btn key={s.uniId} label={`${u.short} profile`} onPress={() => router.navigate(profileHref(s.uniId))} />; })}
              </View>
            </>
          )}
        </>
      )}
    </Page>
  );
}
