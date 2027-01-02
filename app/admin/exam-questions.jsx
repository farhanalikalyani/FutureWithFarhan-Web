// Admin: Exam Simulator question bank. Questions and answer keys are stored
// separately (examQuestions / examAnswerKeys); only admins can read either.
import { useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, ActivityIndicator, Modal, StyleSheet, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  listExamQuestions, getAnswerKey, saveExamQuestion, deleteExamQuestion,
  importExamQuestions, setExamQuestionsStatus, rejectExamQuestion, getExamQuestion, countLegacyMcqs, migrateLegacyMcqs,
  getAnswerKeys, getQuestionStats,
} from "../../firebase/exam";
import { SUBJECTS, EXAM_TAGS, DIFFICULTIES } from "../../constants/examProfiles";
import { SAMPLE_QUESTIONS } from "../../constants/sampleExamQuestions";
import {
  normaliseQuestion, parseImport, SOURCE_TYPES, LETTERS, CSV_HEADER, QUESTION_STATUSES, qualityIssues, statementKey,
} from "../../utils/examQuestions";
import { notify, confirmAction } from "../../utils/notify";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress, shadowSm } from "../../components/ui/Cards";
import MathText from "../../components/exam/MathText";

const EMPTY = {
  statement: "", options: ["", "", "", ""], correct: "A", explanation: "",
  subject: "math", chapter: "", topic: "", difficulty: "medium", exams: ["ALL"],
  image: "", source: "", sourceType: "original", status: "review", usage: "both",
};

const STATUS_COLOR = { draft: Colors.textMuted, review: Colors.warning, verified: Colors.info, published: Colors.success };

// What each status can move to, with the button shown for it.
const NEXT_STEPS = {
  draft: [["review", "Send for review", "send-outline"]],
  review: [["verified", "Verify", "shield-checkmark-outline"], ["draft", "Back to draft", "arrow-undo-outline"]],
  verified: [["published", "Publish", "eye-outline"], ["review", "Back to review", "arrow-undo-outline"]],
  published: [["verified", "Unpublish", "eye-off-outline"]],
};

const shortDate = (iso) => (iso ? new Date(iso).toLocaleDateString() : "");

const JSON_EXAMPLE = JSON.stringify([{
  statement: "If $f(x)=x^2$, then $f'(3)$ is",
  options: ["3", "6", "9", "12"],
  correct: "B",
  explanation: "$f'(x)=2x$, so $f'(3)=6$.",
  subject: "math", topic: "Differentiation", difficulty: "easy",
  exams: ["NET", "ECAT"], source: "FWF original", sourceType: "original", status: "published",
}], null, 2);

