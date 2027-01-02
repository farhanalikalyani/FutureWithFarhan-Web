import HubScreen from "../../components/nav/HubScreen";

export default function Practice() {
  return <HubScreen title="Practice & Tests" subtitle="Questions, timed mock tests and what you got wrong" groupIds={["practice"]} forExam also={["See how you are doing", ["progress"]]} />;
}
