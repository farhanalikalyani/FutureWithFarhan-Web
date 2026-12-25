// One university, in sections.
import { useMemo } from "react";
import { View, Text, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { getUniversity } from "../../../firebase/universities";
import { DEGREE_FIELDS, NO_EMPLOYMENT_DATA, applyWindows, recordsOf } from "../../../utils/uniExplorer";
import { Colors } from "../../../constants/colors";
import { UNI_TESTS } from "../../../constants/testSeries";
import { Btn, Card, Ext, H2, KV, Monogram, More, Note, P, Page, Pill, place, st, useLoad } from "../../../components/uni/ui";
import { AdmissionPill, ProgrammeList, RecordBody, RecordCard, Sources } from "../../../components/uni/records";

const TABS = [
  ["overview", "Overview"], ["programmes", "Degree programmes"], ["admission", "Admission & tests"], ["scholarships", "Scholarships"],
  ["fees", "Fees"], ["faculty", "Faculty & research"], ["careers", "Careers"], ["facilities", "Campuses & facilities"], ["sources", "Official sources"],
];

export default function Profile() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const id = String(params.id || "");
  const tab = TABS.some(([k]) => k === params.tab) ? params.tab : "overview";
  // "index", "general" and topic copies share the collection but are not universities.
  const load = useLoad(() => (/^(index|general|sec-.*)?$/.test(id) ? Promise.resolve(null) : getUniversity(id)), id);
  const snap = load.data;
  const main = recordsOf(snap, "university")[0];
  return (
    <Page
      id="profile" load={load} isEmpty={!main} emptyText="This university has not been published, or the link is wrong."
      back={{ href: "/universities", label: "All universities" }}
      title={main?.data.name || "University"} subtitle={main ? `${place(main.data)} · ${main.data.sector}` : ""}
    >
      {() => (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: 4 }}>
            {TABS.map(([k, l]) => <Btn key={k} label={l} on={k === tab} onPress={() => router.setParams({ tab: k })} />)}
          </ScrollView>
          <View style={{ marginTop: 12, gap: 12 }}><Tab tab={tab} snap={snap} main={main} go={(t) => router.setParams({ tab: t })} /></View>
        </>
      )}
    </Page>
  );
}

const cards = (list) => list.map((r) => <RecordCard key={r.id} r={r} />);
const Missing = ({ what, main }) => (
  <Card>
    <P>We have not confirmed {what} for {main.data.short} from an official page yet.</P>
    <View style={{ marginTop: 6 }}><Ext url={main.data.admissionUrl || main.data.website} label={`Check with ${main.data.short}`} /></View>
  </Card>
);

