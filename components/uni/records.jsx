// How each kind of record looks. Used by the student pages and by the admin
// screen, so a reviewer sees exactly what students will see.
import { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { webPress, focusRing } from "../ui/Cards";
import { DEGREE_FIELDS, SOURCE_STATUSES, niceDate, money, lakh, feePlans, CREDITS_PER_SEMESTER, scholarshipStatus, todayIso, windowsStatus, applyWindows, admissionLabel } from "../../utils/uniExplorer";
import { Card, Ext, KV, Note, P, Pill, Table, place, st } from "./ui";

const SCHOLARSHIP_COLOR = {
  "Currently accepting applications": Colors.success, Upcoming: Colors.info, "Available through university admission": Colors.info,
  Closed: Colors.textSecondary, Discontinued: Colors.error, "Verification required": Colors.warning,
};
const ADMISSION_COLOR = { open: Colors.success, upcoming: Colors.info };

export function AdmissionPill({ windows }) {
  const s = windowsStatus(windows);
  return <Pill text={admissionLabel(s)} color={ADMISSION_COLOR[s.status]} icon={s.status === "open" ? "ellipse" : undefined} />;
}
export function ScholarshipPill({ data }) {
  const s = scholarshipStatus(data);
  return <Pill text={s} color={SCHOLARSHIP_COLOR[s]} />;
}

// Where the facts came from. Always present under a record.
export function Sources({ record, open: startOpen = false }) {
  const [open, setOpen] = useState(startOpen);
  const list = record.sources || [];
  const guidance = list.length > 0 && list.every((s) => s.status === "guidance");
  const label = guidance ? "FWF guidance, not an official source" : `${list.length} source${list.length === 1 ? "" : "s"}${record.verifiedOn ? `, checked ${niceDate(record.verifiedOn)}` : ""}`;
  return (
    <View style={{ marginTop: 8, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 6 }}>
      <Pressable onPress={() => setOpen(!open)} disabled={guidance} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ focused }) => [st.row, { gap: 5, alignSelf: "flex-start", paddingVertical: 4 }, !guidance && webPress, focused && focusRing]}>
        <Ionicons name={guidance ? "bulb-outline" : "shield-checkmark-outline"} size={13} color={Colors.textSecondary} />
        <Text style={st.small}>{label}</Text>
        {!guidance && <Ionicons name={open ? "chevron-up" : "chevron-down"} size={13} color={Colors.textSecondary} />}
      </Pressable>
      {open && list.map((s, i) => (
        <View key={i} style={{ marginTop: 4 }}>
          {s.url ? <Ext url={s.url} label={s.title} /> : <Text style={st.v}>{s.title}</Text>}
          <Text style={st.small}>{s.org}. {SOURCE_STATUSES[s.status]}.{s.published ? ` Published ${niceDate(s.published)}.` : ""} Read on {niceDate(s.accessed)}.</Text>
        </View>
      ))}
    </View>
  );
}

const Sections = ({ rows }) => (rows?.length ? <Table caption="Paper pattern" cols={[{ label: "For", w: 1, min: 110 }, { label: "Subjects", w: 2, min: 190 }]} rows={rows.map((r) => [r.variant, r.subjects])} /> : null);

