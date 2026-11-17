import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Linking, TextInput, Platform } from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { logOpen } from "../../utils/activityLog";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "../../firebase/config";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

const CATEGORIES = ["All", "MDCAT", "ECAT", "NTS", "CSS", "PPSC", "FPSC", "General"];

const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;

export default function NotesScreen() {
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => { loadNotes(); }, [category]);

  async function loadNotes() {
    setLoading(true);
    try {
      let q;
      if (category === "All") {
        q = query(collection(db, "notes"), orderBy("createdAt", "desc"));
      } else {
        q = query(collection(db, "notes"), where("category", "==", category));
      }
      const snapshot = await getDocs(q);
      setNotes(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.log("Notes error:", e);
    } finally {
      setLoading(false);
    }
  }

  const filtered = notes.filter(n =>
    n.title?.toLowerCase().includes(search.toLowerCase()) ||
    n.subject?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Study Notes</Text>
        <Text style={styles.headerSubtitle}>Download notes for all exams</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search notes..."
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
            accessibilityLabel="Search notes"
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} accessibilityRole="button" accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </Pressable>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {CATEGORIES.map(cat => (
            <Pressable
              key={cat}
              style={({ hovered, pressed }) => [
                styles.catChip,
                category === cat && styles.catChipActive,
                hovered && category !== cat && { backgroundColor: Colors.borderLight },
                pressed && { opacity: 0.85 },
                webPress,
              ]}
              onPress={() => setCategory(cat)}
              accessibilityRole="button"
              accessibilityState={{ selected: category === cat }}
            >
              <Text style={[styles.catText, category === cat && styles.catTextActive]}>{cat}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {loading ? (
          <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="document-outline" size={36} color={Colors.orange} />
            </View>
            <Text style={styles.emptyTitle}>No Notes Found</Text>
            <Text style={styles.emptySubtitle}>Check back soon or try a different category</Text>
          </View>
        ) : (
          filtered.map(note => (
            <Pressable
              key={note.id}
              style={({ hovered, pressed, focused }) => [
                styles.noteCard,
                hovered && { shadowOpacity: 0.12, transform: [{ translateY: -1 }] },
                pressed && { opacity: 0.9 },
                focused && { outlineWidth: 2, outlineStyle: "solid", outlineColor: Colors.orange, outlineOffset: 2 },
                webPress,
              ]}
              onPress={() => { if (note.fileURL) { logOpen(user ? user.uid : null, { route: "notes", title: note.title, subject: note.subject, url: note.fileURL }); Linking.openURL(note.fileURL); } }}
              accessibilityRole="button"
              accessibilityLabel={"Download " + note.title}
            >
              <View style={styles.noteLeft}>
                <View style={styles.noteIcon}>
                  <Ionicons name="document-text-outline" size={24} color={Colors.primary} />
                </View>
                <View style={styles.noteInfo}>
                  <Text style={styles.noteTitle}>{note.title}</Text>
                  <Text style={styles.noteMeta}>{note.subject} {note.category ? "• " + note.category : ""}</Text>
                  {note.description ? <Text style={styles.noteDesc} numberOfLines={2}>{note.description}</Text> : null}
                  <View style={styles.noteTags}>
                    {note.pages ? <Text style={styles.noteTag}>📄 {note.pages} pages</Text> : null}
                    {note.fileSize ? <Text style={styles.noteTag}>💾 {note.fileSize}</Text> : null}
                  </View>
                </View>
              </View>
              <View style={styles.downloadBtn}>
                <Ionicons name="download-outline" size={20} color={Colors.white} />
              </View>
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingTop: 56, paddingBottom: 28, paddingHorizontal: 20 },
  headerTitle: { color: Colors.white, fontSize: 26, fontFamily: Fonts.headingBold },
  headerSubtitle: { color: "rgba(255,255,255,0.75)", fontSize: 14, fontFamily: Fonts.regular, marginTop: 4 },
  body: { padding: 16 },
  searchRow: {
    flexDirection: "row", alignItems: "center", backgroundColor: Colors.white,
    borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: 14, height: 50, marginBottom: 14, gap: 10,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: Fonts.regular, color: Colors.textPrimary },
  catScroll: { marginBottom: 16 },
  catChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border, marginRight: 8,
  },
  catChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catText: { fontSize: 13, fontFamily: Fonts.medium, color: Colors.textSecondary },
  catTextActive: { color: Colors.white },
  emptyBox: { alignItems: "center", paddingVertical: 60 },
  emptyIconWrap: {
    width: 72, height: 72, borderRadius: 20, backgroundColor: Colors.orangeSoft,
    alignItems: "center", justifyContent: "center", marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontFamily: Fonts.headingBold, color: Colors.textPrimary },
  emptySubtitle: { fontSize: 14, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 6, textAlign: "center" },
  noteCard: {
    flexDirection: "row", alignItems: "center", backgroundColor: Colors.white,
    borderRadius: 18, padding: 14, marginBottom: 12,
    borderWidth: 1, borderColor: Colors.border,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  noteLeft: { flex: 1, flexDirection: "row", alignItems: "flex-start" },
  noteIcon: {
    width: 50, height: 50, borderRadius: 14, backgroundColor: Colors.primary + "18",
    alignItems: "center", justifyContent: "center", marginRight: 12,
  },
  noteInfo: { flex: 1 },
  noteTitle: { fontSize: 15, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  noteMeta: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 3 },
  noteDesc: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 4, lineHeight: 17 },
  noteTags: { flexDirection: "row", gap: 8, marginTop: 6 },
  noteTag: { fontSize: 11, fontFamily: Fonts.regular, color: Colors.textMuted },
  downloadBtn: {
    width: 42, height: 42, borderRadius: 13, backgroundColor: Colors.orange,
    alignItems: "center", justifyContent: "center", marginLeft: 10,
  },
});
