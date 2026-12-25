import { TopicPage } from "../../../components/uni/TopicPage";
import { Note } from "../../../components/uni/ui";

export default function Fees() {
  return (
    <TopicPage
      id="fees" section="sec-fee" tab="fees" title="Fees & Financial Aid"
      subtitle="What one semester, your first payment and the full degree cost, in simple terms."
      search="Search a university or programme"
      textOf={(r) => [r.data.programmes, r.data.campus, r.data.category, ...(r.data.items || []).map((i) => i.label)].join(" | ")}
      groups={[["fee", "Fee structures"]]}
      intro={<Note>Totals are worked out from the universities' own published charges. We do not estimate food, travel or living costs. A lower fee is not always the lower cost: check scholarships too.</Note>}
    />
  );
}