function Tab({ tab, snap, main, go }) {
  const router = useRouter();
  const get = (t) => recordsOf(snap, t);
  const d = main.data;
  switch (tab) {
    case "programmes": {
      const list = get("programme");
      return (
        <>
          {list.length ? <P>{list.length} programmes found on official pages. Open one to see its source.</P> : <Missing what="the programme list" main={main} />}
          <ProgrammeList records={list} />
          {get("accreditation").length > 0 && <H2 sub="Which intakes the professional body lists.">Accreditation</H2>}
          {cards(get("accreditation"))}
        </>
      );
    }
    case "admission": {
      const any = get("admission").length + get("test").length + get("cycle").length;
      return (
        <>
          {!any && <Missing what="admission criteria" main={main} />}
          {get("cycle").length > 0 && <H2>Dates</H2>}{cards(get("cycle"))}
          {get("admission").length > 0 && <H2 sub="Rules differ by programme. Read the one you are applying for.">Admission criteria</H2>}{cards(get("admission"))}
          {get("test").length > 0 && <H2>Entry tests</H2>}{cards(get("test"))}
          <Card title="Prepare with FWF">
            <P>Practice questions and mock papers here are written by FWF. They are not official papers.</P>
            <View style={[st.row, { marginTop: 8 }]}>
              {!!UNI_TESTS[snap.uniId] && <Btn label={`${UNI_TESTS[snap.uniId]} full-length tests`} icon="timer-outline" primary onPress={() => router.push({ pathname: "/papers", params: { exam: UNI_TESTS[snap.uniId] } })} />}
              <FwfLinks />
            </View>
          </Card>
        </>
      );
    }
    case "scholarships": return get("scholarship").length ? cards(get("scholarship")) : <Missing what="scholarships" main={main} />;
    case "fees": return (
      <>
        <Note>Fees change every year and differ by programme and campus. Living costs are not included. Confirm with the university before you pay.</Note>
        {get("fee").length ? cards(get("fee")) : <Missing what="the fee structure" main={main} />}
      </>
    );
    case "faculty": return (
      <>
        <Note>Only people named on an official page are listed. Posts change, so check the page before you write to anyone.</Note>
        {get("faculty").length ? cards(get("faculty")) : <Missing what="faculty and leadership" main={main} />}
        {get("ranking").length > 0 && <H2 sub="Published by the ranking organisation. FWF does not rank universities.">Rankings</H2>}{cards(get("ranking"))}
      </>
    );
    case "careers": return <Careers snap={snap} />;
    case "facilities": return (
      <>
        {get("campus").length ? cards(get("campus")) : <Missing what="campus details" main={main} />}
        <H2 sub="Facilities belong to the campus named. Other campuses may not have them.">Facilities</H2>
        {get("facility").length ? cards(get("facility")) : <Missing what="campus facilities" main={main} />}
      </>
    );
    case "sources": return <AllSources snap={snap} />;
    default: {
      const fields = {};
      get("programme").forEach((p) => { fields[p.data.field] = (fields[p.data.field] || 0) + 1; });
      const top = Object.entries(fields).sort((a, b) => b[1] - a[1]);
      return (
        <>
          <Card>
            <View style={{ flexDirection: "row", gap: 12, marginBottom: 8 }}>
              <Monogram text={d.short} size={52} />
              <View style={[st.row, { flex: 1 }]}>
                <AdmissionPill windows={applyWindows(get("cycle"))} />
                {d.hec && <Pill text="HEC recognised" color={Colors.success} />}
                <Pill text={d.sector} />
              </View>
            </View>
            <RecordBody r={main} />
            {!!main.note && <Note tone="warn">{main.note}</Note>}
            <Sources record={main} />
          </Card>
          <Card title="Academic fields offered">
            {top.length ? (
              <>
                <P>Counted from the programmes we confirmed. A bigger number means more programmes, not better quality.</P>
                <View style={[st.row, { marginTop: 8 }]}>{top.map(([f, n]) => <Pill key={f} text={`${DEGREE_FIELDS[f].label}: ${n}`} color={DEGREE_FIELDS[f].color} />)}</View>
              </>
            ) : <P>Not confirmed yet.</P>}
          </Card>
          <Card title="At a glance">
            {[["programmes", "Degree programmes", get("programme").length], ["admission", "Admission criteria", get("admission").length], ["scholarships", "Scholarships", get("scholarship").length], ["fees", "Fee structures", get("fee").length], ["facilities", "Campuses", get("campus").length]]
              .map(([t, l, n]) => <KV key={t} k={l} v={<View style={st.row}><Text style={st.v}>{n || "Not confirmed"}</Text>{n > 0 && <Btn label="View" onPress={() => go(t)} />}</View>} />)}
          </Card>
          {d.gaps?.length > 0 && <Note tone="warn">{`What we could not confirm: ${d.gaps.join("; ")}.`}</Note>}
        </>
      );
    }
  }
}

function FwfLinks() {
  const router = useRouter();
  return (
    <>
      <Btn label="Exam Simulator" icon="timer-outline" onPress={() => router.push("/simulator")} />
      <Btn label="Practice MCQs" icon="help-circle-outline" onPress={() => router.push("/mcqs")} />
      <Btn label="Merit calculator" icon="calculator-outline" onPress={() => router.push("/merit")} />
    </>
  );
}

function Careers({ snap }) {
  const router = useRouter();
  const stats = recordsOf(snap, "stat");
  const fields = [...new Set(recordsOf(snap, "programme").map((p) => p.data.field))];
  const office = recordsOf(snap, "facility").filter((f) => /career/i.test(f.data.kind || ""));
  return (
    <>
      <H2>Graduate employment data</H2>
      {stats.length ? cards(stats) : <Card><Text style={st.h3}>{NO_EMPLOYMENT_DATA}</Text><P>We do not estimate it. Internships, partner companies and alumni stories are not an employment rate.</P></Card>}
      {office.length > 0 && <H2>Career services</H2>}{cards(office)}
      {fields.length > 0 && (
        <Card title="Careers in the fields offered here">
          <P>General guidance for each field, the same for every university.</P>
          <View style={[st.row, { marginTop: 8 }]}>{fields.map((f) => <Btn key={f} label={DEGREE_FIELDS[f].label} onPress={() => router.navigate({ pathname: "/universities/careers", params: { field: f } })} />)}</View>
        </Card>
      )}
    </>
  );
}

function AllSources({ snap }) {
  const list = useMemo(() => {
    const m = {};
    Object.values(snap.records).flat().forEach((r) => r.sources.forEach((s) => { if (s.url) { const x = (m[s.url] = m[s.url] || { ...s, n: 0 }); x.n += 1; if (s.accessed > x.accessed) x.accessed = s.accessed; } }));
    return Object.values(m).sort((a, b) => b.n - a.n);
  }, [snap]);
  return (
    <>
      <P>{list.length} pages support the facts on this profile.</P>
      <More items={list} first={30} render={(s) => (
        <Card key={s.url}><Ext url={s.url} label={s.title} /><Text style={st.small}>{s.org}. Read on {s.accessed}. Used for {s.n} fact group{s.n === 1 ? "" : "s"}.</Text></Card>
      )} />
    </>
  );
}
