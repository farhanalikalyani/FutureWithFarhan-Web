import HubScreen from "../../components/nav/HubScreen";

export default function Learn() {
  return <HubScreen title="Study Material" subtitle="Notes, past papers, videos and exam guides" groupIds={["learn"]} forExam also={["Plan and save", ["planner", "bookmarks"]]} />;
}
