import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, TextInput, Platform } from "react-native";
import { useState, useEffect, useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { addBookmark, removeBookmark, getUserBookmarks } from "../../firebase/bookmarks";
import { getNotesList } from "../../firebase/content";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import LoadError from "../../components/ui/LoadError";
import SignInPrompt from "../../components/ui/SignInPrompt";
import { focusRing, shadowSm } from "../../components/ui/Cards";
import { notify } from "../../utils/notify";
import { useExamFilter } from "../../utils/prep";

const CATEGORIES = ["All", "NET", "MDCAT", "ECAT", "FAST", "NTS", "COMSATS", "PIEAS", "Air", "Bahria", "ETEA", "CSS", "PPSC", "FPSC", "General"];
// These tests cover the same syllabus, so their notes include the ones tagged for the other test.
const SAME_SYLLABUS = { COMSATS: "NTS", PIEAS: "NET", Air: "NET", Bahria: "NET", ETEA: "ECAT" };
const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;

// Exam ids and these categories are the same words.
const toCategory = (id) => (CATEGORIES.includes(id) ? id : null);

export default function NotesScreen() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [category, setCategory] = useExamFilter(toCategory, "All", useLocalSearchParams().exam);
  const [search, setSearch] = useState("");

  useEffect(() => { loadNotes(); }, [user]);

  async function loadNotes() {
    setLoading(true);
    setLoadError(null);
    try {
      if (!user) return;
      const [list, bms] = await Promise.all([getNotesList(), getUserBookmarks(user.uid, "note").catch(() => [])]);
      setNotes(list);
      setSavedIds(new Set(bms.map((b) => b.itemId)));
    } catch (e) {
      console.log("Notes error:", e);
      setLoadError(e);
    } finally {
      setLoading(false);
    }
  }

  async function toggleBookmark(note) {
    if (!user) { notify("Sign in required", "Please sign in to save notes."); return; }
    const isSaved = savedIds.has(note.id);
    const next = new Set(savedIds);
    if (isSaved) next.delete(note.id);
    else next.add(note.id);
    setSavedIds(next);
    try {
      if (isSaved) await removeBookmark(user.uid, note.id);
      else await addBookmark(user.uid, { id: note.id, type: "note", title: note.title, category: note.category || note.subject || "" });
    } catch (e) {
      setSavedIds(savedIds);
    }
  }

  // One note can serve several exams, so the filter looks at both fields.
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => category === "All" || n.category === category || (n.exams || []).some((e) => e === category || e === SAME_SYLLABUS[category]))
      .filter((n) => !q || n.title?.toLowerCase().includes(q) || n.subject?.toLowerCase().includes(q));
  }, [notes, category, search]);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={[styles.header, { paddingTop: insets.top + 28 }]}>
        <View style={styles.inner}>
          <Text style={styles.headerTitle} accessibilityRole="header">Study Notes</Text>
          <Text style={styles.headerSubtitle}>Short notes, formulas and tricks for every exam</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search notes by title or subject..."
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
            accessibilityLabel="Search notes"
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} accessibilityRole="button" accessibilityLabel="Clear search" style={webPress}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </Pressable>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {CATEGORIES.map((cat) => (
            <Pressable
              key={cat}
              style={({ hovered, pressed, focused }) => [
                styles.catChip,
                category === cat && styles.catChipActive,
                hovered && category !== cat && { backgroundColor: Colors.hover },
                pressed && { opacity: 0.85 },
                focused && focusRing,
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

        {!user && !authLoading ? (
          <SignInPrompt icon="document-text-outline" title="Log in to read the notes" text="Accounts are free, and your progress is saved." />
        ) : loading ? (
          <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} />
        ) : loadError ? (
          <LoadError error={loadError} onRetry={loadNotes} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="document-outline" size={36} color={Colors.orange} />
            </View>
            <Text style={styles.emptyTitle}>No Notes Found</Text>
            <Text style={styles.emptySubtitle}>Check back soon or try a different category</Text>
          </View>
        ) : (
          filtered.map((note) => {
            const isSaved = savedIds.has(note.id);
            return (
              <Pressable
                key={note.id}
                style={({ hovered, pressed, focused }) => [
                  styles.noteCard,
                  shadowSm,
                  hovered && { borderColor: Colors.orange + "66", transform: [{ translateY: -1 }] },
                  pressed && { opacity: 0.9 },
                  focused && focusRing,
                  webPress,
                ]}
                onPress={() => router.push({ pathname: "/note", params: { id: note.id } })}
                accessibilityRole="button"
                accessibilityLabel={"Read " + note.title + (note.premium ? " (premium)" : "")}
              >
                <View style={styles.noteLeft}>
                  <View style={styles.noteIcon}>
                    <Ionicons name="document-text-outline" size={22} color={Colors.primary} />
                  </View>
                  <View style={styles.noteInfo}>
                    <Text style={styles.noteTitle}>{note.title}</Text>
                    <Text style={styles.noteMeta}>{note.subject} • {note.exams?.length ? note.exams.join(", ") : note.category}</Text>
                    {note.description ? <Text style={styles.noteDesc} numberOfLines={2}>{note.description}</Text> : null}
                    <View style={styles.noteTags}>
                      {note.pages ? (
                        <View style={styles.tagItem}>
                          <Ionicons name="document-outline" size={12} color={Colors.textMuted} />
                          <Text style={styles.noteTag}>{note.pages} pages</Text>
                        </View>
                      ) : null}
                      {note.premium ? (
                        <View style={styles.tagItem}>
                          <Ionicons name="lock-closed-outline" size={12} color={Colors.textMuted} />
                          <Text style={styles.noteTag}>Premium</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Pressable
                    onPress={(e) => { e?.stopPropagation?.(); toggleBookmark(note); }}
                    accessibilityRole="button"
                    accessibilityLabel={isSaved ? "Remove bookmark" : "Save note"}
                    style={({ focused }) => [styles.bmBtn, focused && focusRing, webPress]}
                  >
                    <Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={19} color={isSaved ? Colors.orange : Colors.textMuted} />
                  </Pressable>
                  <View style={styles.downloadBtn}>
                    <Ionicons name={note.premium ? "lock-closed-outline" : "book-outline"} size={18} color="#FFFFFF" />
                  </View>
                </View>
              </Pressable>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingBottom: 26, paddingHorizontal: 20 },
  inner: { maxWidth: 1120, width: "100%", alignSelf: "center" },
  headerTitle: { color: "#FFFFFF", fontSize: 26, fontFamily: Fonts.headingBold },
  headerSubtitle: { color: "rgba(255,255,255,0.78)", fontSize: 14, fontFamily: Fonts.regular, marginTop: 4 },
  body: { maxWidth: 1120, width: "100%", alignSelf: "center", padding: 16, paddingBottom: 32 },
  searchRow: {
    flexDirection: "row", alignItems: "center", backgroundColor: Colors.white,
    borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: 14, height: 48, marginBottom: 14, gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: Fonts.regular, color: Colors.textPrimary },
  catScroll: { marginBottom: 16 },
  catChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border, marginRight: 8,
  },
  catChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catText: { fontSize: 13, fontFamily: Fonts.medium, color: Colors.textSecondary },
  catTextActive: { color: "#FFFFFF" },
  emptyBox: { alignItems: "center", paddingVertical: 60 },
  emptyIconWrap: {
    width: 72, height: 72, borderRadius: 20, backgroundColor: Colors.orangeSoft,
    alignItems: "center", justifyContent: "center", marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontFamily: Fonts.headingBold, color: Colors.textPrimary },
  emptySubtitle: { fontSize: 14, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 6, textAlign: "center" },
  noteCard: {
    flexDirection: "row", alignItems: "center", backgroundColor: Colors.white,
    borderRadius: 16, padding: 14, marginBottom: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  noteLeft: { flex: 1, flexDirection: "row", alignItems: "flex-start" },
  noteIcon: {
    width: 46, height: 46, borderRadius: 13, backgroundColor: Colors.primary + "12",
    alignItems: "center", justifyContent: "center", marginRight: 12,
  },
  noteInfo: { flex: 1 },
  noteTitle: { fontSize: 15, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  noteMeta: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 2 },
  noteDesc: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textMuted, marginTop: 4, lineHeight: 17 },
  noteTags: { flexDirection: "row", gap: 12, marginTop: 6 },
  tagItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  noteTag: { fontSize: 11, fontFamily: Fonts.medium, color: Colors.textMuted },
  bmBtn: { padding: 8, borderRadius: 10 },
  downloadBtn: {
    width: 38, height: 38, borderRadius: 11, backgroundColor: Colors.action,
    alignItems: "center", justifyContent: "center",
  },
});
