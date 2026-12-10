// Admin: exam profiles (patterns, timing, marking, navigation) for the Exam Simulator.
import { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, Switch, ActivityIndicator, Modal, StyleSheet, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getExamProfiles, installDefaultProfiles, saveExamProfile } from "../../firebase/exam";
import { DEFAULT_PROFILES, SUBJECTS, variantTotals } from "../../constants/examProfiles";
import { validateProfile } from "../../utils/examProfileValidate";
import { notify, confirmAction } from "../../utils/notify";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress, shadowSm } from "../../components/ui/Cards";

const clone = (o) => JSON.parse(JSON.stringify(o));

export default function AdminExamProfiles() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [profiles, setProfiles] = useState(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState(null);
  const [json, setJson] = useState(null);

  async function load() {
    try {
      setProfiles(await getExamProfiles({ includeDisabled: true }));
    } catch (e) {
      notify("Error", "Could not load profiles: " + e.message);
      setProfiles([]);
    }
  }
  useEffect(() => { load(); }, []);

  const missing = DEFAULT_PROFILES.filter((d) => !(profiles || []).some((p) => p.id === d.id));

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

  function resetToDefault(p) {
    confirmAction("Reset to FWF defaults?", `Every change made to ${p.name} will be replaced with the values shipped with the app.`, async () => {
      await installDefaultProfiles({ overwriteIds: [p.id] });
      await load();
    }, "Reset");
  }

  async function toggleEnabled(p) {
    const next = { ...p, enabled: !p.enabled };
    setProfiles((list) => list.map((x) => (x.id === p.id ? next : x)));
    try {
      const { updatedAt, ...rest } = next;
      await saveExamProfile(rest);
    } catch (e) {
      notify("Error", e.message);
      load();
    }
  }

  async function saveDraft(profile) {
    const problems = validateProfile(profile);
    if (problems.length) {
      notify("Please fix these first", problems.slice(0, 8).join("\n"));
      return;
    }
    setBusy(true);
    try {
      const { updatedAt, ...rest } = profile;
      await saveExamProfile(rest);
      setDraft(null);
      setJson(null);
      await load();
    } catch (e) {
      notify("Error", e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <View style={[st.header, { paddingTop: insets.top + 14 }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/admin"))} accessibilityRole="button" accessibilityLabel="Back" style={webPress}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <Text style={st.headerTitle}>Exam Profiles</Text>
      </View>
      <ScrollView contentContainerStyle={st.page}>
        <Text style={st.p}>
          Each profile is one exam's pattern: papers, sections, question counts, timing, marking and navigation rules.
          Students see only enabled profiles. Changes apply to new attempts; attempts already running keep the rules they started with.
          Research notes and sources: docs/exam-simulator/RESEARCH.md.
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
        {!profiles ? <ActivityIndicator color={Colors.primary} style={{ marginTop: 20 }} /> : profiles.map((p) => (
          <View key={p.id} style={[st.panel, shadowSm]}>
            <View style={st.row}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={st.h3}>{p.name}</Text>
                <Text style={st.p}>
                  {p.id} · layout {p.layout} · {p.navigation?.mode} navigation · {p.marksPerQuestion} mark(s){p.negativeMarks ? `, −${p.negativeMarks}×` : ", no negative"} · version {p.version || "-"}
                </Text>
                <Text style={st.p}>
                  {p.variants?.length || 0} paper(s): {(p.variants || []).map((v) => `${v.name} (${variantTotals(v).questions}Q/${v.durationMinutes}m${v.enabled === false ? ", off" : ""})`).join("; ")}
                </Text>
              </View>
              <View style={{ alignItems: "center" }}>
                <Switch value={!!p.enabled} onValueChange={() => toggleEnabled(p)} accessibilityLabel={`${p.name} enabled`} />
                <Text style={st.small}>{p.enabled ? "Enabled" : "Disabled"}</Text>
              </View>
            </View>
            <View style={[st.row, { marginTop: 10, gap: 8 }]}>
              <SmallBtn label="Edit" icon="create-outline" onPress={() => setDraft(clone(p))} />
              <SmallBtn label="Edit as JSON" icon="code-slash-outline" onPress={() => { const { updatedAt, ...rest } = p; setJson(JSON.stringify(rest, null, 2)); }} />
              {DEFAULT_PROFILES.some((d) => d.id === p.id) && <SmallBtn label="Reset to defaults" icon="refresh" onPress={() => resetToDefault(p)} />}
            </View>
          </View>
        ))}
      </ScrollView>

      {draft && <Editor draft={draft} setDraft={setDraft} onSave={() => saveDraft(draft)} onClose={() => setDraft(null)} busy={busy} />}

      <Modal visible={json != null} animationType="slide" onRequestClose={() => setJson(null)}>
        <View style={{ flex: 1, backgroundColor: Colors.background, paddingTop: insets.top }}>
          <View style={st.modalHead}>
            <Text style={st.h3}>Edit profile JSON</Text>
            <View style={st.row}>
              <SmallBtn label="Cancel" onPress={() => setJson(null)} />
              <SmallBtn label={busy ? "Saving…" : "Save"} primary onPress={() => {
                let parsed;
                try { parsed = JSON.parse(json); } catch (e) { notify("Invalid JSON", e.message); return; }
                saveDraft(parsed);
              }} />
            </View>
          </View>
          <TextInput
            value={json || ""}
            onChangeText={setJson}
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
          <Text style={st.small}>To add papers, sections, facts or sources, use "Edit as JSON".</Text>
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
  code: { flex: 1, margin: 12, padding: 12, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.surface, color: Colors.textPrimary, fontSize: 13, fontFamily: Platform.OS === "web" ? "ui-monospace, Menlo, Consolas, monospace" : undefined, textAlignVertical: "top" },
});
