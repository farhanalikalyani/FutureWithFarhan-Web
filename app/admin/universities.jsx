// Admin: University Explorer research records.
// Pending review -> Verified -> Published. Students only see published records.
import { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, ActivityIndicator, Modal, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { listUniversityRecords, listRecords, setRecordsStatus, confirmStillCorrect, saveRecord, deleteRecord } from "../../firebase/universities";
import {
  DEGREE_FIELDS, GENERAL_ID, NEXT_STATUSES, PROVINCES, RECORD_STATUSES, RECORD_TYPES, SCHOLARSHIP_STATUSES, SOURCE_STATUSES,
  blocking, publicRecord, recordProblems, recordTitle, tableToText, textToTable, todayIso,
} from "../../utils/uniExplorer";
import { notify, confirmAction } from "../../utils/notify";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress, shadowSm } from "../../components/ui/Cards";
import { Btn, H2, Note, P, Pill, Select, st as ui } from "../../components/uni/ui";
import { RecordBody, Sources } from "../../components/uni/records";

const COLOR = { review: Colors.warning, verified: Colors.info, published: Colors.success, rejected: Colors.error, needs_update: Colors.orange };
// Button text for a move, by where the record is now and where it goes.
const stepLabel = (from, to) => ({
  verified: from === "published" ? ["Unpublish", "eye-off-outline"] : ["Verify", "shield-checkmark-outline"],
  published: ["Publish", "eye-outline"], needs_update: ["Mark outdated", "time-outline"],
  review: ["Back to review", "arrow-undo-outline"], rejected: ["Reject", "close-circle-outline"],
}[to]);
const NEEDS_REASON = ["rejected", "needs_update"];
const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const NATIONAL = { uniId: GENERAL_ID, title: "National records (tests, government scholarships, careers, job data)" };

