import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Linking, Platform } from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { logOpen } from "../../utils/activityLog";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "../../firebase/config";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

const CATEGORIES = ["All", "MDCAT", "ECAT", "NTS", "CSS", "PPSC", "FPSC"];

const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;

export default function PastPapersScreen() {
  const { user } = useAuth();
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");

  useEffect(() => { loadPapers(); }, [category]);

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
      setPapers(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.log("Papers error:", e);
    } finally {
      setLoading(false);
    }
  }

  const grouped = papers.reduce((acc, paper) => {
    const key = paper.year || "Unknown";
    if (!acc[key]) acc[key] = [];
    acc[key].push(paper);
    return acc;
  }, {});

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Past Papers</Text>
        <Text style={styles.headerSubtitle}>Practice with previous exam papers</Text>
      </View>

      <View style={styles.body}>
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
        ) : papers.length === 0 ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="archive-outline" size={36} color={Colors.orange} />
            </View>
            <Text style={styles.emptyTitle}>No Past Papers Yet</Text>
            <Text style={styles.emptySubtitle}>Admin will upload papers soon</Text>
          </View>
        ) : (
          Object.keys(grouped).sort((a, b) => b - a).map(year => (
            <View key={year} style={styles.yearSection}>
              <View style={styles.yearHeader}>
                <Text style={styles.yearTitle}>{year}</Text>
                <Text style={styles.yearCount}>{grouped[year].length} paper{grouped[year].length !== 1 ? "s" : ""}</Text>
              </View>
              {grouped[year].map(paper => (
                <Pressable
                  key={paper.id}
                  style={({ hovered, pressed, focused }) => [
                    styles.paperCard,
                    hovered && { shadowOpacity: 0.1, transform: [{ translateY: -1 }] },
                    pressed && { opacity: 0.9 },
                    focused && { outlineWidth: 2, outlineStyle: "solid", outlineColor: Colors.orange, outlineOffset: 2 },
                    webPress,
                  ]}
                  onPress={() => { if (paper.fileURL) { logOpen(user ? user.uid : null, { route: "papers", title: paper.title, subject: paper.category, url: paper.fileURL }); Linking.openURL(paper.fileURL); } }}
                  accessibilityRole="button"
                  accessibilityLabel={"Download " + paper.title}
                >
                  <View style={styles.paperIcon}>
                    <Ionicons name="document-text-outline" size={22} color={Colors.error} />
                  </View>
                  <View style={styles.paperInfo}>
                    <Text style={styles.paperTitle}>{paper.title}</Text>
                    <Text style={styles.paperMeta}>{paper.category}{paper.year ? " • " + paper.year : ""}</Text>
                    {paper.description ? <Text style={styles.paperDesc} numberOfLines={2}>{paper.description}</Text> : null}
                  </View>
                  <View style={styles.downloadBtn}>
                    <Ionicons name="download-outline" size={18} color={Colors.white} />
                  </View>
                </Pressable>
              ))}
            </View>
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
  yearSection: { marginBottom: 20 },
  yearHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  yearTitle: { fontSize: 17, fontFamily: Fonts.headingBold, color: Colors.textPrimary },
  yearCount: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textMuted },
  paperCard: {
    flexDirection: "row", alignItems: "center", backgroundColor: Colors.white,
    borderRadius: 16, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: Colors.border,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  paperIcon: {
    width: 46, height: 46, borderRadius: 13, backgroundColor: Colors.error + "15",
    alignItems: "center", justifyContent: "center", marginRight: 12,
  },
  paperInfo: { flex: 1 },
  paperTitle: { fontSize: 14, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  paperMeta: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 3 },
  paperDesc: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textMuted, marginTop: 3, lineHeight: 17 },
  downloadBtn: {
    width: 38, height: 38, borderRadius: 11, backgroundColor: Colors.orange,
    alignItems: "center", justifyContent: "center", marginLeft: 8,
  },
});