export default function AdminExamQuestions() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState(null);
  const [subject, setSubject] = useState("");
  const [exam, setExam] = useState("");
  const [status, setStatus] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [rejecting, setRejecting] = useState(null); // question being rejected
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(null); // { id?, ...fields }
  const [importOpen, setImportOpen] = useState(false);
  const [problemsOnly, setProblemsOnly] = useState(false);
  const [keys, setKeys] = useState({});
  const [stats, setStats] = useState({});
  const [bulkBusy, setBulkBusy] = useState(false);
  const [keysLoaded, setKeysLoaded] = useState(false);

  async function load() {
    setItems(null);
    setKeysLoaded(false);
    try {
      const list = await listExamQuestions({ subject: subject || undefined, exam: exam || undefined, status: status || undefined });
      setItems(list);
      // Answer keys and answer statistics feed the quality checks.
      const ids = list.map((q) => q.id);
      Promise.all([getAnswerKeys(ids), getQuestionStats(ids)])
        .then(([k, st2]) => { setKeys(k); setStats(st2); setKeysLoaded(true); })
        .catch((e) => notify("Error", "Could not load answer keys for the quality check: " + e.message));
    } catch (e) {
      notify("Error", "Could not load questions: " + e.message + (/index/i.test(e.message) ? "\nThis filter combination needs a Firestore index; try one filter at a time." : ""));
      setItems([]);
    }
  }
  useEffect(() => { setTopic(""); load(); }, [subject, exam, status]);

  // Reads one changed question again instead of the whole list, which would
  // use up the free daily database reads during a long review.
  async function refresh(id) {
    try {
      const [q, k] = await Promise.all([getExamQuestion(id), getAnswerKeys([id])]);
      setKeys((old) => ({ ...old, ...k }));
      setItems((l) => (l || []).flatMap((x) => (x.id !== id ? [x] : q && (!status || q.status === status) ? [q] : [])));
    } catch (e) {
      notify("Error", e.message);
    }
  }

  // Quality issues per question. Duplicates are found among the loaded list.
  const issues = useMemo(() => {
    const firstWith = {};
    const out = {};
    (items || []).forEach((q) => {
      const k = statementKey(q);
      const dup = k && firstWith[k] && firstWith[k] !== q.id ? firstWith[k] : null;
      if (k && !firstWith[k]) firstWith[k] = q.id;
      out[q.id] = qualityIssues(q, { key: keysLoaded ? keys[q.id] || null : undefined, stats: stats[q.id], duplicateOf: dup });
    });
    return out;
  }, [items, keys, stats, keysLoaded]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items || []).filter((x) => (!q || x.statement?.toLowerCase().includes(q) || x.topic?.toLowerCase().includes(q)
      || x.chapter?.toLowerCase().includes(q) || x.id.toLowerCase().includes(q))
      && (!topic || x.topic === topic) && (!difficulty || x.difficulty === difficulty)
      && (!problemsOnly || (issues[x.id] || []).length > 0));
  }, [items, search, problemsOnly, issues, topic, difficulty]);

  const topics = useMemo(() => {
    const n = {};
    (items || []).forEach((q) => { if (q.topic) n[q.topic] = (n[q.topic] || 0) + 1; });
    return Object.keys(n).sort().map((t) => [t, `${t} (${n[t]})`]);
  }, [items]);

  const blocked = (q) => (issues[q.id] || []).filter((i) => i.level === "block");

  async function step(item, next) {
    if (next === "verified") {
      if (!keysLoaded) { notify("One moment", "The answer keys are still loading for the quality check."); return; }
      const b = blocked(item);
      if (b.length) { notify("Fix these before verifying", b.map((x) => "• " + x.text).join("\n")); return; }
      confirmAction(
        "Verify this question?",
        "Verify only after checking the statement, every option, the answer key and the explanation (and the source, for past papers). Your name is recorded.",
        () => apply(item, next),
        "Verify"
      );
      return;
    }
    if (next === "published" && !item.verifiedAt) { notify("Not verified", "Only verified questions can be published."); return; }
    apply(item, next);
  }

  async function apply(item, next) {
    try {
      await setExamQuestionsStatus([item], next);
      await refresh(item.id);
    } catch (e) {
      notify("Error", e.message);
    }
  }

  // Bulk steps act on the questions currently shown (after filters and search).
  function bulk(from, to) {
    const list = shown.filter((q) => q.status === from);
    const ok = to === "verified" ? list.filter((q) => blocked(q).length === 0) : list;
    const skipped = list.length - ok.length;
    if (!ok.length) { notify("Nothing to do", skipped ? `All ${skipped} have problems that block verification.` : "No questions shown are in that state."); return; }
    const verb = { review: "Send for review", verified: "Verify", published: "Publish" }[to];
    const warn = to === "verified"
      ? " Only do this if you have checked each one: your name is recorded as the verifier."
      : to === "published" ? " They will appear in MCQ practice and exams." : "";
    confirmAction(`${verb} ${ok.length} question(s)?`, (skipped ? `${skipped} with blocking problems are left out.` : "") + warn, async () => {
      setBulkBusy(true);
      try {
        await setExamQuestionsStatus(ok, to);
        await load();
      } catch (e) {
        notify("Error", e.message);
      } finally {
        setBulkBusy(false);
      }
    }, verb);
  }
  const count = (st2) => shown.filter((q) => q.status === st2).length;

  async function openEdit(item) {
    try {
      const key = await getAnswerKey(item.id);
      setForm({
        id: item.id,
        ...EMPTY,
        ...item,
        // An edit is checked again before it goes back to students.
        status: item.status === "draft" ? "draft" : "review",
        wasLive: item.status === "published",
        options: (item.options || []).map((o) => o.text),
        correct: key?.correct || "A",
        explanation: key?.explanation || "",
        image: item.image || "",
      });
    } catch (e) {
      notify("Error", e.message);
    }
  }

  function remove(item) {
    confirmAction("Delete question?", "The question and its answer key will be deleted. Results already given keep their copy.", async () => {
      await deleteExamQuestion(item.id);
      setItems((l) => l.filter((x) => x.id !== item.id));
    }, "Delete");
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <View style={[st.header, { paddingTop: insets.top + 14 }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/admin"))} accessibilityRole="button" accessibilityLabel="Back" style={webPress}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <Text style={st.headerTitle}>Question Bank{items ? ` (${items.length})` : ""}</Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <HeadBtn icon="cloud-upload-outline" label="Import" onPress={() => setImportOpen(true)} />
          <HeadBtn icon="add" label="Add" onPress={() => setForm({ ...EMPTY })} />
        </View>
      </View>

      <View style={st.filters}>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search text, topic, chapter or id" placeholderTextColor={Colors.textMuted} style={[st.input, { flex: 1, minWidth: 180 }]} accessibilityLabel="Search" />
        <Select label="Subject" value={subject} onChange={setSubject} options={[["", "All subjects"], ...Object.entries(SUBJECTS)]} />
        <Select label="Exam" value={exam} onChange={setExam} options={[["", "All exams"], ...EXAM_TAGS.map((t) => [t, t])]} />
        <Select label="Status" value={status} onChange={setStatus} options={[["", "Any status"], ...Object.entries(QUESTION_STATUSES)]} />
        <Select label="Topic" value={topic} onChange={setTopic} options={[["", "All topics"], ...topics]} />
        <Select label="Difficulty" value={difficulty} onChange={setDifficulty} options={[["", "Any difficulty"], ...DIFFICULTIES.map((d) => [d, d[0].toUpperCase() + d.slice(1)])]} />
        <Pressable onPress={() => setProblemsOnly((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: problemsOnly }} style={({ focused }) => [st.select, problemsOnly && { borderColor: Colors.warning }, webPress, focused && focusRing]}>
          <Ionicons name={problemsOnly ? "checkbox" : "square-outline"} size={15} color={problemsOnly ? Colors.warning : Colors.textSecondary} />
          <Text style={st.selectText}>Only questions with problems</Text>
        </Pressable>
      </View>
      {items && items.length > 0 && (
        <View style={[st.filters, { paddingVertical: 8 }]}>
          <Text style={st.small}>Shown: {shown.length}. Review steps for all shown:</Text>
          {count("draft") > 0 && <SmallBtn icon="send-outline" label={`Send ${count("draft")} draft(s) for review`} onPress={bulkBusy ? undefined : () => bulk("draft", "review")} />}
          {count("review") > 0 && <SmallBtn icon="shield-checkmark-outline" label={`Verify ${count("review")} under review`} onPress={bulkBusy ? undefined : () => bulk("review", "verified")} />}
          {count("verified") > 0 && <SmallBtn icon="eye-outline" label={`Publish ${count("verified")} verified`} onPress={bulkBusy ? undefined : () => bulk("verified", "published")} />}
          {bulkBusy && <ActivityIndicator color={Colors.primary} />}
        </View>
      )}

      <ScrollView contentContainerStyle={st.page}>
        <LegacyMcqPanel onMoved={load} />
        {!items ? <ActivityIndicator color={Colors.primary} /> : shown.length === 0 ? (
          <Text style={st.p}>No questions match. Use Add or Import, or load the FWF sample questions from Import.</Text>
        ) : shown.map((q) => (
          <View key={q.id} style={[st.panel, shadowSm]}>
            <View style={st.tags}>
              <Tag text={SUBJECTS[q.subject] || q.subject} />
              <Tag text={q.chapter} />
              <Tag text={q.topic} />
              <Tag text={q.difficulty} />
              <Tag text={(q.exams || []).join(", ")} />
              <Tag text={QUESTION_STATUSES[q.status] || q.status} color={STATUS_COLOR[q.status]} />
              <Tag text={SOURCE_TYPES[q.sourceType] || q.sourceType} color={q.sourceType === "sample" ? Colors.warning : undefined} />
              {q.usage === "exam" ? <Tag text="exams only" color={Colors.info} /> : null}
            </View>
            {(issues[q.id] || []).map((x) => (
              <Text key={x.text} style={[st.small, { color: x.level === "block" ? Colors.error : Colors.warning, marginTop: 2 }]}>
                {x.level === "block" ? "✕ " : "! "}{x.text}
              </Text>
            ))}
            <MathText style={st.q}>{q.statement}</MathText>
            <View style={[st.row, { gap: 14 }]}>
              {(q.options || []).map((o) => <MathText key={o.id} style={st.small}>{`${o.id}. ${o.text}`}</MathText>)}
            </View>
            {!!keys[q.id]?.explanation && (
              <View style={st.preview}>
                <MathText style={st.p}>{`Answer ${keys[q.id].correct}. ${keys[q.id].explanation}`}</MathText>
              </View>
            )}
            <QuestionMeta q={q} stats={stats[q.id]} keyLetter={keys[q.id]?.correct} />
            <View style={[st.row, { marginTop: 8 }]}>
              <SmallBtn icon="create-outline" label="Edit" onPress={() => openEdit(q)} />
              {(NEXT_STEPS[q.status] || NEXT_STEPS.draft).map(([to, label, icon]) => (
                <SmallBtn key={to} icon={icon} label={label} primary={to === "verified" || to === "published"} onPress={() => step(q, to)} />
              ))}
              {q.status !== "draft" && <SmallBtn icon="close-circle-outline" label="Reject" danger onPress={() => setRejecting(q)} />}
              <SmallBtn icon="trash-outline" label="Delete" danger onPress={() => remove(q)} />
            </View>
          </View>
        ))}
        {items && items.length >= 500 && <Text style={st.small}>Showing the first 500. Use the filters to narrow the list.</Text>}
      </ScrollView>

      {form && <QuestionForm form={form} setForm={setForm} onDone={() => { const id = form.id; setForm(null); if (id) refresh(id); else load(); }} />}
      {rejecting && <RejectPanel item={rejecting} onClose={() => setRejecting(null)} onDone={(id) => { setRejecting(null); refresh(id); }} />}
      {importOpen && <ImportPanel onClose={() => setImportOpen(false)} onDone={() => { setImportOpen(false); load(); }} />}
    </View>
  );
}

// Asks why a question is rejected, then sends it back to draft with that note.
function RejectPanel({ item, onClose, onDone }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    const r = reason.trim().slice(0, 300);
    if (r.length < 3) { notify("Reason needed", "Write what is wrong, so it can be fixed."); return; }
    setBusy(true);
    try {
      await rejectExamQuestion(item.id, r);
      onDone(item.id);
    } catch (e) {
      notify("Error", e.message);
      setBusy(false);
    }
  }
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <View style={st.backdrop}>
        <View style={[st.panel, { width: "100%", maxWidth: 460 }]}>
          <Text style={st.h3}>Reject this question?</Text>
          <Text style={[st.p, { marginTop: 4 }]}>It goes back to draft and cannot be verified until it is edited.{item.status === "published" ? " Students will no longer get it." : ""}</Text>
          <TextInput value={reason} onChangeText={setReason} multiline autoFocus placeholder="What is wrong with it?" placeholderTextColor={Colors.textMuted} style={[st.input, { minHeight: 70 }]} accessibilityLabel="Reason for rejecting" />
          <View style={[st.row, { marginTop: 10, justifyContent: "flex-end" }]}>
            <SmallBtn label="Cancel" onPress={onClose} />
            <SmallBtn label={busy ? "Saving…" : "Reject"} danger onPress={busy ? undefined : save} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Answer statistics and the last review step for one question.
function QuestionMeta({ q, stats, keyLetter }) {
  const last = (q.history || [])[(q.history || []).length - 1];
  const lines = [];
  if (q.verifiedBy) lines.push(`Verified by ${q.verifiedBy.name}${q.verifiedAt?.toDate ? " on " + q.verifiedAt.toDate().toLocaleDateString() : ""}`);
  else if (last) lines.push(`${last.action === "status" ? QUESTION_STATUSES[last.status] || last.status : last.action[0].toUpperCase() + last.action.slice(1)} by ${last.byName} on ${shortDate(last.at)}`);
  if (stats && stats.attempts) {
    const picks = LETTERS.filter((l) => stats.picks?.[l]).map((l) => `${l}${l === keyLetter ? "✓" : ""} ${stats.picks[l]}`).join(" · ");
    lines.push(`Answered ${stats.attempts} time(s), ${Math.round((100 * stats.correct) / stats.attempts)}% correct${picks ? " (" + picks + ")" : ""}`);
  }
  if (!lines.length) return null;
  return <Text style={st.small}>{lines.join("  ·  ")}</Text>;
}

// Moves the old MCQ bank (collection "mcqs", which held answers students could
// read) into this bank. Shown only while old MCQs still hold answers.
function LegacyMcqPanel({ onMoved }) {
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [done, setDone] = useState(null);

  useEffect(() => { countLegacyMcqs().then(setInfo).catch(() => setInfo(null)); }, []);

  async function run() {
    setBusy(true);
    try {
      const r = await migrateLegacyMcqs(setProgress);
      setDone(r);
      setInfo(await countLegacyMcqs());
      onMoved();
    } catch (e) {
      notify("Move stopped", e.message + " Questions moved so far are safe; run it again to continue.");
    } finally {
      setBusy(false);
    }
  }

  if (!info || (info.waiting === 0 && !done)) return null;
  return (
    <View style={[st.panel, shadowSm, { borderLeftWidth: 4, borderLeftColor: done && info.waiting === 0 ? Colors.success : Colors.warning }]}>
      <Text style={st.q}>Old MCQ bank</Text>
      {info.waiting > 0 ? (
        <>
          <Text style={st.p}>
            {info.waiting} of {info.total} MCQs in the old bank still store their answers where students could read them.
            Moving them copies each question here (same id, so bookmarks keep working), stores the answer separately,
            and removes the answer and explanation from the old copy. They all arrive as drafts,
            so students cannot see them until you verify and publish them.
          </Text>
          <SmallBtn icon="swap-horizontal-outline" label={busy ? "Moving…" : "Move them into the question bank"} primary onPress={busy ? undefined : run} />
          {busy && progress ? <Text style={st.small}>Checked {progress.checked}, moved {progress.moved}…</Text> : null}
        </>
      ) : null}
      {done ? (
        <View style={{ marginTop: 8 }}>
          <Text style={st.p}>
            Moved {done.moved} as drafts. {done.flagged} have a subject to correct. {done.alreadyMoved} were already moved. {done.skipped.length} could not be moved.
          </Text>
          {done.skipped.slice(0, 20).map((x) => <Text key={x.id} style={st.small}>• {x.preview || x.id}: {x.reason}</Text>)}
        </View>
      ) : null}
    </View>
  );
}

function QuestionForm({ form, setForm, onDone }) {
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const letters = LETTERS.slice(0, form.options.length);

  async function save() {
    const { question, errors } = normaliseQuestion(form);
    if (errors.length) { notify("Please fix", errors.join("\n")); return; }
    setSaving(true);
    try {
      delete question.id;
      await saveExamQuestion(question, form.id);
      onDone();
    } catch (e) {
      notify("Error", e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={() => setForm(null)}>
      <View style={{ flex: 1, backgroundColor: Colors.background, paddingTop: insets.top }}>
        <View style={st.modalHead}>
          <Text style={st.h3}>{form.id ? "Edit question" : "Add question"}</Text>
          <View style={st.row}>
            <SmallBtn label="Cancel" onPress={() => setForm(null)} />
            <SmallBtn label={saving ? "Saving…" : "Save"} primary onPress={save} />
          </View>
        </View>
        <ScrollView contentContainerStyle={st.page}>
          <Text style={st.label}>Question (use $...$ for maths)</Text>
          <TextInput value={form.statement} onChangeText={(v) => set("statement", v)} multiline style={[st.input, { minHeight: 90 }]} accessibilityLabel="Question statement" />
          {!!form.statement && <View style={st.preview}><Text style={st.small}>Preview</Text><MathText style={st.q}>{form.statement}</MathText></View>}

          <Text style={st.label}>Options (tap a letter to mark the correct answer)</Text>
          {form.options.map((o, i) => (
            <View key={i} style={[st.row, { marginBottom: 6, flexWrap: "nowrap" }]}>
              <Pressable
                onPress={() => set("correct", letters[i])}
                accessibilityRole="radio"
                accessibilityState={{ checked: form.correct === letters[i] }}
                accessibilityLabel={`Option ${letters[i]} is correct`}
                style={({ focused }) => [st.letter, form.correct === letters[i] && st.letterOn, webPress, focused && focusRing]}
              >
                <Text style={[st.letterText, form.correct === letters[i] && { color: "#FFFFFF" }]}>{letters[i]}</Text>
              </Pressable>
              <TextInput value={o} onChangeText={(v) => set("options", form.options.map((x, j) => (j === i ? v : x)))} style={[st.input, { flex: 1, marginTop: 0 }]} accessibilityLabel={`Option ${letters[i]}`} />
              {form.options.length > 2 && (
                <Pressable onPress={() => set("options", form.options.filter((_, j) => j !== i))} accessibilityRole="button" accessibilityLabel={`Remove option ${letters[i]}`} style={webPress}>
                  <Ionicons name="close-circle-outline" size={22} color={Colors.textMuted} />
                </Pressable>
              )}
            </View>
          ))}
          {form.options.length < 6 && <SmallBtn icon="add" label="Add option" onPress={() => set("options", [...form.options, ""])} />}

          <Text style={st.label}>Explanation (shown after the exam is submitted, or after answering in practice)</Text>
          <TextInput value={form.explanation} onChangeText={(v) => set("explanation", v)} multiline style={[st.input, { minHeight: 60 }]} accessibilityLabel="Explanation" />

          <Text style={st.label}>Subject</Text>
          <Chips options={Object.entries(SUBJECTS)} value={[form.subject]} onToggle={(k) => set("subject", k)} />
          <Text style={st.label}>Chapter</Text>
          <TextInput value={form.chapter || ""} onChangeText={(v) => set("chapter", v)} style={st.input} accessibilityLabel="Chapter" />
          <Text style={st.label}>Topic</Text>
          <TextInput value={form.topic} onChangeText={(v) => set("topic", v)} style={st.input} accessibilityLabel="Topic" />
          <Text style={st.label}>Difficulty</Text>
          <Chips options={DIFFICULTIES.map((d) => [d, d])} value={[form.difficulty]} onToggle={(k) => set("difficulty", k)} />
          <Text style={st.label}>Exams (ALL = every exam)</Text>
          <Chips
            options={EXAM_TAGS.map((t) => [t, t])}
            value={form.exams}
            onToggle={(t) => {
              const has = form.exams.includes(t);
              let next = has ? form.exams.filter((x) => x !== t) : [...form.exams.filter((x) => t === "ALL" ? false : x !== "ALL"), t];
              if (!next.length) next = ["ALL"];
              set("exams", next);
            }}
          />
          <Text style={st.label}>Image link (optional, https)</Text>
          <TextInput value={form.image || ""} onChangeText={(v) => set("image", v)} autoCapitalize="none" style={st.input} accessibilityLabel="Image link" />
          <Text style={st.label}>Source type</Text>
          <Chips options={Object.entries(SOURCE_TYPES)} value={[form.sourceType]} onToggle={(k) => set("sourceType", k)} />
          <Text style={st.label}>Source / reference {form.sourceType === "past-paper" ? "(required: exam and year)" : ""}</Text>
          <TextInput value={form.source} onChangeText={(v) => set("source", v)} style={st.input} accessibilityLabel="Source" />
          <Text style={st.label}>Status</Text>
          <Chips options={[["draft", "Draft"], ["review", "Under review"]]} value={[form.status]} onToggle={(k) => set("status", k)} />
          <Text style={st.small}>
            {form.wasLive
              ? "This question is published. Saving takes it out of practice and exams until it is verified and published again."
              : "Verify and publish from the question list after saving."}
          </Text>
          <Text style={st.label}>Use in</Text>
          <Chips options={[["both", "MCQ practice and exams"], ["exam", "Exams only (answer never shown in practice)"]]} value={[form.usage || "both"]} onToggle={(k) => set("usage", k)} />
        </ScrollView>
      </View>
    </Modal>
  );
}

function ImportPanel({ onClose, onDone }) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState(null);
  const [progress, setProgress] = useState(null);

  const check = (t = text) => setParsed(parseImport(t));

  async function run(list) {
    setProgress(0);
    try {
      const n = await importExamQuestions(list, setProgress);
      notify("Imported", `${n} question(s) saved.`);
      onDone();
    } catch (e) {
      notify("Import failed", e.message);
      setProgress(null);
    }
  }

  function loadSamples() {
    confirmAction(
      "Load FWF sample questions?",
      `${SAMPLE_QUESTIONS.length} sample questions will be added under review, tagged "FWF sample". Verify and publish them from the list to use them. They are for testing and are labelled as not official. Loading twice adds duplicates.`,
      () => {
        const list = SAMPLE_QUESTIONS.map((q) => normaliseQuestion(q).question);
        return run(list);
      },
      "Load samples"
    );
  }

  function pickFile() {
    if (Platform.OS !== "web") return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,.csv,application/json,text/csv";
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { notify("File too large", "Import at most 5 MB at a time."); return; }
      f.text().then((t) => { setText(t); check(t); });
    };
    input.click();
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: Colors.background, paddingTop: insets.top }}>
        <View style={st.modalHead}>
          <Text style={st.h3}>Import questions</Text>
          <SmallBtn label="Close" onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={st.page}>
          <Text style={st.p}>
            Imported questions arrive as drafts or under review; verify and publish them from the list.
            Paste a JSON array or CSV. CSV header: {CSV_HEADER}. Put several exam tags in one cell separated by | (for example NET|ECAT).
            The correct answer is an option letter. Full format notes are at the top of utils/examQuestions.js.
          </Text>
          <View style={[st.row, { marginTop: 10 }]}>
            <SmallBtn icon="code-slash-outline" label="JSON example" onPress={() => { setText(JSON_EXAMPLE); check(JSON_EXAMPLE); }} />
            <SmallBtn icon="grid-outline" label="CSV header" onPress={() => setText(CSV_HEADER + "\n")} />
            {Platform.OS === "web" && <SmallBtn icon="document-attach-outline" label="Choose file" onPress={pickFile} />}
            <SmallBtn icon="flask-outline" label={`Load FWF sample questions (${SAMPLE_QUESTIONS.length})`} onPress={loadSamples} />
          </View>
          <TextInput
            value={text}
            onChangeText={(t) => { setText(t); setParsed(null); }}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            style={[st.input, st.code]}
            accessibilityLabel="Questions to import"
          />
          <View style={st.row}>
            <SmallBtn icon="checkmark-done-outline" label="Check" onPress={() => check()} />
            {parsed?.valid?.length > 0 && progress == null && (
              <SmallBtn primary icon="cloud-upload-outline" label={`Import ${parsed.valid.length} valid question(s)`} onPress={() => run(parsed.valid)} />
            )}
            {progress != null && <Text style={st.p}>Saving… {progress}</Text>}
          </View>
          {parsed?.error && <Text style={[st.p, { color: Colors.error, marginTop: 10 }]}>{parsed.error}</Text>}
          {parsed && !parsed.error && (
            <View style={{ marginTop: 12 }}>
              <Text style={st.h3}>{parsed.valid.length} valid, {parsed.invalid.length} with problems</Text>
              {parsed.invalid.slice(0, 50).map((x) => (
                <Text key={x.index} style={[st.small, { color: Colors.error }]}>
                  #{x.index} "{x.preview}": {x.errors.join("; ")}
                </Text>
              ))}
              {parsed.invalid.length > 0 && <Text style={st.small}>Only the valid ones are imported. Fix the others and import them again.</Text>}
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

function Select({ label, value, onChange, options }) {
  const [open, setOpen] = useState(false);
  const current = options.find(([k]) => k === value)?.[1] || label;
  return (
    <View>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${current}`} style={({ focused }) => [st.select, webPress, focused && focusRing]}>
        <Text style={st.selectText} numberOfLines={1}>{current}</Text>
        <Ionicons name="chevron-down" size={14} color={Colors.textSecondary} />
      </Pressable>
      <Modal visible={open} transparent animationType="none" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)}>
          <View style={st.menu}>
            <ScrollView style={{ maxHeight: 420 }}>
              {options.map(([k, l]) => (
                <Pressable key={k || "all"} onPress={() => { onChange(k); setOpen(false); }} style={({ hovered }) => [st.menuItem, hovered && { backgroundColor: Colors.hover }, webPress]}>
                  <Text style={[st.p, k === value && { color: Colors.orangeText, fontFamily: Fonts.semiBold }]}>{l}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

function Chips({ options, value, onToggle }) {
  return (
    <View style={[st.row, { gap: 6 }]}>
      {options.map(([k, l]) => {
        const on = value.includes(k);
        return (
          <Pressable key={k} onPress={() => onToggle(k)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={({ focused }) => [st.chip, on && st.chipOn, webPress, focused && focusRing]}>
            <Text style={[st.chipText, on && { color: "#FFFFFF" }]}>{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Tag({ text, color }) {
  if (!text) return null;
  return <Text style={[st.tag, color && { color, borderColor: color }]}>{text}</Text>;
}

function HeadBtn({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ focused }) => [st.headBtn, webPress, focused && focusRing]}>
      <Ionicons name={icon} size={18} color="#FFFFFF" />
      <Text style={st.headBtnText}>{label}</Text>
    </Pressable>
  );
}

function SmallBtn({ label, icon, onPress, primary, danger }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ focused, hovered }) => [st.sbtn, primary && st.sbtnPrimary, hovered && { opacity: 0.85 }, webPress, focused && focusRing]}>
      {!!icon && <Ionicons name={icon} size={15} color={primary ? "#FFFFFF" : danger ? Colors.error : Colors.primary} />}
      <Text style={[st.sbtnText, primary && { color: "#FFFFFF" }, danger && { color: Colors.error }]}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: Colors.primaryDark, paddingHorizontal: 16, paddingBottom: 14 },
  headerTitle: { flex: 1, color: "#FFFFFF", fontSize: 19, fontFamily: Fonts.headingBold },
  headBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  headBtnText: { fontFamily: Fonts.semiBold, fontSize: 13, color: "#FFFFFF" },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 12, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border, alignItems: "center" },
  page: { padding: 16, paddingBottom: 40, maxWidth: 1000, width: "100%", alignSelf: "center" },
  panel: { backgroundColor: Colors.surface, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 14, marginBottom: 10 },
  p: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  small: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textMuted, marginTop: 4 },
  h3: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary },
  q: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22, color: Colors.textPrimary, marginTop: 6 },
  label: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary, marginTop: 16, marginBottom: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  tags: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  tag: { fontFamily: Fonts.medium, fontSize: 11, color: Colors.textSecondary, borderWidth: 1, borderColor: Colors.border, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontFamily: Fonts.regular, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.surface, marginTop: 4, textAlignVertical: "top" },
  code: { minHeight: 260, marginVertical: 12, fontFamily: Platform.OS === "web" ? "ui-monospace, Menlo, Consolas, monospace" : undefined, fontSize: 12 },
  preview: { marginTop: 8, padding: 10, borderRadius: 8, backgroundColor: Colors.tint },
  letter: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  letterOn: { backgroundColor: Colors.success, borderColor: Colors.success },
  letterText: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.textPrimary },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textPrimary, textTransform: "none" },
  select: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: Colors.surface, maxWidth: 220 },
  selectText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.3)", alignItems: "center", justifyContent: "center", padding: 20 },
  menu: { width: 300, backgroundColor: Colors.surface, borderRadius: 12, paddingVertical: 6 },
  menuItem: { paddingHorizontal: 14, paddingVertical: 10 },
  sbtn: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: Colors.surface },
  sbtnPrimary: { backgroundColor: Colors.action, borderColor: Colors.action },
  sbtnText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.primary },
  modalHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.surface },
});
