// University Explorer home: search and filter the published universities.
import { useMemo, useState } from "react";
import { View, Text, TextInput, Pressable, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getUniversityIndex } from "../../../firebase/universities";
import { DEGREE_FIELDS, EMPTY_FILTERS, FEE_BANDS, PROVINCES, filterUniversities, matchesQuery, money } from "../../../utils/uniExplorer";
import { Colors } from "../../../constants/colors";
import { ResponsiveGrid, webPress, focusRing, shadowSm } from "../../../components/ui/Cards";
import { useLoad, Btn, H2, Monogram, More, P, Page, PAGES, Pill, Select, profileHref, st } from "../../../components/uni/ui";
import { AdmissionPill } from "../../../components/uni/records";

const ABOUT = {
  programmes: "See every university that offers a subject", admissions: "Marks, tests, merit formulas and dates",
  scholarships: "University, government and need-based", fees: "Published fee structures by programme", faculty: "Leadership, services and facilities",
  careers: "Job roles, skills and official job data",
};

export default function Explore() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const load = useLoad(getUniversityIndex);
  const [f, setF] = useState({ ...EMPTY_FILTERS, q: String(params.q || ""), field: DEGREE_FIELDS[params.field] ? params.field : "" });
  const [showFilters, setShowFilters] = useState(false);
  const [picked, setPicked] = useState([]);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const all = load.data || [];
  const shown = useMemo(() => filterUniversities(all, f), [all, f]);
  const cities = useMemo(() => [...new Set(all.flatMap((u) => [u.city, ...u.campuses]))].filter(Boolean).sort(), [all]);
  const tests = useMemo(() => [...new Set(all.flatMap((u) => u.tests))].sort(), [all]);
  const active = Object.entries(f).filter(([k, v]) => k !== "q" && v).length;
  const wide = width >= 800;
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 4 ? [...p, id] : p));

  return (
    <View style={{ flex: 1 }}>
      <Page id="index" title="University Explorer" subtitle="Research universities, degrees, admission rules, fees, scholarships and careers in Pakistan. Every fact links to its source." load={load} isEmpty={!all.length}>
        <View style={[st.row, { marginBottom: 14 }]}>
          <Btn primary icon="git-compare-outline" label="Compare universities" onPress={() => router.navigate("/universities/compare")} />
          <Btn icon="calculator-outline" label="Merit calculator" onPress={() => router.navigate("/merit")} />
        </View>
        <ResponsiveGrid minItemWidth={width < 600 ? 150 : 200} gap={10}>
          {PAGES.filter((p) => p.id !== "index" && p.id !== "compare").map((p) => (
            <Pressable key={p.id} onPress={() => router.navigate(p.path)} accessibilityRole="link" style={({ hovered, focused }) => [st.card, shadowSm, { padding: 12, minHeight: width < 600 ? 72 : 96 }, hovered && { borderColor: Colors.orange }, webPress, focused && focusRing]}>
              <Ionicons name={p.icon} size={19} color={Colors.orange} />
              <Text style={[st.h3, { fontSize: 13.5, marginTop: 6 }]}>{p.label}</Text>
              {width >= 600 && <Text style={st.small}>{ABOUT[p.id]}</Text>}
            </Pressable>
          ))}
        </ResponsiveGrid>

        <H2 sub="Listed A to Z. This is not a ranking.">Explore universities</H2>
        <TextInput value={f.q} onChangeText={set("q")} placeholder="Search a university, degree, field or city" placeholderTextColor={Colors.textSecondary} style={st.input} accessibilityLabel="Search universities" />
        {!wide && <View style={{ marginTop: 8, alignSelf: "flex-start" }}><Btn icon="options-outline" label={`Filters${active ? ` (${active})` : ""}`} onPress={() => setShowFilters((v) => !v)} /></View>}
        {(wide || showFilters) && (
          <View style={[st.row, { marginTop: 10 }]}>
            <Select label="Any province" value={f.province} onChange={set("province")} options={[["", "Any province"], ...PROVINCES.map((p) => [p, p])]} />
            <Select label="Any city or campus" value={f.city} onChange={set("city")} options={[["", "Any city or campus"], ...cities.map((c) => [c, c])]} />
            <Select label="Public or private" value={f.sector} onChange={set("sector")} options={[["", "Public or private"], ["Public", "Public"], ["Private", "Private"]]} />
            <Select label="Any field" value={f.field} onChange={set("field")} options={[["", "Any field"], ...Object.entries(DEGREE_FIELDS).map(([k, v]) => [k, v.label])]} />
            <Select label="Any entry test" value={f.test} onChange={set("test")} options={[["", "Any entry test"], ...tests.map((t) => [t, t])]} />
            <Select label="Any admission status" value={f.admission} onChange={set("admission")} options={[["", "Any admission status"], ["open", "Applications open"], ["upcoming", "Applications coming up"], ["closed", "Last cycle closed"], ["unknown", "Dates not confirmed"]]} />
            <Select label="Any fee" value={f.fee} onChange={set("fee")} options={FEE_BANDS} />
            <Btn icon={f.scholarship ? "checkbox" : "square-outline"} label="Has scholarships" on={f.scholarship} onPress={() => set("scholarship")(!f.scholarship)} />
          </View>
        )}
        <View style={[st.row, { marginVertical: 10 }]}>
          <Text style={st.p}>{shown.length} of {all.length} universities</Text>
          {(active > 0 || !!f.q) && <Btn label="Clear" onPress={() => setF(EMPTY_FILTERS)} />}
        </View>
        {!!f.fee && <P style={{ marginBottom: 8 }}>Universities without a confirmed fee are left out of a fee search.</P>}
        {!shown.length ? <P>No university matches. Try fewer filters or a different word.</P> : (
          <More key={JSON.stringify(f)} items={shown} first={12} render={(u) => <UniCard key={u.uniId} u={u} q={f.q} picked={picked.includes(u.uniId)} full={picked.length >= 4} onPick={() => toggle(u.uniId)} />} />
        )}
      </Page>
      {picked.length > 0 && (
        <View style={[st.row, { justifyContent: "center", padding: 10, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface }]}>
          <Text style={st.p}>{picked.length} selected (up to 4)</Text>
          <Btn label="Clear" onPress={() => setPicked([])} />
          <Btn primary icon="git-compare-outline" label="Compare" disabled={picked.length < 2} onPress={() => router.navigate({ pathname: "/universities/compare", params: { ids: picked.join(",") } })} />
        </View>
      )}
    </View>
  );
}