export default function AdminUniversities() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null); // { uniId, title }
  const [form, setForm] = useState(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  async function load() {
    setError("");
    try { setList(await listUniversityRecords()); } catch (e) { setError(e.message); setList([]); }
  }
  useEffect(() => { load(); }, []);
  const shown = (list || []).filter((r) => (!status || r.status === status) && `${r.data.name} ${r.data.short} ${r.data.city}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <View style={[s.header, { paddingTop: insets.top + 14 }]}>
        <Pressable onPress={() => (open ? (setOpen(null), load()) : router.canGoBack() ? router.back() : router.replace("/admin"))} accessibilityRole="button" accessibilityLabel="Back" style={({ focused }) => [webPress, focused && focusRing]}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <Text style={s.headerTitle} numberOfLines={1}>{open ? open.title : `University Explorer${list ? ` (${list.length})` : ""}`}</Text>
        {!open && <Btn icon="add" label="Add university" onPress={() => setForm({ type: "university", isNewUni: true })} />}
      </View>
      {open ? <Records uni={open} /> : (
        <ScrollView contentContainerStyle={s.page}>
          <Note>Nothing here reaches students until you verify it against its source and publish it. Publish the university's main record first: without it, its other records stay hidden.</Note>
          {!!error && <Note tone="error">{`Could not load: ${error}`}</Note>}
          <View style={[ui.row, { marginVertical: 12 }]}>
            <TextInput value={q} onChangeText={setQ} placeholder="Search a university or city" placeholderTextColor={Colors.textMuted} style={[ui.input, { flex: 1, minWidth: 200 }]} accessibilityLabel="Search" />
            <Select label="Any status" value={status} onChange={setStatus} options={[["", "Any status"], ...Object.entries(RECORD_STATUSES)]} />
          </View>
          {!list ? <ActivityIndicator color={Colors.primary} /> : (
            <View style={{ gap: 8 }}>
              <UniRow title={NATIONAL.title} onPress={() => setOpen(NATIONAL)} />
              {shown.map((r) => <UniRow key={r.id} title={r.data.name} sub={`${r.data.city} · ${r.data.sector} · ${r.data.coverage} coverage`} status={r.status} onPress={() => setOpen({ uniId: r.uniId, title: r.data.name })} />)}
              {!shown.length && <P>No university matches.</P>}
            </View>
          )}
        </ScrollView>
      )}
      {form && <RecordForm record={form} onClose={() => setForm(null)} onSaved={() => { setForm(null); load(); }} />}
    </View>
  );
}

function UniRow({ title, sub, status, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ hovered, focused }) => [ui.card, shadowSm, { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11 }, hovered && { borderColor: Colors.orange }, webPress, focused && focusRing]}>
      <View style={{ flex: 1 }}><Text style={ui.h3}>{title}</Text>{!!sub && <Text style={ui.small}>{sub}</Text>}</View>
      {!!status && <Pill text={RECORD_STATUSES[status]} color={COLOR[status]} />}
      <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
    </Pressable>
  );
}

function Records({ uni }) {
  const [items, setItems] = useState(null);
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const [reason, setReason] = useState(null); // { record, to }
  const [busy, setBusy] = useState(false);
  const [limit, setLimit] = useState(30);

  async function load() {
    try { setItems(await listRecords(uni.uniId)); } catch (e) { notify("Error", e.message); setItems((x) => x || []); }
  }
  useEffect(() => { load(); }, [uni.uniId]);

  async function run(fn) {
    setBusy(true);
    try { await fn(); await load(); } catch (e) { notify("Error", e.message); } finally { setBusy(false); }
  }

  const all = items || [];
  const shown = useMemo(() => all.filter((r) => (!type || r.type === type) && (!status || r.status === status) && recordTitle(r).toLowerCase().includes(q.trim().toLowerCase())), [all, type, status, q]);
  const main = all.find((r) => r.type === "university");
  const hidden = uni.uniId !== GENERAL_ID && main?.status !== "published" && all.some((r) => r.status === "published");
  const pending = shown.filter((r) => r.status === "review");
  const ready = pending.filter((r) => !blocking(r).length);
  const verified = shown.filter((r) => r.status === "verified");
  const types = Object.keys(RECORD_TYPES).filter((t) => all.some((r) => r.type === t));

  function step(r, to) {
    if (NEEDS_REASON.includes(to)) { setReason({ record: r, to }); return; }
    if (to === "verified" && r.status === "review") {
      const b = blocking(r);
      if (b.length) { notify("Fix these before verifying", b.map((x) => "• " + x.text).join("\n")); return; }
      confirmAction("Verify this record?", "Verify only after opening its source and checking every detail. Your account is recorded as the person who checked it.", () => run(() => setRecordsStatus([r], to)), "Verify");
      return;
    }
    if (to === "published" && blocking(r).length) { notify("Cannot publish", blocking(r).map((x) => "• " + x.text).join("\n")); return; }
    run(() => setRecordsStatus([r], to));
  }
  function bulk(list, to) {
    const ok = to === "published" ? list.filter((r) => !blocking(r).length) : list;
    const skipped = to === "published" ? list.length - ok.length : pending.length - ready.length;
    const left = skipped ? ` ${skipped} with problems are left out.` : "";
    if (to === "verified") confirmAction(`Verify ${ok.length} records?`, `Only do this if you have opened the sources and checked each one. Your account is recorded as the person who checked them.${left}`, () => run(() => setRecordsStatus(ok, to)), "Verify");
    else confirmAction(`Publish ${ok.length} records?`, `Students will see them at once.${left}`, () => run(() => setRecordsStatus(ok, to)), "Publish");
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={s.filters}>
        <TextInput value={q} onChangeText={setQ} placeholder="Search records" placeholderTextColor={Colors.textMuted} style={[ui.input, { flex: 1, minWidth: 160 }]} accessibilityLabel="Search records" />
        <Select label="All types" value={type} onChange={(v) => { setType(v); setLimit(30); }} options={[["", `All types (${all.length})`], ...types.map((t) => [t, `${RECORD_TYPES[t].label} (${all.filter((r) => r.type === t).length})`])]} />
        <Select label="Any status" value={status} onChange={setStatus} options={[["", "Any status"], ...Object.entries(RECORD_STATUSES).map(([k, l]) => [k, `${l} (${all.filter((r) => r.status === k).length})`])]} />
        <Select label="+ Add record" value="" onChange={(t) => t && setForm({ type: t, uniId: uni.uniId })} options={[["", "+ Add record"], ...Object.entries(RECORD_TYPES).filter(([k]) => k !== "university").map(([k, v]) => [k, v.label])]} />
      </View>
      {(ready.length > 0 || verified.length > 0 || busy) && (
        <View style={[s.filters, { paddingVertical: 8 }]}>
          <Text style={ui.small}>For the {shown.length} shown:</Text>
          {ready.length > 0 && <Btn icon="shield-checkmark-outline" label={`Verify ${ready.length}`} disabled={busy} onPress={() => bulk(ready, "verified")} />}
          {verified.length > 0 && <Btn icon="eye-outline" label={`Publish ${verified.length}`} disabled={busy} onPress={() => bulk(verified, "published")} />}
          {busy && <ActivityIndicator color={Colors.primary} />}
        </View>
      )}
      <ScrollView contentContainerStyle={s.page}>
        {hidden && <Note tone="warn">Some records are published, but students cannot see them until the main university record is published too.</Note>}
        {!items ? <ActivityIndicator color={Colors.primary} /> : !shown.length ? <P>No records match.</P> : (
          <View style={{ gap: 10, marginTop: 8 }}>
            {shown.slice(0, limit).map((r) => (
              <RecordRow key={r.id} r={r} busy={busy} onStep={(to) => step(r, to)} onEdit={() => setForm(r)}
                onRecheck={() => confirmAction("Still correct?", "Confirm that you opened the official page today and these details still match it.", () => run(() => confirmStillCorrect(r)), "Still correct")}
                onDelete={() => confirmAction("Delete this record?", "It is removed for good, including its review history.", () => run(() => deleteRecord(r)), "Delete")} />
            ))}
            {shown.length > limit && <Btn label={`Show more (${shown.length - limit} left)`} onPress={() => setLimit(limit + 60)} />}
          </View>
        )}
      </ScrollView>
      {form && <RecordForm record={form} onClose={() => setForm(null)} onSaved={() => { setForm(null); load(); }} />}
      {reason && <ReasonPanel {...reason} onClose={() => setReason(null)} onSave={(text) => { const { record, to } = reason; setReason(null); run(() => setRecordsStatus([record], to, text)); }} />}
    </View>
  );
}

function RecordRow({ r, busy, onStep, onEdit, onRecheck, onDelete }) {
  const [open, setOpen] = useState(r.type !== "programme");
  const problems = recordProblems(r);
  const last = (r.history || [])[(r.history || []).length - 1];
  const pub = publicRecord(r);
  return (
    <View style={[ui.card, shadowSm]}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ focused }) => [ui.row, webPress, focused && focusRing]}>
        <Pill text={RECORD_STATUSES[r.status]} color={COLOR[r.status]} />
        <Pill text={RECORD_TYPES[r.type]?.label || r.type} />
        <Text style={[ui.h3, { flex: 1, minWidth: 160 }]}>{recordTitle(r)}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={15} color={Colors.textSecondary} />
      </Pressable>
      {problems.map((p) => <Text key={p.text} style={[ui.small, { color: p.level === "block" ? Colors.error : Colors.warning, marginTop: 3 }]}>{p.level === "block" ? "✕ " : "! "}{p.text}</Text>)}
      {open && <View style={{ marginTop: 6 }}><RecordBody r={pub} />{!!r.note && <Note tone="warn">{r.note}</Note>}<Sources record={pub} open /></View>}
      {!!last && <Text style={[ui.small, { marginTop: 6 }]}>Last change: {last.action === "status" ? RECORD_STATUSES[last.status] : last.action} by {last.byName}, {String(last.at).slice(0, 10)}{last.note ? `. ${last.note}` : ""}</Text>}
      <View style={[ui.row, { marginTop: 8 }]}>
        {(NEXT_STATUSES[r.status] || []).map((to) => { const [label, icon] = stepLabel(r.status, to); return <Btn key={to} label={label} icon={icon} disabled={busy} danger={to === "rejected"} primary={to === "published" || (to === "verified" && r.status === "review")} onPress={() => onStep(to)} />; })}
        {["verified", "published"].includes(r.status) && <Btn icon="refresh-outline" label="Still correct" disabled={busy} onPress={onRecheck} />}
        <Btn icon="create-outline" label="Edit" disabled={busy} onPress={onEdit} />
        <Btn icon="trash-outline" label="Delete" danger disabled={busy} onPress={onDelete} />
      </View>
    </View>
  );
}

function ReasonPanel({ record, to, onClose, onSave }) {
  const [text, setText] = useState("");
  const reject = to === "rejected";
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <View style={ui.backdrop}>
        <View style={[ui.card, { width: "100%", maxWidth: 460 }]}>
          <Text style={ui.h3}>{reject ? "Reject" : "Mark as outdated"}: {recordTitle(record)}</Text>
          <P>{record.status === "published" ? "Students will no longer see it. " : ""}Write why, so the next person knows what to fix.</P>
          <TextInput value={text} onChangeText={setText} multiline autoFocus style={[ui.input, { minHeight: 70, marginTop: 8, textAlignVertical: "top" }]} accessibilityLabel="Reason" />
          <View style={[ui.row, { marginTop: 10, justifyContent: "flex-end" }]}>
            <Btn label="Cancel" onPress={onClose} />
            <Btn label={reject ? "Reject" : "Mark outdated"} danger disabled={text.trim().length < 3} onPress={() => onSave(text.trim())} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ── form ── built from RECORD_TYPES, so a new detail needs no new screen.

const LABELS = {
  hec: "On HEC's recognised list", admissionUrl: "Admissions page", gaps: "Not confirmed (one per line)", minMatric: "Minimum Matric", minInter: "Minimum Intermediate",
  perSemester: "Total per semester (Rs)", perCredit: "Per credit hour (Rs)", deadlineDate: "Deadline date (YYYY-MM-DD)", deadline: "Deadline in words", reportedBy: "Reported by",
  independent: "Independent of the university", fwf: "FWF practice", pastPapers: "Past papers", sampleUrl: "Official sample", syllabusUrl: "Official syllabus", org: "Organisation", url: "Web page",
};
const label = (k, type) => (type === "scholarship" && k === "coverage" ? "Amount" : LABELS[k]) || k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
// Chosen by record type: "coverage" and "status" mean different things on different records.
const CHOICES = {
  university: { province: PROVINCES, sector: ["Public", "Private"], coverage: ["Full", "Partial", "Listing only"] },
  scholarship: { status: SCHOLARSHIP_STATUSES },
};
const choicesFor = (type, k) => CHOICES[type]?.[k];
const newSource = () => ({ title: "", url: "https://", org: "", published: "", accessed: todayIso(), status: "official" });

function RecordForm({ record, onClose, onSaved }) {
  const def = RECORD_TYPES[record.type];
  const isNew = !record.id;
  const [uniId, setUniId] = useState(record.uniId || "");
  const [vals, setVals] = useState(() => Object.fromEntries(Object.entries(def.fields).map(([k, kind]) => {
    const v = record.data?.[k];
    if (Array.isArray(kind)) return [k, tableToText(v, kind)];
    if (kind === "list") return [k, (v || []).join("\n")];
    if (kind === "bool") return [k, !!v];
    return [k, v == null ? "" : String(v)];
  })));
  const [note, setNote] = useState(record.note || "");
  const [sources, setSources] = useState(record.sources?.length ? record.sources : [newSource()]);
  const [busy, setBusy] = useState(false);

  function build() {
    const data = {};
    Object.entries(def.fields).forEach(([k, kind]) => {
      const v = vals[k];
      if (Array.isArray(kind)) { const t = textToTable(v, kind); if (t.length) data[k] = t; }
      else if (kind === "list") { const l = v.split("\n").map((x) => x.trim()).filter(Boolean); if (l.length) data[k] = l; }
      else if (kind === "bool") data[k] = v;
      else if (kind === "number") { if (v.trim()) { const n = Number(v.replace(/,/g, "")); data[k] = Number.isNaN(n) ? v : n; } }
      else if (v.trim()) data[k] = v.trim();
    });
    const draft = { type: record.type, uniId, title: isNew ? "" : record.title || "", data, note: note.trim(), sources: sources.map((x) => ({ ...x, title: x.title.trim(), url: x.url.trim() === "https://" ? "" : x.url.trim(), org: x.org.trim() })) };
    return { ...draft, id: record.id || `${uniId}_${record.type}_${slugify(record.type === "university" ? uniId : recordTitle(draft) || "")}` };
  }

  async function save() {
    if (record.isNewUni && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(uniId)) { notify("Short id needed", "Use small letters, numbers and dashes, such as itu-lahore."); return; }
    if ([GENERAL_ID, "index"].includes(uniId) && record.isNewUni) { notify("Choose another id", "That id is reserved."); return; }
    const r = build();
    const missing = def.required.filter((k) => r.data[k] == null || r.data[k] === "" || r.data[k].length === 0);
    if (missing.length) { notify("Missing details", missing.map((k) => "• " + label(k, record.type)).join("\n")); return; }
    setBusy(true);
    try {
      await saveRecord(r, isNew ? null : record);
      const b = blocking(r);
      notify("Saved for review", b.length ? "Before it can be verified:\n" + b.map((x) => "• " + x.text).join("\n") : "It is now pending review.");
      onSaved();
    } catch (e) { notify("Error", e.message); setBusy(false); }
  }

  const setV = (k) => (v) => setVals((o) => ({ ...o, [k]: v }));
  const setS = (i, k) => (v) => setSources((l) => l.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <Modal visible animationType="none" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <View style={s.filters}>
          <Text style={[ui.h3, { flex: 1 }]}>{isNew ? "Add" : "Edit"}: {def.label}</Text>
          <Btn label="Cancel" onPress={onClose} /><Btn primary label={busy ? "Saving…" : "Save for review"} disabled={busy} onPress={save} />
        </View>
        <ScrollView contentContainerStyle={[s.page, { maxWidth: 760 }]} keyboardShouldPersistTaps="handled">
          {record.status === "published" && <Note tone="warn">This record is live. Saving takes it off the student pages until it is verified and published again.</Note>}
          {record.isNewUni && <Field label="Short id (cannot change later)" value={uniId} onChange={setUniId} hint="Small letters, numbers and dashes, such as itu-lahore" />}
          {Object.entries(def.fields).map(([k, kind]) => {
            const text = label(k, record.type) + (def.required.includes(k) ? " *" : "");
            if (kind === "bool") return <View key={k} style={{ marginTop: 14, alignSelf: "flex-start" }}><Btn icon={vals[k] ? "checkbox" : "square-outline"} on={vals[k]} label={text} onPress={() => setV(k)(!vals[k])} /></View>;
            const choice = kind === "field" ? Object.entries(DEGREE_FIELDS).map(([a, b]) => [a, b.label]) : choicesFor(record.type, k)?.map((x) => [x, x]);
            if (choice) return <View key={k} style={{ marginTop: 14, alignItems: "flex-start" }}><Text style={s.label}>{text}</Text><Select label={`Choose ${label(k, record.type).toLowerCase()}`} value={vals[k]} onChange={setV(k)} options={choice} /></View>;
            const hint = Array.isArray(kind) ? `One row per line: ${kind.join(" | ")}${kind.includes("kind") ? ". Kind is apply, test, result, classes or other. Dates as YYYY-MM-DD." : ""}` : kind === "list" && k !== "gaps" ? "One per line" : "";
            return <Field key={k} label={text} value={vals[k]} onChange={setV(k)} hint={hint} multiline={kind === "long" || kind === "list" || Array.isArray(kind)} />;
          })}
          <H2 sub="Every record needs at least one. Use the official page itself, not a news site or a blog.">Sources</H2>
          {sources.map((x, i) => (
            <View key={i} style={[ui.card, { marginBottom: 10 }]}>
              <View style={[ui.row, { justifyContent: "space-between" }]}><Text style={ui.h3}>Source {i + 1}</Text>{sources.length > 1 && <Btn label="Remove" danger onPress={() => setSources((l) => l.filter((_, j) => j !== i))} />}</View>
              <Field label="Page title *" value={x.title} onChange={setS(i, "title")} />
              <Field label="Web address *" value={x.url || ""} onChange={setS(i, "url")} />
              <Field label="Organisation *" value={x.org} onChange={setS(i, "org")} />
              <Field label="Date you read it (YYYY-MM-DD) *" value={x.accessed} onChange={setS(i, "accessed")} />
              <Field label="Date published or updated (YYYY-MM-DD, if shown)" value={x.published || ""} onChange={setS(i, "published")} />
              <Text style={s.label}>Kind of source</Text>
              <View style={{ alignItems: "flex-start" }}><Select label="Status" value={x.status} onChange={setS(i, "status")} options={Object.entries(SOURCE_STATUSES)} /></View>
            </View>
          ))}
          <View style={{ alignSelf: "flex-start" }}><Btn icon="add" label="Add source" onPress={() => setSources((l) => [...l, newSource()])} /></View>
          <Field label="Note for students (needed when official pages disagree)" value={note} onChange={setNote} multiline />
        </ScrollView>
      </View>
    </Modal>
  );
}

function Field({ label: text, value, onChange, hint, multiline }) {
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={s.label}>{text}</Text>
      {!!hint && <Text style={[ui.small, { marginBottom: 4 }]}>{hint}</Text>}
      <TextInput value={value} onChangeText={onChange} multiline={multiline} accessibilityLabel={text} style={[ui.input, multiline && { minHeight: 90, textAlignVertical: "top" }]} />
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: Colors.primaryDark, paddingHorizontal: 16, paddingBottom: 14 },
  headerTitle: { flex: 1, color: "#FFFFFF", fontSize: 19, fontFamily: Fonts.headingBold },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 12, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border, alignItems: "center" },
  page: { padding: 16, paddingBottom: 48, maxWidth: 1000, width: "100%", alignSelf: "center" },
  label: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary, marginBottom: 4, marginTop: 4 },
});
