import { TopicPage } from "../../../components/uni/TopicPage";
import { Note } from "../../../components/uni/ui";

export default function Faculty() {
  return (
    <TopicPage
      id="faculty" section="sec-faculty" title="Faculty & Research"
      tab={(r) => (r.type === "facility" ? "facilities" : "faculty")}
      subtitle="People and services named on official university pages."
      search="Search a name, role or university"
      textOf={(r) => [r.data.name, r.data.role, r.data.kind, r.data.interests, r.data.campus].join(" | ")}
      groups={[["faculty", "Faculty and leadership"], ["facility", "Campus services and facilities", "Each belongs to the campus named. Other campuses may differ."]]}
      intro={<Note>This list is short on purpose. Many universities do not publish faculty lists in a form we could check, and we do not add names from memory or rank teachers.</Note>}
    />
  );
}