function Formula({ parts }) {
  if (!parts?.length) return null;
  return (
    <View style={{ marginTop: 6 }}>
      <Text style={st.k}>How merit is calculated</Text>
      <View style={{ flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden", marginTop: 6, gap: 2 }} aria-hidden>
        {parts.map((p, i) => <View key={i} style={{ flex: Number(p.weight), backgroundColor: [Colors.orange, Colors.primary, Colors.info, Colors.success, Colors.warning][i % 5] }} />)}
      </View>
      <Text style={[st.v, { marginTop: 6 }]}>{parts.map((p) => `${p.label} ${p.weight}%`).join("  +  ")}</Text>
    </View>
  );
}

// The answer a new student wants first. The official table follows below it.
function EasyCost({ r }) {
  const { rows, refundable } = feePlans(r);
  if (!rows.length) return null;
  const one = rows.length === 1 ? rows[0] : null;
  const estimate = rows.some((x) => x.estimate);
  return (
    <View style={{ backgroundColor: Colors.orangeSoft, borderRadius: 12, padding: 14, marginVertical: 8 }}>
      {one ? (
        <>
          <Text style={st.k}>One semester costs about</Text>
          <Text style={st.big}>Rs {lakh(one.semester)}</Text>
          <KV k={one.estimate ? "One semester (estimate)" : "One semester"} v={money(one.semester)} />
          <KV k="First payment, to join" v={one.first ? money(one.first) : "Joining charges are not listed. Ask the university"} />
          <KV k={`Full degree (${one.semesters / 2} years, ${one.semesters} semesters)`} v={`About Rs ${lakh(one.degree)}`} />
        </>
      ) : (
        <>
          <Text style={st.k}>What you pay, in simple terms</Text>
          {rows.map((x, i) => (
            <View key={x.label + i} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderColor: Colors.border }}>
              <Text style={[st.v, { flex: 0 }]}>{x.label}</Text>
              <Text style={{ fontFamily: Fonts.bold, fontSize: 17, color: Colors.primary, marginTop: 2 }}>About Rs {lakh(x.semester)} a semester</Text>
              <Text style={st.small}>
                {x.first ? `First payment Rs ${lakh(x.first)}` : "First payment: ask the university"} · Full degree about Rs {lakh(x.degree)} ({x.semesters / 2} years)
              </Text>
            </View>
          ))}
        </>
      )}
      <Text style={[st.small, { marginTop: 8 }]}>
        {estimate ? `This university charges by credit hour. A credit hour is roughly one class hour a week; we counted ${CREDITS_PER_SEMESTER} per semester, a normal load. ` : ""}
        First payment is the first semester plus one-time charges{refundable ? `, including ${money(refundable)} you get back later` : ""}. Full degree is worked out by FWF at today's fee. Fees usually rise each year, and Architecture, Pharmacy and Law take 5 years.
      </Text>
    </View>
  );
}

const nl = (list) => (list || []).join(", ");

