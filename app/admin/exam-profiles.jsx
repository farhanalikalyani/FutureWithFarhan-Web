// Admin: exam profiles (patterns, timing, marking, navigation) for the Exam Simulator.
import { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, Switch, ActivityIndicator, Modal, StyleSheet, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  getExamProfiles, installDefaultProfiles, setExamProfileEnabled, getProfileDrafts, saveProfileDraft,
  setProfileDraftStatus, discardProfileDraft, publishProfileDraft,
} from "../../firebase/exam";
import { DEFAULT_PROFILES, SUBJECTS, variantTotals } from "../../constants/examProfiles";
import {
  validateProfile, profileReviewIssues, profileChanges, PROFILE_STATUSES, FACT_STATUSES, LIVE_ONLY_FIELDS,
} from "../../utils/examProfileValidate";
import { notify, confirmAction } from "../../utils/notify";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress, shadowSm } from "../../components/ui/Cards";

const clone = (o) => JSON.parse(JSON.stringify(o));

export default function AdminExamProfiles() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [profiles, setProfiles] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState(null); // { profile, previous }
  const [json, setJson] = useState(null); // { text, previous }
  const [verifying, setVerifying] = useState(null);

  async function load() {
    try {
      const [list, d] = await Promise.all([getExamProfiles({ includeDisabled: true }), getProfileDrafts()]);
      setProfiles(list);
      setDrafts(d);
    } catch (e) {
      notify("Error", "Could not load profiles: " + e.message);
      setProfiles([]);
    }
  }
  useEffect(() => { load(); }, []);

  const missing = DEFAULT_PROFILES.filter((d) => !(profiles || []).some((p) => p.id === d.id));
  // Live profiles, plus brand-new profiles that exist only as a revision.
  const ids = [...(profiles || []).map((p) => p.id), ...Object.keys(drafts).filter((id) => !(profiles || []).some((p) => p.id === id))];

  async function install() {
    setBusy(true);
    try {
      const n = await installDefaultProfiles();
      notify("Done", n ? `Installed ${n} profile(s).` : "All default profiles are already installed.");
      await load();
    } catch (e) {
      notify("Error", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function run(fn, done) {
    setBusy(true);
    try {
      await fn();
      if (done) notify("Done", done);
      await load();
    } catch (e) {
      notify("Error", e.message);
    } finally {
      setBusy(false);
    }
  }

  function resetToDefault(id) {
    const def = DEFAULT_PROFILES.find((d) => d.id === id);
    confirmAction("Start a revision from the FWF defaults?", "A revision with the values shipped with the app is created for review. The live profile does not change until it is verified and published.", () =>
      run(() => saveProfileDraft(def, drafts[id] || profiles.find((p) => p.id === id))), "Create revision");
  }

  async function toggleEnabled(p) {
    setProfiles((list) => list.map((x) => (x.id === p.id ? { ...x, enabled: !p.enabled } : x)));
    try {
      await setExamProfileEnabled(p.id, !p.enabled);
    } catch (e) {
      notify("Error", e.message);
      load();
    }
  }

  async function saveRevision(profile, previous) {
    const problems = validateProfile(profile);
    if (problems.length) {
      notify("Please fix these first", problems.slice(0, 8).join("\n"));
      return;
    }
    setBusy(true);
    try {
      await saveProfileDraft(profile, previous);
      setDraft(null);
      setJson(null);
      await load();
    } catch (e) {
      notify("Error", e.message);
    } finally {
      setBusy(false);
    }
  }

  function step(rev, to) {
    if (to === "verified") {
      const b = profileReviewIssues(rev).filter((i) => i.level === "block");
      if (b.length) { notify("Fix these before verifying", b.map((x) => "• " + x.text).join("\n")); return; }
      setVerifying(rev);
      return;
    }
    if (to === "published") {
      confirmAction("Publish this revision?", "It replaces the live profile for new attempts. Attempts already running keep the rules they started with.", () =>
        run(() => publishProfileDraft(rev.id), "Published."), "Publish");
      return;
    }
    run(() => setProfileDraftStatus(rev.id, to));
  }

  function discard(rev) {
    confirmAction("Discard this revision?", "The changes in it are deleted. The live profile is not affected.", () => run(() => discardProfileDraft(rev.id)), "Discard");
  }

  const editJson = (source, previous) => setJson({ text: JSON.stringify(stripLive(source), null, 2), previous });

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <View style={[st.header, { paddingTop: insets.top + 14 }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/admin"))} accessibilityRole="button" accessibilityLabel="Back" style={webPress}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <Text style={[st.headerTitle, { flex: 1 }]}>Exam Profiles</Text>
        <SmallBtn label="New or import" icon="add" onPress={() => editJson({ ...NEW_PROFILE_TEMPLATE }, null)} />
      </View>
      <ScrollView contentContainerStyle={st.page}>
        <Text style={st.p}>
          Each profile is one exam's pattern: papers, sections, question counts, timing, marking, navigation, the rules shown to
          students and their official sources. Changes are made in a revision that goes Draft → Under review → Verified → Published;
          students keep using the live profile until a verified revision is published. Attempts already running keep the rules they started with.
        </Text>
        {missing.length > 0 && (
          <View style={[st.panel, shadowSm, { borderColor: Colors.orange }]}>
            <Text style={st.h3}>{missing.length} default profile(s) not installed</Text>
            <Text style={st.p}>{missing.map((m) => m.shortName).join(", ")}</Text>
            <Pressable onPress={install} disabled={busy} style={({ focused }) => [st.btn, { marginTop: 10 }, webPress, focused && focusRing]} accessibilityRole="button">
              <Text style={st.btnText}>{busy ? "Installing…" : "Install default profiles"}</Text>
            </Pressable>
          </View>
        )}
        {!profiles ? <ActivityIndicator color={Colors.primary} style={{ marginTop: 20 }} /> : ids.map((id) => {
          const p = profiles.find((x) => x.id === id);
          const rev = drafts[id];
          return (
            <View key={id} style={[st.panel, shadowSm]}>
              {p ? (
                <View style={st.row}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={st.h3}>{p.name}</Text>
                    <Text style={st.p}>{summary(p)}</Text>
                    <Text style={st.small}>
                      {p.revision ? `Live revision ${p.revision}, published by ${p.publishedBy?.name || "-"}` : "Live: installed FWF defaults (no reviewed revision yet)"}
                      {p.verifiedBy ? ` · verified by ${p.verifiedBy.name} on ${shortDate(p.verifiedAt)}` : ""}
                      {p.lastChecked ? ` · rules last checked ${p.lastChecked}` : ""}
                    </Text>
                  </View>
                  <View style={{ alignItems: "center" }}>
                    <Switch value={!!p.enabled} onValueChange={() => toggleEnabled(p)} accessibilityLabel={`${p.name} enabled`} />
                    <Text style={st.small}>{p.enabled ? "Enabled" : "Disabled"}</Text>
                  </View>
                </View>
              ) : (
                <Text style={st.h3}>{rev.name} <Text style={st.small}>(new profile, not live yet)</Text></Text>
              )}

              {rev ? (
                <Revision rev={rev} live={p} busy={busy}
                  onEdit={() => setDraft({ profile: clone(stripLive(rev)), previous: rev })}
                  onJson={() => editJson(rev, rev)}
                  onStep={(to) => step(rev, to)}
                  onDiscard={() => discard(rev)}
                />
              ) : (
                <View style={[st.row, { marginTop: 10, gap: 8 }]}>
                  <SmallBtn label="Edit (new revision)" icon="create-outline" onPress={() => setDraft({ profile: clone(stripLive(p)), previous: p })} />
                  <SmallBtn label="Edit as JSON" icon="code-slash-outline" onPress={() => editJson(p, p)} />
                  {DEFAULT_PROFILES.some((d) => d.id === id) && <SmallBtn label="Revision from defaults" icon="refresh" onPress={() => resetToDefault(id)} />}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      {draft && (
        <Editor
          draft={draft.profile}
          setDraft={(fn) => setDraft((d) => ({ ...d, profile: typeof fn === "function" ? fn(d.profile) : fn }))}
          onSave={() => saveRevision(draft.profile, draft.previous)}
          onClose={() => setDraft(null)}
          busy={busy}
        />
      )}

      {verifying && (
        <VerifyDialog
          rev={verifying}
          busy={busy}
          onClose={() => setVerifying(null)}
          onVerify={(note) => run(() => setProfileDraftStatus(verifying.id, "verified", note), "Verified. Publish it when you are ready.").then(() => setVerifying(null))}
        />
      )}

      <Modal visible={json != null} animationType="slide" onRequestClose={() => setJson(null)}>
        <View style={{ flex: 1, backgroundColor: Colors.background, paddingTop: insets.top }}>
          <View style={st.modalHead}>
            <Text style={st.h3}>Profile JSON (saved as a revision for review)</Text>
            <View style={st.row}>
              <SmallBtn label="Cancel" onPress={() => setJson(null)} />
              <SmallBtn label={busy ? "Saving…" : "Save revision"} primary onPress={() => {
                let parsed;
                try { parsed = JSON.parse(json.text); } catch (e) { notify("Invalid JSON", e.message); return; }
                const sameId = json.previous && parsed.id === json.previous.id;
                const existing = drafts[parsed.id] || profiles.find((x) => x.id === parsed.id);
                saveRevision(parsed, sameId ? json.previous : existing || null);
              }} />
            </View>
          </View>
          <TextInput
            value={json?.text || ""}
            onChangeText={(t) => setJson((j) => ({ ...j, text: t }))}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            style={st.code}
            accessibilityLabel="Profile JSON"
          />
        </View>
      </Modal>
    </View>
  );
}

const shortDate = (v) => {
  const d = v && v.toDate ? v.toDate() : v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString() : "-";
};

function stripLive(p) {
  const out = { ...p };
  LIVE_ONLY_FIELDS.forEach((k) => { delete out[k]; });
  return out;
}

function summary(p) {
  return `${p.id} · layout ${p.layout} · ${p.navigation?.mode} navigation · ${p.marksPerQuestion} mark(s)${p.negativeMarks ? `, −${p.negativeMarks}×` : ", no negative"} · ` +
    `${p.variants?.length || 0} paper(s): ${(p.variants || []).map((v) => `${v.name} (${variantTotals(v).questions}Q/${v.durationMinutes}m${v.enabled === false ? ", off" : ""})`).join("; ")}`;
}

// Starting point for a new profile (or paste an exported one over it).
const NEW_PROFILE_TEMPLATE = (() => {
  const base = clone(DEFAULT_PROFILES.find((d) => d.id === "css-practice") || DEFAULT_PROFILES[0]);
  return { ...base, id: "new-profile", name: "New exam profile", shortName: "New", enabled: false, order: 99, facts: [], sources: [] };
})();

const REV_STEPS = {
  draft: [["review", "Send for review", "send-outline"]],
  review: [["verified", "Verify", "shield-checkmark-outline"], ["draft", "Back to draft", "arrow-undo-outline"]],
  verified: [["published", "Publish", "rocket-outline"], ["review", "Back to review", "arrow-undo-outline"]],
};

function Revision({ rev, live, busy, onEdit, onJson, onStep, onDiscard }) {
  const [all, setAll] = useState(false);
  const status = rev.workflow?.status || "draft";
  const changes = profileChanges(live ? stripLive(live) : {}, stripLive(rev));
  const issues = profileReviewIssues(rev);
  const last = (rev.workflow?.history || []).slice(-1)[0];
  return (
    <View style={st.revision}>
      <Text style={st.h3}>
        Revision in progress: <Text style={{ color: status === "verified" ? Colors.info : status === "review" ? Colors.warning : Colors.textMuted }}>{PROFILE_STATUSES[status]}</Text>
      </Text>
      {last && <Text style={st.small}>Last step: {last.action === "status" ? PROFILE_STATUSES[last.status] : last.action} by {last.byName} on {shortDate(last.at)}{last.note ? ` · "${last.note}"` : ""}</Text>}
      {status === "verified" && rev.workflow?.verifiedBy && <Text style={st.small}>Verified by {rev.workflow.verifiedBy.name}: {rev.workflow.verifyNote}</Text>}
      <Text style={[st.p, { marginTop: 8, fontFamily: Fonts.semiBold }]}>{live ? `Changes from the live profile (${changes.length}${changes.length >= 60 ? "+" : ""})` : "New profile"}</Text>
      {live && !changes.length && <Text style={st.small}>No changes yet.</Text>}
      {live && (all ? changes : changes.slice(0, 8)).map((c) => <Text key={c} style={st.mono}>{c}</Text>)}
      {live && changes.length > 8 && <SmallBtn label={all ? "Show fewer" : `Show all ${changes.length}`} onPress={() => setAll((v) => !v)} />}
      {issues.length > 0 && <Text style={[st.p, { marginTop: 8, fontFamily: Fonts.semiBold }]}>Review checks</Text>}
      {issues.map((x) => (
        <Text key={x.text} style={[st.small, { color: x.level === "block" ? Colors.error : Colors.warning }]}>{x.level === "block" ? "✕ " : "! "}{x.text}</Text>
      ))}
      <View style={[st.row, { marginTop: 10, gap: 8 }]}>
        <SmallBtn label="Edit" icon="create-outline" onPress={busy ? undefined : onEdit} />
        <SmallBtn label="Edit as JSON" icon="code-slash-outline" onPress={busy ? undefined : onJson} />
        {(REV_STEPS[status] || []).map(([to, label, icon]) => (
          <SmallBtn key={to} label={label} icon={icon} primary={to !== "draft" && to !== "review" || status === "draft"} onPress={busy ? undefined : () => onStep(to)} />
        ))}
        <SmallBtn label="Discard" icon="trash-outline" onPress={busy ? undefined : onDiscard} />
      </View>
    </View>
  );
}

function VerifyDialog({ rev, busy, onClose, onVerify }) {
  const [note, setNote] = useState("");
  const [checked, setChecked] = useState(false);
  const verified = (rev.facts || []).filter((f) => f.status === "verified");
  const ready = checked && note.trim().length >= 10;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={st.backdrop}>
        <View style={[st.panel, { maxWidth: 560, width: "100%" }]}>
          <Text style={st.h3}>Verify {rev.shortName || rev.name}</Text>
          <Text style={st.p}>
            Check each rule marked "verified" against its official source, and the timing, question counts and marking of every paper.
            {verified.length ? ` Rules marked verified: ${verified.map((f) => f.label).join(", ")}.` : " No rule is marked verified."}
          </Text>
          <Text style={[st.small, { marginTop: 10 }]}>What did you check? (saved with your name)</Text>
          <TextInput value={note} onChangeText={setNote} multiline placeholder="For example: checked NUST FAQ and weightings page on 12 Dec 2026" placeholderTextColor={Colors.textMuted} style={[st.input, { minHeight: 60 }]} accessibilityLabel="Verification note" />
          <Pressable onPress={() => setChecked((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked }} style={[st.row, { marginTop: 10 }, webPress]}>
            <Ionicons name={checked ? "checkbox" : "square-outline"} size={20} color={Colors.primary} />
            <Text style={[st.p, { flex: 1 }]}>I checked these rules against the official sources listed in the profile.</Text>
          </Pressable>
          <View style={[st.row, { marginTop: 14, justifyContent: "flex-end" }]}>
            <SmallBtn label="Cancel" onPress={onClose} />
            <SmallBtn label={busy ? "Saving…" : "Verify"} primary onPress={ready && !busy ? () => onVerify(note.trim()) : () => notify("Not yet", "Write at least a short note and tick the box.")} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Editor({ draft, setDraft, onSave, onClose, busy }) {
  const insets = useSafeAreaInsets();
  const set = (fn) => setDraft((d) => { const n = clone(d); fn(n); return n; });
  const sectional = draft.navigation?.mode === "sectional";
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: Colors.background, paddingTop: insets.top }}>
        <View style={st.modalHead}>
          <Text style={st.h3} numberOfLines={1}>Edit {draft.shortName || draft.name}</Text>
          <View style={st.row}>
            <SmallBtn label="Cancel" onPress={onClose} />
            <SmallBtn label={busy ? "Saving…" : "Save"} primary onPress={onSave} />
          </View>
        </View>
        <ScrollView contentContainerStyle={st.page}>
          <Field label="Name" value={draft.name} onChange={(v) => set((d) => { d.name = v; })} />
          <Field label="Short name" value={draft.shortName} onChange={(v) => set((d) => { d.shortName = v; })} />
          <View style={st.grid}>
            <Field label="Marks per question" num value={draft.marksPerQuestion} onChange={(v) => set((d) => { d.marksPerQuestion = v; })} />
            <Field label="Negative marking (fraction of marks)" num value={draft.negativeMarks} onChange={(v) => set((d) => { d.negativeMarks = v; })} />
          </View>
          <Toggle label="Official marking is verified" value={!!draft.scoringVerified} onChange={(v) => set((d) => { d.scoringVerified = v; })} hint="Turn on only if both marks per question and the negative-marking rule are published officially." />
          <Toggle label="Mark for review" value={draft.navigation?.allowReview !== false} onChange={(v) => set((d) => { d.navigation.allowReview = v; })} />
          <Toggle label="Shuffle question order" value={draft.shuffleQuestions !== false} onChange={(v) => set((d) => { d.shuffleQuestions = v; })} />
          <Toggle label="Shuffle answer options" value={!!draft.shuffleOptions} onChange={(v) => set((d) => { d.shuffleOptions = v; })} />

          {draft.variants.map((v, vi) => (
            <View key={v.id} style={[st.panel, shadowSm]}>
              <View style={st.row}>
                <Text style={[st.h3, { flex: 1 }]}>{v.name}</Text>
                <Switch value={v.enabled !== false} onValueChange={(on) => set((d) => { d.variants[vi].enabled = on; })} accessibilityLabel={`${v.name} enabled`} />
              </View>
              <Field label="Paper name" value={v.name} onChange={(x) => set((d) => { d.variants[vi].name = x; })} />
              <Field label="Duration (minutes)" num value={v.durationMinutes} onChange={(x) => set((d) => { d.variants[vi].durationMinutes = x; })} />
              <Text style={st.small}>Sections: questions{sectional ? ", minutes" : ""}, marks override (blank = profile default)</Text>
              {v.sections.map((s, si) => (
                <View key={s.id + si} style={st.secRow}>
                  <Text style={[st.p, { flex: 2, minWidth: 140 }]}>{s.name}{"\n"}<Text style={st.small}>{s.subjects.map((k) => SUBJECTS[k] || k).join(", ")}</Text></Text>
                  <Field compact label="Q" num value={s.count} onChange={(x) => set((d) => { d.variants[vi].sections[si].count = Math.round(x); })} />
                  {sectional && <Field compact label="Min" num value={s.minutes} onChange={(x) => set((d) => { d.variants[vi].sections[si].minutes = x; })} />}
                  <Field compact label="Marks" num value={s.marks ?? ""} onChange={(x) => set((d) => { if (x === "" || x == null) delete d.variants[vi].sections[si].marks; else d.variants[vi].sections[si].marks = x; })} />
                </View>
              ))}
              <Text style={st.small}>Total: {variantTotals(v).questions} questions{sectional ? `, ${v.sections.reduce((n, s) => n + (Number(s.minutes) || 0), 0)} minutes across sections` : ""}</Text>
            </View>
          ))}
          <View style={[st.panel, shadowSm]}>
            <Text style={st.h3}>Rules shown to students</Text>
            <Text style={st.small}>
              Verified = stated on an official source listed below. Derived = worked out from a verified figure. Unverified = an FWF default.
            </Text>
            {(draft.facts || []).map((f, fi) => (
              <View key={fi} style={[st.secRow, { alignItems: "flex-start" }]}>
                <View style={{ flex: 1, minWidth: 140 }}><Field label="Rule" value={f.label} onChange={(x) => set((d) => { d.facts[fi].label = x; })} /></View>
                <View style={{ flex: 2, minWidth: 200 }}><Field label="Value" value={f.value} onChange={(x) => set((d) => { d.facts[fi].value = x; })} /></View>
                <View style={{ marginTop: 10 }}>
                  <Text style={st.small}>Status</Text>
                  <View style={[st.row, { gap: 4, marginTop: 4 }]}>
                    {FACT_STATUSES.map((k) => (
                      <Pressable key={k} onPress={() => set((d) => { d.facts[fi].status = k; })} accessibilityRole="radio" accessibilityState={{ selected: f.status === k }}
                        style={[st.chip, f.status === k && { backgroundColor: Colors.primary, borderColor: Colors.primary }, webPress]}>
                        <Text style={[st.small, { marginTop: 0 }, f.status === k && { color: "#FFFFFF" }]}>{k}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
                {(draft.sources || []).length > 0 && (
                  <View style={{ marginTop: 10 }}>
                    <Text style={st.small}>Source</Text>
                    <View style={[st.row, { gap: 4, marginTop: 4 }]}>
                      {["-", ...(draft.sources || []).map((_, i) => String(i + 1))].map((k, i) => {
                        const on = i === 0 ? f.source == null : f.source === i - 1;
                        return (
                          <Pressable key={k} onPress={() => set((d) => { if (i === 0) delete d.facts[fi].source; else d.facts[fi].source = i - 1; })} accessibilityRole="radio" accessibilityState={{ selected: on }}
                            style={[st.chip, on && { backgroundColor: Colors.primary, borderColor: Colors.primary }, webPress]}>
                            <Text style={[st.small, { marginTop: 0 }, on && { color: "#FFFFFF" }]}>{k}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                )}
                <View style={{ marginTop: 26 }}><SmallBtn label="Remove" icon="close" onPress={() => set((d) => { d.facts.splice(fi, 1); })} /></View>
              </View>
            ))}
            <View style={{ marginTop: 10 }}>
              <SmallBtn label="Add rule" icon="add" onPress={() => set((d) => { d.facts = [...(d.facts || []), { label: "", value: "", status: "unverified" }]; })} />
            </View>
          </View>

          <View style={[st.panel, shadowSm]}>
            <Text style={st.h3}>Official sources</Text>
            {(draft.sources || []).map((src, si) => (
              <View key={si} style={[st.secRow, { alignItems: "flex-start" }]}>
                <Text style={[st.h3, { marginTop: 30 }]}>{si + 1}.</Text>
                <View style={{ flex: 2, minWidth: 180 }}><Field label="What it says" value={src.label} onChange={(x) => set((d) => { d.sources[si].label = x; })} /></View>
                <View style={{ flex: 2, minWidth: 200 }}><Field label="Link (https)" value={src.url} onChange={(x) => set((d) => { d.sources[si].url = x.trim(); })} /></View>
                <View style={{ flex: 1, minWidth: 200 }}><Field label="Checked (YYYY-MM-DD)" value={src.checkedOn || ""} onChange={(x) => set((d) => { if (x.trim()) d.sources[si].checkedOn = x.trim(); else delete d.sources[si].checkedOn; })} /></View>
                <View style={{ marginTop: 30 }}><SmallBtn label="Remove" icon="close" onPress={() => set((d) => {
                  d.sources.splice(si, 1);
                  (d.facts || []).forEach((f) => { if (f.source === si) delete f.source; else if (f.source > si) f.source -= 1; });
                })} /></View>
              </View>
            ))}
            <View style={{ marginTop: 10 }}>
              <SmallBtn label="Add source" icon="add" onPress={() => set((d) => { d.sources = [...(d.sources || []), { label: "", url: "https://" }]; })} />
            </View>
            <View style={st.grid}>
              <Field label="Rules last checked (YYYY-MM-DD)" value={draft.lastChecked || ""} onChange={(x) => set((d) => { d.lastChecked = x.trim(); })} />
              <Field label="Conducted by" value={draft.conductedBy || ""} onChange={(x) => set((d) => { d.conductedBy = x; })} />
            </View>
            <Field label="Official format (shown on the exam list)" value={draft.officialFormat || ""} onChange={(x) => set((d) => { d.officialFormat = x; })} />
          </View>
          <Text style={st.small}>To add papers or sections, use "Edit as JSON".</Text>
        </ScrollView>
      </View>
    </Modal>
  );
}

function Field({ label, value, onChange, num, compact }) {
  const [text, setText] = useState(value == null ? "" : String(value));
  useEffect(() => { setText(value == null ? "" : String(value)); }, [value]);
  return (
    <View style={compact ? { width: 70 } : { marginTop: 10, flex: 1, minWidth: 200 }}>
      <Text style={st.small}>{label}</Text>
      <TextInput
        value={text}
        onChangeText={(t) => {
          setText(t);
          if (!num) onChange(t);
          else if (t.trim() === "") onChange(compact ? "" : 0);
          else if (Number.isFinite(Number(t))) onChange(Number(t));
        }}
        keyboardType={num ? "decimal-pad" : "default"}
        style={st.input}
        accessibilityLabel={label}
      />
    </View>
  );
}

function Toggle({ label, value, onChange, hint }) {
  return (
    <View style={[st.row, { marginTop: 12 }]}>
      <View style={{ flex: 1 }}>
        <Text style={st.p}>{label}</Text>
        {!!hint && <Text style={st.small}>{hint}</Text>}
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} />
    </View>
  );
}

function SmallBtn({ label, icon, onPress, primary }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ focused, hovered }) => [st.sbtn, primary && st.sbtnPrimary, hovered && { opacity: 0.85 }, webPress, focused && focusRing]}>
      {!!icon && <Ionicons name={icon} size={15} color={primary ? "#FFFFFF" : Colors.primary} />}
      <Text style={[st.sbtnText, primary && { color: "#FFFFFF" }]}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: Colors.primaryDark, paddingHorizontal: 16, paddingBottom: 14 },
  headerTitle: { color: "#FFFFFF", fontSize: 19, fontFamily: Fonts.headingBold },
  page: { padding: 16, paddingBottom: 40, maxWidth: 1000, width: "100%", alignSelf: "center" },
  p: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, lineHeight: 19 },
  small: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 4 },
  h3: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary },
  panel: { backgroundColor: Colors.surface, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 14, marginTop: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  grid: { flexDirection: "row", gap: 12, flexWrap: "wrap" },
  btn: { backgroundColor: Colors.orange, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, alignSelf: "flex-start" },
  btnText: { fontFamily: Fonts.semiBold, fontSize: 14, color: "#FFFFFF" },
  sbtn: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: Colors.surface },
  sbtnPrimary: { backgroundColor: Colors.orange, borderColor: Colors.orange },
  sbtnText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.primary },
  modalHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.surface },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontFamily: Fonts.regular, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.surface, marginTop: 4 },
  secRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, marginTop: 10, flexWrap: "wrap" },
  revision: { marginTop: 12, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.background },
  mono: { fontFamily: Platform.OS === "web" ? "ui-monospace, Menlo, Consolas, monospace" : undefined, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center", padding: 20 },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, borderWidth: 1, borderColor: Colors.border },
  code: { flex: 1, margin: 12, padding: 12, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.surface, color: Colors.textPrimary, fontSize: 13, fontFamily: Platform.OS === "web" ? "ui-monospace, Menlo, Consolas, monospace" : undefined, textAlignVertical: "top" },
});
