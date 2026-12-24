// Career guides (FWF guidance) kept apart from official statistics.
import { View, Text } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { getGeneral } from "../../../firebase/universities";
import { DEGREE_FIELDS, NO_EMPLOYMENT_DATA, recordsOf } from "../../../utils/uniExplorer";
import { Btn, Card, H2, Note, P, Page, st, useLoad } from "../../../components/uni/ui";
import { RecordCard } from "../../../components/uni/records";
import { loadTopic } from "../../../components/uni/TopicPage";

export default function Careers() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const load = useLoad(async () => {
    const [general, stats] = await Promise.all([getGeneral(), loadTopic("sec-stat")]);
    return { guides: recordsOf(general, "career"), national: stats.filter((r) => r.uni === "National"), byUni: stats.filter((r) => r.uni !== "National") };
  });
  const { guides = [], national = [], byUni = [] } = load.data || {};
  const field = guides.some((g) => g.data.field === params.field) ? params.field : guides[0]?.data.field;
  const guide = guides.find((g) => g.data.field === field);
  return (
    <Page id="careers" load={load} isEmpty={!guides.length && !national.length && !byUni.length} title="Careers & Job Market" subtitle="What each field leads to, and the job data that official sources actually publish.">
      {() => (
        <>
          {guides.length > 0 && (
            <>
              <H2 sub="Written by FWF as general guidance. We do not quote salaries or placement rates without a source.">Careers by field</H2>
              <View style={[st.row, { marginBottom: 10 }]}>{guides.map((g) => <Btn key={g.id} on={g.data.field === field} label={DEGREE_FIELDS[g.data.field].label} onPress={() => router.setParams({ field: g.data.field })} />)}</View>
              {guide && <RecordCard r={guide} />}
              <View style={[st.row, { marginTop: 10 }]}><Btn icon="school-outline" label={`${DEGREE_FIELDS[field].label} programmes`} onPress={() => router.navigate({ pathname: "/universities/programmes", params: { field } })} /></View>
            </>
          )}
          <H2 sub="National survey figures. They do not describe one degree or one university.">Official job market statistics</H2>
          <View style={{ gap: 12 }}>{national.length ? national.map((r) => <RecordCard key={r.id} r={r} />) : <P>Not published yet.</P>}</View>
          <H2 sub="Figures universities publish about their own graduates.">Graduate employment by university</H2>
          <View style={{ gap: 12 }}>
            {byUni.map((r) => <RecordCard key={r.id} r={r} title={`${r.uni}: ${r.title}`} />)}
            <Card><Text style={st.h3}>For every other university: {NO_EMPLOYMENT_DATA}</Text></Card>
            <Note tone="warn">Universities count employment in different ways, so these figures cannot be compared with each other.</Note>
          </View>
        </>
      )}
    </Page>
  );
}
