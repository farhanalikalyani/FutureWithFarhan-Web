import { View } from "react-native";
import { useRouter } from "expo-router";
import { TopicPage } from "../../../components/uni/TopicPage";
import { Btn, Note, st } from "../../../components/uni/ui";

const TESTS = ["NET", "ECAT", "MDCAT", "ETEA", "SAT", "ACT", "NTS"];

export default function Admissions() {
  const router = useRouter();
  return (
    <TopicPage
      id="admissions" section="sec-admission" tab="admission" title="Admission Requirements"
      subtitle="Minimum marks, subjects, entry tests, merit formulas and dates, for each university and programme."
      search="Search a university, programme or test"
      textOf={(r) => [r.data.scope, r.data.name, r.data.usedFor, ...(r.data.tests || [])].join(" | ")}
      filters={[{ label: "Any test", options: TESTS, test: (r, t) => [r.data.name, ...(r.data.tests || [])].some((x) => new RegExp(`\\b${t}\\b`, "i").test(x || "")) }]}
      groups={[
        ["admission", "Criteria", "Each rule applies only to the university, programme and cycle named."],
        ["test", "Entry tests", "Official papers, papers recalled by students and FWF practice are different things. We say which is which."],
        ["cycle", "Admission dates", "Shown as open only while a published closing date is still ahead."],
      ]}
      intro={(
        <>
          <Note>Never use one university's formula for another. Rules can change between cycles, so confirm on the official page before you apply.</Note>
          <View style={[st.row, { marginTop: 10 }]}>
            <Btn icon="calculator-outline" label="Merit calculator" onPress={() => router.push("/merit")} />
            <Btn icon="timer-outline" label="Practise in the Exam Simulator" onPress={() => router.push("/simulator")} />
          </View>
        </>
      )}
    />
  );
}
