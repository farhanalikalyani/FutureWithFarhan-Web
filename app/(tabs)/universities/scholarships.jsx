import { TopicPage } from "../../../components/uni/TopicPage";
import { Note } from "../../../components/uni/ui";
import { SCHOLARSHIP_STATUSES, scholarshipStatus } from "../../../utils/uniExplorer";

const KINDS = ["Merit", "Need", "Government", "Alumni", "Loan"];

export default function UniScholarships() {
  return (
    <TopicPage
      id="scholarships" section="sec-scholarship" tab="scholarships" title="Scholarships"
      subtitle="Merit, need-based, government and donor schemes, with what each covers and how to apply."
      search="Search a scholarship, provider or university"
      textOf={(r) => [r.data.provider, r.data.kind, r.data.eligibility].join(" | ")}
      filters={[
        { label: "Any type", options: KINDS, test: (r, k) => new RegExp(k, "i").test(r.data.kind || "") },
        { label: "Any status", options: SCHOLARSHIP_STATUSES, test: (r, s) => scholarshipStatus(r.data) === s },
      ]}
      groups={[["scholarship", "Schemes"]]}
      intro={<Note>A scheme is shown as accepting applications only when its official page gives a closing date that has not passed.</Note>}
    />
  );
}
