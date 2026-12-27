import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Modal } from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { getAllNotifications, addNotification, updateNotification, deleteNotification } from "../../firebase/admin";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { notify, confirmAction } from "../../utils/notify";
import { linkProblem, refreshAnnouncements } from "../../utils/announcements";
import { useAuth } from "../../context/AuthContext";
import LoadError from "../../components/ui/LoadError";
import { timeAgo } from "../../utils/formatting";

const PRIORITIES = ["Normal", "Important", "Urgent"];
const emptyForm = { title: "", description: "", link: "", priority: "Normal", category: "General" };
const MAX_TITLE = 100;
const MAX_TEXT = 2000;

export default function AdminNotifications() {
  const router = useRouter();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try { setItems(await getAllNotifications()); setLoadError(null); }
    catch (e) { console.log(e); setLoadError(e); }
    finally { setLoading(false); }
  }

  async function handleSave() {
    const data = { ...form, title: form.title.trim(), description: form.description.trim(), link: form.link.trim() };
    if (!data.title || !data.description) { notify("Error", "A title and a message are required"); return; }
    const problem = linkProblem(data.link);
    if (problem) { notify("Error", problem); return; }
    setSaving(true);
    try {
      if (editingId) await updateNotification(editingId, data);
      else await addNotification(data);
      notify("Success", editingId ? "Announcement updated!" : "Announcement posted. Students will see it on their home page.");
      setShowModal(false); setForm(emptyForm); setEditingId(null);
      load(); refreshAnnouncements(user?.uid, true);
    } catch (e) { notify("Error", "This could not be saved. Check your internet and try again."); }
    finally { setSaving(false); }
  }

  async function handleDelete(id) {
    confirmAction("Delete announcement", "Students will no longer see it. This cannot be undone.", async () => {
      try { await deleteNotification(id); }
      catch (e) { notify("Error", "This could not be deleted. Check your internet and try again."); return; }
      load(); refreshAnnouncements(user?.uid, true);
    }, "Delete");
  }

  function openForm(item) {
    setEditingId(item?.id || null);
    setForm(item
      ? { title: item.title || "", description: item.description || "", link: item.link || "", priority: item.priority || "Normal", category: item.category || "General" }
      : emptyForm);
    setShowModal(true);
  }

  const priorityColor = { Normal: Colors.info, Important: Colors.warning, Urgent: Colors.error };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace("/admin"))}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Announcements</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => openForm(null)} accessibilityRole="button" accessibilityLabel="New announcement">
          <Ionicons name="add" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {loading ? <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} /> : (
        <ScrollView style={styles.list} contentContainerStyle={{ padding: 16 }}>
          {loadError ? <LoadError error={loadError} onRetry={load} /> : items.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="notifications-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No announcements yet. Press + to post one.</Text>
            </View>
          ) : items.map((item) => (
            <View key={item.id} style={styles.itemCard}>
              <View style={[styles.priorityBar, { backgroundColor: priorityColor[item.priority] || Colors.info }]} />
              <View style={styles.itemInfo}>
                <View style={styles.itemRow}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={[styles.priorityBadge, { color: priorityColor[item.priority] || Colors.info }]}>{item.priority}</Text>
                </View>
                <Text style={styles.itemDesc} numberOfLines={2}>{item.description}</Text>
                <Text style={styles.itemDesc}>{timeAgo(item.createdAt)}</Text>
              </View>
              <TouchableOpacity style={styles.editBtn} onPress={() => openForm(item)} accessibilityRole="button" accessibilityLabel={`Edit ${item.title}`}>
                <Ionicons name="pencil-outline" size={16} color={Colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item.id)} accessibilityRole="button" accessibilityLabel={`Delete ${item.title}`}>
                <Ionicons name="trash-outline" size={16} color={Colors.error} />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingId ? "Edit Announcement" : "New Announcement"}</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Title *</Text>
              <TextInput style={styles.input} placeholder="Announcement title..." maxLength={MAX_TITLE} value={form.title} onChangeText={v => setForm(p => ({ ...p, title: v }))} />

              <Text style={styles.label}>Message *</Text>
              <TextInput style={[styles.input, { height: 120, textAlignVertical: "top" }]} multiline maxLength={MAX_TEXT} placeholder="What should students know?" value={form.description} onChangeText={v => setForm(p => ({ ...p, description: v }))} />

              <Text style={styles.label}>Link (optional)</Text>
              <TextInput style={styles.input} autoCapitalize="none" maxLength={500} placeholder="https://... or /papers" value={form.link} onChangeText={v => setForm(p => ({ ...p, link: v }))} />

              <Text style={styles.label}>Priority</Text>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
                {PRIORITIES.map(p => (
                  <TouchableOpacity key={p} style={[styles.chip, form.priority === p && styles.chipActive]} onPress={() => setForm(prev => ({ ...prev, priority: p }))}>
                    <Text style={[styles.chipText, form.priority === p && styles.chipTextActive]}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color="#FFFFFF" /> : (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Ionicons name="send-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.saveBtnText}>{editingId ? "Save Changes" : "Post Announcement"}</Text>
                  </View>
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
  list: { flex: 1 },
  emptyBox: { alignItems: "center", paddingVertical: 60 },
  emptyText: { color: Colors.textSecondary, fontSize: Fonts.sizes.sm, marginTop: 12 },
  itemCard: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.white, borderRadius: 14, padding: 14, marginBottom: 10, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2, overflow: "hidden" },
  priorityBar: { width: 4, height: "100%", position: "absolute", left: 0, top: 0, bottom: 0 },
  itemInfo: { flex: 1, paddingLeft: 8 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  itemTitle: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.bold, color: Colors.textPrimary, flex: 1 },
  priorityBadge: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.semiBold },
  itemDesc: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary, marginTop: 4 },
  editBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: Colors.primary + "15", alignItems: "center", justifyContent: "center", marginLeft: 8 },
  deleteBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: Colors.error + "15", alignItems: "center", justifyContent: "center", marginLeft: 8 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "85%" },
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
