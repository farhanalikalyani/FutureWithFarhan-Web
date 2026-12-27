import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Modal, Platform } from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { getAllScholarships, addScholarship, deleteScholarship, updateScholarship } from "../../firebase/admin";
import { importScholarships } from "../../firebase/content";
import { parseScholarships, pickJsonFile } from "../../utils/contentImport";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { notify, confirmAction } from "../../utils/notify";
import { LEVELS, PROVINCES, FIELDS } from "../../constants/eligibility";
import { verification } from "../../utils/insights";

const TYPES = ["Need Based", "Merit Based", "International", "Government", "Private"];
// Structured criteria (levels, minMarks, provinces, fields, needBased) drive the
// student's "Matches me" filter; the free-text eligibility is still shown in full.
// verified + sourceUrl + checkedOn mark the details as checked against the official page.
const emptyForm = {
  name: "", organization: "", description: "", eligibility: "", deadline: "", applyLink: "", amount: "", type: "Merit Based",
  levels: [], minMarks: "", provinces: [], fields: [], needBased: false, sourceUrl: "", checkedOn: "", verified: false,
};
const isYmd = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "");
const toForm = (item) => Object.fromEntries(Object.keys(emptyForm).map((k) => [k, item[k] ?? emptyForm[k]]));
const cleanForm = (f) => ({ ...f, minMarks: f.minMarks === "" || f.minMarks == null ? null : Number(f.minMarks) });
function formProblems(f) {
  const p = [];
  if (!f.name.trim()) p.push("Name is required.");
  if (f.deadline && !isYmd(f.deadline)) p.push("Write the deadline as YYYY-MM-DD so it closes automatically (or leave it empty).");
  if (f.minMarks !== "" && f.minMarks != null && !(Number(f.minMarks) > 0 && Number(f.minMarks) <= 100)) p.push("Minimum marks must be a percentage from 1 to 100.");
  if (f.applyLink && !/^https:\/\//.test(f.applyLink)) p.push("The apply link must start with https://.");
  if (f.verified) {
    if (!/^https:\/\//.test(f.sourceUrl || "")) p.push("To mark as verified, add the official source link (https://).");
    if (!isYmd(f.checkedOn)) p.push("To mark as verified, add the date you checked it (YYYY-MM-DD).");
  }
  return p;
}

export default function AdminScholarships() {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try { setItems(await getAllScholarships()); }
    catch (e) { console.log(e); }
    finally { setLoading(false); }
  }

  async function handleSave() {
    const problems = formProblems(form);
    if (problems.length) { notify("Check the form", problems.join("\n")); return; }
    setSaving(true);
    try {
      if (editingId) { await updateScholarship(editingId, cleanForm(form)); notify("Success", "Updated!"); }
      else { await addScholarship(cleanForm(form)); notify("Success", "Added!"); }
      setShowModal(false); setForm(emptyForm); setEditingId(null); load();
    } catch (e) { notify("Error", "Failed"); }
    finally { setSaving(false); }
  }

  async function handleImport(raw) {
    setLoading(true);
    try {
      const rows = parseScholarships(raw);
      for (const row of rows) {
        const problems = formProblems(row);
        if (!TYPES.includes(row.type)) problems.push(`Type must be one of: ${TYPES.join(", ")}.`);
        if (problems.length) throw new Error(`"${row.name}": ${problems.join(" ")}`);
      }
      const r = await importScholarships(rows);
      notify("Success", `${r.added} added, ${r.updated} updated.`);
    } catch (e) {
      notify("Import failed", e instanceof SyntaxError ? "This is not a valid JSON file." : e.message);
    }
    load();
  }

  async function handleDelete(id) {
    confirmAction("Delete", "Are you sure?", async () => {
      await deleteScholarship(id);
      load();
    }, "Delete");
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace("/admin"))}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Scholarships</Text>
        {Platform.OS === "web" && (
          <TouchableOpacity style={[styles.addBtn, { marginRight: 8 }]} onPress={() => pickJsonFile(handleImport)} accessibilityRole="button" accessibilityLabel="Import from a file">
            <Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.addBtn} onPress={() => { setForm(emptyForm); setEditingId(null); setShowModal(true); }}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {loading ? <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} /> : (
        <ScrollView style={styles.list} contentContainerStyle={{ padding: 16 }}>
          {items.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="school-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No scholarships yet</Text>
            </View>
          ) : items.map((item) => (
            <View key={item.id} style={styles.itemCard}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle}>{item.name}</Text>
                <Text style={styles.itemMeta}>{item.organization} • {item.type}</Text>
                <Text style={styles.itemDeadline}>Deadline: {item.deadline || "not set"}</Text>
                <Text style={[styles.itemMeta, { color: verification(item).state === "verified" ? Colors.success : Colors.warning }]}>
                  {verification(item).state === "verified" ? "✓ Verified " + item.checkedOn : verification(item).state === "stale" ? "Re-check needed (checked " + item.checkedOn + ")" : "Not verified"}
                </Text>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity style={styles.editBtn} onPress={() => { setForm(toForm(item)); setEditingId(item.id); setShowModal(true); }}>
                  <Ionicons name="pencil-outline" size={16} color={Colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item.id)}>
                  <Ionicons name="trash-outline" size={16} color={Colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingId ? "Edit Scholarship" : "Add Scholarship"}</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {[
                { key: "name", label: "Scholarship Name *", placeholder: "e.g. HEC Scholarship" },
                { key: "organization", label: "Organization", placeholder: "e.g. HEC Pakistan" },
                { key: "amount", label: "Amount", placeholder: "e.g. Full Tuition / PKR 50,000" },
                { key: "deadline", label: "Deadline (YYYY-MM-DD)", placeholder: "e.g. 2027-06-30" },
                { key: "applyLink", label: "Apply Link", placeholder: "https://..." },
                { key: "eligibility", label: "Eligibility", placeholder: "Who can apply..." },
                { key: "description", label: "Description", placeholder: "About this scholarship..." },
              ].map(f => (
                <View key={f.key}>
                  <Text style={styles.label}>{f.label}</Text>
                  <TextInput style={[styles.input, (f.key === "description" || f.key === "eligibility") && { height: 70 }]} multiline={f.key === "description" || f.key === "eligibility"} placeholder={f.placeholder} value={form[f.key]} onChangeText={v => setForm(p => ({ ...p, [f.key]: v }))} autoCapitalize={f.key === "applyLink" ? "none" : "sentences"} />
                </View>
              ))}

              <Text style={styles.label}>Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                {TYPES.map(t => (
                  <TouchableOpacity key={t} style={[styles.chip, form.type === t && styles.chipActive]} onPress={() => setForm(p => ({ ...p, type: t }))}>
                    <Text style={[styles.chipText, form.type === t && styles.chipTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.section}>Criteria for matching</Text>
              <Text style={styles.hint}>Leave a criterion empty when the scholarship does not restrict it.</Text>
              <Multi label="Study level" options={LEVELS} value={form.levels} onChange={(v) => setForm((p) => ({ ...p, levels: v }))} />
              <Text style={styles.label}>Minimum marks (%)</Text>
              <TextInput style={styles.input} keyboardType="numeric" placeholder="e.g. 70" value={form.minMarks == null ? "" : String(form.minMarks)} onChangeText={(v) => setForm((p) => ({ ...p, minMarks: v.replace(/[^0-9.]/g, "") }))} />
              <Multi label="Provinces / regions" options={PROVINCES} value={form.provinces} onChange={(v) => setForm((p) => ({ ...p, provinces: v }))} />
              <Multi label="Fields of study" options={FIELDS.filter((f) => f !== "Any")} value={form.fields} onChange={(v) => setForm((p) => ({ ...p, fields: v }))} />
              <TouchableOpacity style={styles.checkRow} onPress={() => setForm((p) => ({ ...p, needBased: !p.needBased }))} accessibilityRole="checkbox" accessibilityState={{ checked: form.needBased }}>
                <Ionicons name={form.needBased ? "checkbox" : "square-outline"} size={20} color={Colors.primary} />
                <Text style={styles.label}>Need-based (financial need required)</Text>
              </TouchableOpacity>

              <Text style={styles.section}>Verification</Text>
              <Text style={styles.label}>Official source link</Text>
              <TextInput style={styles.input} autoCapitalize="none" placeholder="https://hec.gov.pk/..." value={form.sourceUrl} onChangeText={(v) => setForm((p) => ({ ...p, sourceUrl: v.trim() }))} />
              <Text style={styles.label}>Checked on (YYYY-MM-DD)</Text>
              <TextInput style={styles.input} placeholder="e.g. 2026-12-11" value={form.checkedOn} onChangeText={(v) => setForm((p) => ({ ...p, checkedOn: v.trim() }))} />
              <TouchableOpacity style={styles.checkRow} onPress={() => setForm((p) => ({ ...p, verified: !p.verified }))} accessibilityRole="checkbox" accessibilityState={{ checked: form.verified }}>
                <Ionicons name={form.verified ? "checkbox" : "square-outline"} size={20} color={Colors.primary} />
                <Text style={[styles.label, { flex: 1 }]}>I checked the amount, deadline and eligibility against the official source</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>{editingId ? "Update" : "Add Scholarship"}</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Multi({ label, options, value, onChange }) {
  const set = new Set(value || []);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map((o) => {
          const on = set.has(o);
          return (
            <TouchableOpacity key={o} style={[styles.chip, { marginRight: 0 }, on && styles.chipActive]} onPress={() => onChange(on ? [...set].filter((x) => x !== o) : [...set, o])} accessibilityRole="checkbox" accessibilityLabel={`${label}: ${o}`} accessibilityState={{ checked: on }}>
              <Text style={[styles.chipText, on && styles.chipTextActive]}>{o}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: Fonts.sizes.md, fontFamily: Fonts.bold, color: Colors.textPrimary, marginTop: 6, marginBottom: 4 },
  hint: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary, marginBottom: 12 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingTop: 56, paddingBottom: 16, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerTitle: { color: "#FFFFFF", fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, flex: 1, textAlign: "center" },
  addBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  list: { flex: 1 },
  emptyBox: { alignItems: "center", paddingVertical: 60 },
  emptyText: { color: Colors.textSecondary, fontSize: Fonts.sizes.sm, marginTop: 12 },
  itemCard: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.white, borderRadius: 14, padding: 14, marginBottom: 10, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  itemInfo: { flex: 1 },
  itemTitle: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.bold, color: Colors.textPrimary },
  itemMeta: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary, marginTop: 2 },
  itemDeadline: { fontSize: Fonts.sizes.xs, color: Colors.error, marginTop: 2 },
  actions: { flexDirection: "row", gap: 8 },
  editBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: Colors.primary + "15", alignItems: "center", justifyContent: "center" },
  deleteBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: Colors.error + "15", alignItems: "center", justifyContent: "center" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "92%" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, color: Colors.textPrimary },
  label: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.medium, color: Colors.textPrimary, marginBottom: 6 },
  input: { backgroundColor: Colors.background, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14, paddingVertical: 10, fontSize: Fonts.sizes.sm, color: Colors.textPrimary, marginBottom: 14 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: Colors.background, borderWidth: 1.5, borderColor: Colors.border, marginRight: 8 },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.medium, color: Colors.textSecondary },
  chipTextActive: { color: "#FFFFFF" },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 8, marginBottom: 20 },
  saveBtnText: { color: "#FFFFFF", fontSize: Fonts.sizes.md, fontFamily: Fonts.bold },
});