export function RecordBody({ r }) {
  const d = r.data;
  switch (r.type) {
    case "university": return (
      <>
        <P>{d.about}</P>
        <KV k="City" v={place(d)} /><KV k="Type" v={d.sector} /><KV k="Established" v={d.founded} />
        <KV k="HEC recognised" v={d.hec ? "Yes, on HEC's list of recognised universities" : "Not confirmed"} />
        <KV k="Address" v={d.address} /><KV k="Phone" v={d.phone} /><KV k="Email" v={d.email} />
        {!!d.website && <KV k="Website" v={<Ext url={d.website} label={d.website.replace(/^https?:\/\//, "")} />} />}
        {!!d.admissionUrl && <KV k="Admissions" v={<Ext url={d.admissionUrl} label="Official admissions page" />} />}
      </>
    );
    case "campus": return (<><KV k="City" v={[d.city, d.province].filter((x, i, a) => x && a.indexOf(x) === i).join(", ")} />{!!d.detail && <P>{d.detail}</P>}<Ext url={d.url} label="Campus page" /></>);
    case "programme": return (<><KV k="Field" v={DEGREE_FIELDS[d.field]?.label} /><KV k="Level" v={d.level} /><KV k="Department" v={d.department} /><KV k="Duration" v={d.duration} /><KV k="Campus" v={d.campuses} /><Ext url={d.url} label="Programme page" /></>);
    case "accreditation": return (
      <>
        <KV k="Body" v={d.body} /><KV k="Campus" v={d.campus} />
        <Table caption="Accredited programmes" cols={[{ label: "Programme", w: 2, min: 170 }, { label: "Intake batches", w: 1.4, min: 150 }]} rows={(d.programmes || []).map((p) => [p.name, p.batches || "Not stated"])} />
        {!!d.detail && <P style={{ marginTop: 8 }}>{d.detail}</P>}
      </>
    );
    case "faculty": return (<><KV k="Role" v={d.role} /><KV k="Qualification" v={d.qualification} /><KV k="Research interests" v={d.interests} /><Ext url={d.url} label="Official page" /></>);
    case "facility": return (<><KV k="Type" v={d.kind} /><KV k="Campus" v={d.campus} />{!!d.detail && <P>{d.detail}</P>}<Ext url={d.url} label="Official page" /></>);
    case "admission": return (
      <>
        <KV k="Applies to" v={d.scope} /><KV k="Admission cycle" v={d.cycle} /><KV k="Campus" v={d.campus} />
        <KV k="Matric or O Level" v={d.minMatric} /><KV k="Intermediate or A Level" v={d.minInter} /><KV k="Subjects" v={d.subjects} />
        <KV k="Tests accepted" v={d.tests} /><Formula parts={d.formula} /><KV k="Merit method" v={d.method} />
        <KV k="Interview" v={d.interview} /><KV k="Application fee" v={d.applicationFee} /><KV k="Process" v={d.process} />
      </>
    );
    case "cycle": {
      const today = todayIso();
      return (
        <>
          <View style={{ marginBottom: 4 }}><AdmissionPill windows={applyWindows([r])} /></View>
          {!!d.detail && <P>{d.detail}</P>}
          {!!d.dates?.length && <Table caption="Dates" cols={[{ label: "Step", w: 2, min: 115 }, { label: "Dates", w: 2, min: 125 }, { label: "Status", w: 1, min: 84 }]} rows={d.dates.map((x) => [
            x.label, `${[x.start !== x.end && niceDate(x.start), niceDate(x.end)].filter(Boolean).join(" to ")}${x.tentative ? " (tentative)" : ""}`,
            (x.end || x.start) < today ? "Passed" : x.start && x.start > today ? "Upcoming" : x.end ? "Current" : "",
          ])} />}
          <View style={{ marginTop: 6 }}><Ext url={d.url} label="Official dates" /></View>
        </>
      );
    }
    case "test": return (
      <>
        <KV k="Used for" v={d.usedFor} />{!!d.format && <P>{d.format}</P>}<Sections rows={d.sections} />
        <KV k="Test fee" v={d.fee} /><KV k="Minimum score" v={d.minScore} />
        <KV k="Past papers" v={d.pastPapers || "We found no past papers published by the test body. Papers shared online are recalled by students, so treat them as practice only."} />
        <KV k="FWF practice" v={d.fwf} />
        <View style={st.row}><Ext url={d.syllabusUrl} label="Official syllabus" /><Ext url={d.sampleUrl} label="Official sample" /></View>
      </>
    );
    case "scholarship": return (
      <>
        <View style={[st.row, { marginBottom: 4 }]}><ScholarshipPill data={d} /><Pill text={d.kind} /></View>
        <KV k="Provider" v={d.provider} /><KV k="Who can apply" v={d.eligibility} /><KV k="Academic requirement" v={d.academic} /><KV k="Financial requirement" v={d.financial} />
        <KV k="Amount" v={d.coverage} /><KV k="Covers" v={d.covers} /><KV k="How to apply" v={d.procedure} /><KV k="Documents" v={d.documents} />
        <KV k="Deadline" v={d.deadlineDate ? niceDate(d.deadlineDate) : d.deadline || "Not announced on the official page"} /><KV k="Contact" v={d.contact} />
        <Ext url={d.url} label="Official page" />
      </>
    );
    case "fee": return (
      <>
        <View style={[st.row, { marginBottom: 4 }]}><Pill text={d.year} color={Colors.info} /><Pill text={d.category} /><Pill text={d.campus} /></View>
        <EasyCost r={r} />
        {!!d.items?.length && <Table caption="Official charges" cols={[{ label: "Charge", w: 3, min: 130 }, { label: "Amount", w: 1.4, min: 95 }, { label: "Basis", w: 2, min: 100 }]} rows={d.items.map((i) => [i.label, money(i.amount), i.unit])} />}
        {!!d.detail && <P>{d.detail}</P>}
      </>
    );
    case "stat": return (
      <>
        <Text style={st.big}>{d.value}</Text>
        <View style={[st.row, { marginVertical: 4 }]}><Pill text={d.period} color={Colors.info} /><Pill text={d.independent ? "Independent official survey" : "Reported by the university, not independently verified"} color={d.independent ? Colors.success : Colors.warning} /></View>
        <KV k="Reported by" v={d.reportedBy} /><KV k="What it measures" v={d.definition} />{!!d.detail && <P>{d.detail}</P>}
      </>
    );
    case "ranking": return (<><Text style={st.big}>{d.position}</Text><KV k="Ranking" v={`${d.org} ${d.year}`} /><KV k="Category" v={d.category} /><KV k="Context" v={d.context} /><Ext url={d.url} label="Original ranking" /></>);
    case "career": return (
      <>
        <KV k="Job roles" v={nl(d.roles)} /><KV k="Industries" v={nl(d.industries)} /><KV k="Government" v={d.government} /><KV k="Private sector" v={d.private} />
        <KV k="International" v={d.international} /><KV k="Higher education" v={d.higherEducation} /><KV k="Certifications" v={d.certifications} />
        <KV k="Skills employers want" v={nl(d.skills)} /><KV k="Growth path" v={d.growth} />
        {!!d.market && <View style={{ marginTop: 6 }}><Text style={st.k}>Market analysis (opinion, not statistics)</Text><P style={{ color: Colors.textPrimary }}>{d.market}</P></View>}
        {!!d.limits && <Note tone="warn">{d.limits}</Note>}
      </>
    );
    default: return null;
  }
}

export function RecordCard({ r, title, right }) {
  return (
    <Card title={title ?? r.title} right={right}>
      <RecordBody r={r} />
      {!!r.note && <Note tone="warn">{r.note}</Note>}
      <Sources record={r} />
    </Card>
  );
}

// Programmes are many and short, so they share a compact list by field.
export function ProgrammeList({ records }) {
  const [open, setOpen] = useState(null);
  const byField = {};
  records.forEach((r) => { (byField[r.data.field] = byField[r.data.field] || []).push(r); });
  return (
    <View style={{ gap: 12 }}>
      {Object.keys(DEGREE_FIELDS).filter((f) => byField[f]).map((f) => (
        <Card key={f} title={DEGREE_FIELDS[f].label} right={<Text style={st.small}>{byField[f].length}</Text>}>
          {byField[f].map((r) => (
            <View key={r.id} style={{ borderTopWidth: 1, borderTopColor: Colors.border }}>
              <Pressable onPress={() => setOpen(open === r.id ? null : r.id)} accessibilityRole="button" accessibilityState={{ expanded: open === r.id }} style={({ focused }) => [{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 9 }, webPress, focused && focusRing]}>
                <View style={{ flex: 1 }}>
                  <Text style={[st.v, { fontFamily: Fonts.medium }]}>{r.data.name}</Text>
                  <Text style={st.small}>{[r.data.duration, nl(r.data.campuses)].filter(Boolean).join(" · ")}</Text>
                </View>
                <Ionicons name={open === r.id ? "chevron-up" : "chevron-down"} size={15} color={Colors.textSecondary} />
              </Pressable>
              {open === r.id && <View style={{ paddingBottom: 10 }}><RecordBody r={r} />{!!r.note && <Note tone="warn">{r.note}</Note>}<Sources record={r} open /></View>}
            </View>
          ))}
        </Card>
      ))}
    </View>
  );
}
