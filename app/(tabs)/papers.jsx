import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Linking, TextInput, Platform } from "react-native";
import { useState, useEffect, useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { logOpen } from "../../utils/activityLog";
import { addBookmark, removeBookmark, getUserBookmarks } from "../../firebase/bookmarks";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "../../firebase/config";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, shadowSm } from "../../components/ui/Cards";
import { notify } from "../../utils/notify";
import { TEST_SERIES, seriesId } from "../../constants/testSeries";

const CATEGORIES = ["All", "NET", "MDCAT", "ECAT", "FAST", "NTS", "COMSATS", "PIEAS", "Air", "Bahria", "ETEA", "CSS", "PPSC", "FPSC"];
const CATEGORY_LABEL = { Air: "Air University" };
const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;

export default function PastPapersScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [papers, setPapers] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const { exam } = useLocalSearchParams();
  const [category, setCategory] = useState(CATEGORIES.includes(exam) ? exam : "All");
  const [openSeries, setOpenSeries] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => { if (CATEGORIES.includes(exam)) setCategory(exam); }, [exam]);
  useEffect(() => { loadPapers(); }, [category, user]);

  async function loadPapers() {
    setLoading(true);
    try {
      let q;
      if (category === "All") {
        q = query(collection(db, "pastPapers"), orderBy("createdAt", "desc"));
      } else {
        q = query(collection(db, "pastPapers"), where("category", "==", category));
      }
      const snapshot = await getDocs(q);
      setPapers(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      if (user) {
        const bms = await getUserBookmarks(user.uid, "paper").catch(() => []);
        setSavedIds(new Set(bms.map((b) => b.itemId)));
      }
    } catch (e) {
      console.log("Papers error:", e);
    } finally {
      setLoading(false);
    }
  }

  async function toggleBookmark(paper) {
    if (!user) { notify("Sign in required", "Please sign in to save past papers."); return; }
    const isSaved = savedIds.has(paper.id);
    const next = new Set(savedIds);
    if (isSaved) next.delete(paper.id);
    else next.add(paper.id);
    setSavedIds(next);
    try {
      if (isSaved) await removeBookmark(user.uid, paper.id);
      else await addBookmark(user.uid, { id: paper.id, type: "paper", title: paper.title, category: `${paper.category || ""}${paper.year ? " " + paper.year : ""}`.trim() });
    } catch (e) {
      setSavedIds(savedIds);
    }
  }

  function openPdf(paper) {
    if (!paper.fileURL) return;
    logOpen(user ? user.uid : null, { route: "papers", title: paper.title, subject: paper.category, url: paper.fileURL });
    Linking.openURL(paper.fileURL);
  }

  function attempt(paper) {
    router.push({ pathname: "/exam-start", params: { paper: paper.id } });
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return papers.filter((p) =>
      !q ||
      p.title?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      String(p.year || "").includes(q)
    );
  }, [papers, search]);

  const series = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TEST_SERIES.filter((s) => (category === "All" || s.exam === category) && (!q || s.name.toLowerCase().includes(q) || s.exam.toLowerCase().includes(q)));
  }, [category, search]);
  const testCount = series.reduce((n, s) => n + s.count, 0);

  const grouped = filtered.reduce((acc, paper) => {
    const key = paper.year || "General";
    if (!acc[key]) acc[key] = [];
    acc[key].push(paper);
    return acc;
  }, {});

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={[styles.header, { paddingTop: insets.top + 28 }]}>
        <View style={styles.inner}>
          <Text style={styles.headerTitle} accessibilityRole="header">Past Papers</Text>
          <Text style={styles.headerSubtitle}>Full-length tests with a timer and instant result, and practice papers you can download</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by title, exam, or year..."
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
            accessibilityLabel="Search past papers"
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
              <Text style={[styles.catText, category === cat && styles.catTextActive]}>{CATEGORY_LABEL[cat] || cat}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {series.length > 0 && (
          <View style={styles.yearSection}>
            <View style={styles.yearHeader}>
              <Text style={styles.yearTitle} accessibilityRole="header">Full-length tests</Text>
              <Text style={styles.yearCount}>{testCount} tests</Text>
            </View>
            <Text style={styles.seriesNote}>Written by FWF in the official test pattern. These are not official past papers.</Text>
            {series.map((s) => {
              const open = series.length === 1 || openSeries === s.key;
              return (
                <View key={s.key} style={[styles.seriesCard, shadowSm]}>
                  <Pressable
                    onPress={() => setOpenSeries(open ? null : s.key)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    accessibilityLabel={`${s.name}, ${s.count} tests`}
                    style={({ focused }) => [styles.seriesHead, focused && focusRing, webPress]}
                  >
                    <View style={styles.paperInfo}>
                      <Text style={styles.paperTitle}>{s.name}</Text>
                      <Text style={styles.paperMeta}>{s.count} full-length tests</Text>
                    </View>
                    <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={Colors.textMuted} />
                  </Pressable>
                  {open && (
                    <View style={styles.testGrid}>
                      {Array.from({ length: s.count }, (_, i) => i + 1).map((n) => (
                        <Pressable
                          key={n}
                          onPress={() => attempt({ id: seriesId(s.key, n) })}
                          accessibilityRole="button"
                          accessibilityLabel={`${s.name}, Test ${n}`}
                          style={({ hovered, pressed, focused }) => [styles.testBtn, hovered && { borderColor: Colors.orange }, pressed && { opacity: 0.8 }, focused && focusRing, webPress]}
                        >
                          <Text style={styles.testText}>Test {n}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {loading ? (
          <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} />
        ) : filtered.length === 0 ? (series.length > 0 ? null :
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="archive-outline" size={36} color={Colors.orange} />
            </View>
            <Text style={styles.emptyTitle}>No Past Papers Found</Text>
            <Text style={styles.emptySubtitle}>Check back soon or try another exam filter</Text>
          </View>
        ) : (
          Object.keys(grouped).sort((a, b) => String(b).localeCompare(String(a))).map((year) => (
            <View key={year} style={styles.yearSection}>
              <View style={styles.yearHeader}>
                <Text style={styles.yearTitle}>{year}</Text>
                <Text style={styles.yearCount}>{grouped[year].length} paper{grouped[year].length !== 1 ? "s" : ""}</Text>
              </View>
              {grouped[year].map((paper) => {
                const isSaved = savedIds.has(paper.id);
                return (
                  <Pressable
                    key={paper.id}
                    style={({ hovered, pressed, focused }) => [
                      styles.paperCard,
                      shadowSm,
                      hovered && { borderColor: Colors.orange + "66", transform: [{ translateY: -1 }] },
                      pressed && { opacity: 0.9 },
                      focused && focusRing,
                      webPress,
                    ]}
                    onPress={() => (paper.online ? attempt(paper) : openPdf(paper))}
                    accessibilityRole="button"
                    accessibilityLabel={(paper.online ? "Attempt online: " : "Download ") + paper.title}
                  >
                    <View style={styles.paperIcon}>
                      <Ionicons name="document-text-outline" size={22} color={Colors.error} />
                    </View>
                    <View style={styles.paperInfo}>
                      <Text style={styles.paperTitle}>{paper.title}</Text>
                      <Text style={styles.paperMeta}>{paper.category}{paper.year ? " • " + paper.year : ""}</Text>
                      {paper.description ? <Text style={styles.paperDesc} numberOfLines={2}>{paper.description}</Text> : null}
                      {paper.online ? (
                        <View style={styles.attemptBtn}>
                          <Ionicons name="play" size={13} color="#FFFFFF" />
                          <Text style={styles.attemptText}>Attempt online</Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Pressable
                        onPress={(e) => { e?.stopPropagation?.(); toggleBookmark(paper); }}
                        accessibilityRole="button"
                        accessibilityLabel={isSaved ? "Remove bookmark" : "Save past paper"}
                        style={({ focused }) => [styles.bmBtn, focused && focusRing, webPress]}
                      >
                        <Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={19} color={isSaved ? Colors.orange : Colors.textMuted} />
                      </Pressable>
                      {paper.fileURL ? (
                        <Pressable
                          onPress={(e) => { e?.stopPropagation?.(); openPdf(paper); }}
                          accessibilityRole="button"
                          accessibilityLabel={"Download PDF: " + paper.title}
                          style={({ focused }) => [styles.downloadBtn, focused && focusRing, webPress]}
                        >
                          <Ionicons name="download-outline" size={18} color="#FFFFFF" />
                        </Pressable>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))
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
  yearSection: { marginBottom: 20 },
  yearHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  yearTitle: { fontSize: 17, fontFamily: Fonts.headingBold, color: Colors.textPrimary },
  yearCount: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textMuted },
  seriesNote: { fontSize: 13, fontFamily: Fonts.regular, color: Colors.textSecondary, marginBottom: 10 },
  seriesCard: { backgroundColor: Colors.white, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: Colors.border },
  seriesHead: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 16 },
  testGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 14 },
  testBtn: { minWidth: 78, minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, borderRadius: 10, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.background },
  testText: { fontSize: 13, fontFamily: Fonts.semiBold, color: Colors.primary },
  paperCard: {
    flexDirection: "row", alignItems: "center", backgroundColor: Colors.white,
    borderRadius: 16, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: Colors.border,
  },
  paperIcon: {
    width: 46, height: 46, borderRadius: 13, backgroundColor: Colors.error + "15",
    alignItems: "center", justifyContent: "center", marginRight: 12,
  },
  paperInfo: { flex: 1 },
  paperTitle: { fontSize: 14, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  paperMeta: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 3 },
  paperDesc: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textMuted, marginTop: 3, lineHeight: 17 },
  attemptBtn: {
    flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", marginTop: 9,
    backgroundColor: Colors.primary, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 7,
  },
  attemptText: { fontSize: 13, fontFamily: Fonts.semiBold, color: "#FFFFFF" },
  bmBtn: { padding: 8, borderRadius: 10 },
  downloadBtn: {
    width: 38, height: 38, borderRadius: 11, backgroundColor: Colors.orange,
    alignItems: "center", justifyContent: "center",
  },
});
