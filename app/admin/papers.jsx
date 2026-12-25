import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Modal, Platform } from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { getAllPastPapers, addPastPaper, deletePastPaper, updatePastPaper } from "../../firebase/admin";
import { importPapers } from "../../firebase/content";
import { parsePapers, pickJsonFile } from "../../utils/contentImport";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { notify, confirmAction } from "../../utils/notify";

const CATEGORIES = ["NET", "MDCAT", "ECAT", "FAST", "NTS", "CSS", "PPSC", "FPSC", "General"];
const emptyForm = { title: "", fileURL: "", category: "MDCAT", year: new Date().getFullYear().toString(), description: "", access: "free" };

export default function AdminPapers() {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try { setItems(await getAllPastPapers()); }
    catch (e) { console.log(e); }
    finally { setLoading(false); }
  }

  async function handleSave() {
    if (!form.title) {
      notify("Error", "A title is required");
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await updatePastPaper(editingId, form);
        notify("Success", "Updated!");
      } else {
        await addPastPaper(form);
        notify("Success", "Past paper added!");
      }
      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
      load();
    } catch (e) {
      notify("Error", "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleImport(raw) {
    setLoading(true);
    try {
      const r = await importPapers(parsePapers(raw));
      notify("Success", r.series ? `${r.series} full-length tests saved.${r.added + r.updated ? ` ${r.added} papers added, ${r.updated} updated.` : ""}` : `${r.added} added, ${r.updated} updated.`);
    } catch (e) {
      notify("Import failed", e instanceof SyntaxError ? "This is not a valid JSON file." : e.message);
    }
    load();
  }

  async function handleDelete(id) {
    confirmAction("Delete", "Are you sure?", async () => {
      await deletePastPaper(id);
      load();
    }, "Delete");
  }

  const filtered = items.filter(i => i.title?.toLowerCase().includes(search.toLowerCase()));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace("/admin"))}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Past Papers</Text>
        {Platform.OS === "web" && (
          <TouchableOpacity style={[styles.addBtn, { marginRight: 8 }]} onPress={() => pickJsonFile(handleImport)} accessibilityRole="button" accessibilityLabel="Import from a file">
            <Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.addBtn} onPress={() => { setForm(emptyForm); setEditingId(null); setShowModal(true); }}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchRow}>
        <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
        <TextInput style={styles.searchInput} placeholder="Search papers..." value={search} onChangeText={setSearch} placeholderTextColor={Colors.textMuted} />
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          {filtered.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="archive-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No past papers yet</Text>
            </View>
          ) : filtered.map((item) => (
            <View key={item.id} style={styles.itemCard}>
              <View style={styles.itemLeft}>
                <View style={styles.itemIcon}>
                  <Ionicons name="document-text-outline" size={20} color={Colors.error} />
                </View>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.itemMeta}>{item.category} • {item.year}{item.online ? ` • Online, ${item.online.questions} questions` : ""}</Text>
                </View>
              </View>
              <View style={styles.itemActions}>
                <TouchableOpacity style={styles.editBtn} onPress={() => {
                  setForm({ title: item.title || "", fileURL: item.fileURL || "", category: item.category || "MDCAT", year: item.year || "", description: item.description || "", access: item.access || "free" });
                  setEditingId(item.id);
                  setShowModal(true);
                }}>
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
              <Text style={styles.modalTitle}>{editingId ? "Edit Past Paper" : "Add Past Paper"}</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. MDCAT 2023 Past Paper"
                value={form.title}
                onChangeText={v => setForm(p => ({ ...p, title: v }))}
              />

              <Text style={styles.label}>PDF/Drive URL (for admins only, students never see it)</Text>
              <TextInput
                style={styles.input}
                placeholder="https://drive.google.com/..."
                value={form.fileURL}
                onChangeText={v => setForm(p => ({ ...p, fileURL: v }))}
                autoCapitalize="none"
              />

              <Text style={styles.label}>Who can take it</Text>
              <View style={{ flexDirection: "row", marginBottom: 12 }}>
                {[["free", "Everyone (free)"], ["premium", "Premium only"]].map(([v, label]) => (
                  <TouchableOpacity key={v} style={[styles.chip, form.access === v && styles.chipActive]} onPress={() => setForm(p => ({ ...p, access: v }))}>
                    <Text style={[styles.chipText, form.access === v && styles.chipTextActive]}>{label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Year</Text>
              <TextInput
                style={styles.input}
                placeholder="2024"
                keyboardType="numeric"
                value={form.year}
                onChangeText={v => setForm(p => ({ ...p, year: v }))}
              />

              <Text style={styles.label}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {CATEGORIES.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, form.category === cat && styles.chipActive]}
                    onPress={() => setForm(p => ({ ...p, category: cat }))}
                  >
                    <Text style={[styles.chipText, form.category === cat && styles.chipTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.label}>Description (optional)</Text>
              <TextInput
                style={[styles.input, { height: 70 }]}
                multiline
                placeholder="Brief description..."
                value={form.description}
                onChangeText={v => setForm(p => ({ ...p, description: v }))}
              />

              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveBtnText}>{editingId ? "Update" : "Add Past Paper"}</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingTop: 56, paddingBottom: 16, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerTitle: { color: "#FFFFFF", fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, flex: 1, textAlign: "center" },
  addBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  searchRow: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.white, margin: 16, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 12, height: 46, gap: 8 },
  searchInput: { flex: 1, fontSize: Fonts.sizes.sm, color: Colors.textPrimary },
  list: { flex: 1, paddingHorizontal: 16 },
  emptyBox: { alignItems: "center", paddingVertical: 60 },
  emptyText: { color: Colors.textSecondary, fontSize: Fonts.sizes.sm, marginTop: 12, textAlign: "center" },
  itemCard: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.white, borderRadius: 14, padding: 14, marginBottom: 10, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  itemLeft: { flex: 1, flexDirection: "row", alignItems: "center" },
  itemIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: Colors.error + "15", alignItems: "center", justifyContent: "center", marginRight: 12 },
  itemInfo: { flex: 1 },
  itemTitle: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  itemMeta: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary, marginTop: 2 },
  itemActions: { flexDirection: "row", gap: 8 },
  editBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: Colors.primary + "15", alignItems: "center", justifyContent: "center" },
  deleteBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: Colors.error + "15", alignItems: "center", justifyContent: "center" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "90%" },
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