function UniCard({ u, q, picked, full, onPick }) {
  const router = useRouter();
  const hits = q ? u.programmes.filter((p) => matchesQuery(p.n, q)).slice(0, 3) : [];
  const open = () => router.navigate(profileHref(u.uniId));
  return (
    <View style={[st.card, shadowSm]}>
      <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={u.name} style={({ focused }) => [{ flexDirection: "row", gap: 12 }, webPress, focused && focusRing]}>
        <Monogram text={u.short} />
        <View style={{ flex: 1 }}>
          <Text style={st.h3}>{u.name}</Text>
          <Text style={st.small}>{[u.city, u.province !== u.city && u.province, u.sector].filter(Boolean).join(" · ")}</Text>
        </View>
      </Pressable>
      <Text style={[st.p, { marginTop: 8 }]}>
        {u.programmes.length ? `${u.programmes.length} programmes confirmed` : "Programmes not confirmed yet"}
        {u.feeMin ? ` · ${u.feeMin === u.feeMax ? money(u.feeMin) : `${money(u.feeMin)} to ${money(u.feeMax)}`} a semester` : " · Fees not confirmed"}
      </Text>
      {hits.length > 0 && <Text style={[st.p, { color: Colors.textPrimary }]}>Matches: {hits.map((p) => p.n).join(", ")}</Text>}
      <View style={[st.row, { marginTop: 10 }]}>
        <AdmissionPill windows={u.windows} />
        {u.hec && <Pill text="HEC recognised" color={Colors.success} />}
        {u.scholarships > 0 && <Pill text={`${u.scholarships} scholarship${u.scholarships === 1 ? "" : "s"}`} />}
        {u.coverage === "Listing only" && <Pill text="Basic listing" color={Colors.warning} />}
        <View style={{ flex: 1 }} />
        <Btn icon={picked ? "checkmark" : "add"} label={picked ? "Selected" : "Compare"} on={picked} disabled={!picked && full} onPress={onPick} />
        <Btn label="View profile" onPress={open} />
      </View>
    </View>
  );
}
