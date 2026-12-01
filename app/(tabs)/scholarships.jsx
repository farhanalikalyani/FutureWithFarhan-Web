import { useState, useEffect, useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { collection, getDocs, query, orderBy, limit } from "firebase/firestore";
import { db } from "../../firebase/config";
import { useAuth } from "../../context/AuthContext";
import { addBookmark, removeBookmark, getUserBookmarks } from "../../firebase/bookmarks";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { EmptyBlock, Skeleton, shadowSm, webPress, focusRing } from "../../components/ui/Cards";
import { notify } from "../../utils/notify";

const TYPES = ["All", "Need Based", "Merit Based", "International", "Government", "Private"];
const TYPE_COLORS = {
  "Need Based": Colors.success,
  "Merit Based": Colors.info,
  International: "#8B5CF6",
  Government: Colors.primary,
  Private: Colors.orange,
};

export default function ScholarshipsScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    loadScholarships();
  }, [user]);

  async function loadScholarships() {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, "scholarships"), orderBy("createdAt", "desc"), limit(100)));
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      if (user) {
        const bms = await getUserBookmarks(user.uid, "scholarship").catch(() => []);
        setSavedIds(new Set(bms.map((b) => b.itemId)));
      }
    } catch (e) {
      console.log("Scholarships error:", e);
    } finally {
      setLoading(false);
    }
  }

  async function toggleBookmark(item) {
    if (!user) {
      notify("Sign in required", "Please sign in to save scholarships.");
      return;
    }
    const isSaved = savedIds.has(item.id);
    const next = new Set(savedIds);
    if (isSaved) next.delete(item.id);
    else next.add(item.id);
    setSavedIds(next);
    try {
      if (isSaved) {
        await removeBookmark(user.uid, item.id);
      } else {
        await addBookmark(user.uid, {
          id: item.id,
          type: "scholarship",
          title: item.name,
          category: item.type || "Scholarship",
        });
      }
    } catch (e) {
      setSavedIds(savedIds);
      notify("Error", "Could not update bookmark.");
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((s) => {
      const matchType = type === "All" || s.type === type;
      const matchQuery =
        !q ||
        s.name?.toLowerCase().includes(q) ||
        s.organization?.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [items, type, search]);

  return (
    <>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { paddingTop: insets.top + 28 }]}>
          <View style={styles.inner}>
            <Text style={styles.headerTitle} accessibilityRole="header">Scholarship Hub</Text>
            <Text style={styles.headerSubtitle}>
              Discover need-based, merit-based, and international funding opportunities
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.searchRow}>
            <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search scholarships or organizations..."
              placeholderTextColor={Colors.textMuted}
              value={search}
              onChangeText={setSearch}
              accessibilityLabel="Search scholarships"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} accessibilityRole="button" accessibilityLabel="Clear search" style={webPress}>
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </Pressable>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
            {TYPES.map((t) => (
              <Pressable
                key={t}
                onPress={() => setType(t)}
                accessibilityRole="button"
                accessibilityState={{ selected: type === t }}
                style={({ hovered, focused }) => [
                  styles.catChip,
                  type === t && styles.catChipActive,
                  hovered && type !== t && { backgroundColor: Colors.hover },
                  focused && focusRing,
                  webPress,
                ]}
              >
                <Text style={[styles.catText, type === t && styles.catTextActive]}>{t}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {loading ? (
            <View style={{ gap: 12 }}>
              <Skeleton height={130} radius={18} />
              <Skeleton height={130} radius={18} />
              <Skeleton height={130} radius={18} />
            </View>
          ) : filtered.length === 0 ? (
            <EmptyBlock
              icon="ribbon-outline"
              title="No Scholarships Found"
              text={items.length === 0 ? "Scholarships added by the FWF team will appear here." : "Try clearing your search or choosing another category."}
            />
          ) : (
            filtered.map((s) => {
              const badgeColor = TYPE_COLORS[s.type] || Colors.primary;
              const isSaved = savedIds.has(s.id);
              return (
                <Pressable
                  key={s.id}
                  onPress={() => setSelected(s)}
                  accessibilityRole="button"
                  accessibilityLabel={`${s.name}, ${s.type || "Scholarship"}`}
                  style={({ hovered, pressed, focused }) => [
                    styles.card,
                    shadowSm,
                    hovered && { borderColor: Colors.orange + "66", transform: [{ translateY: -1 }] },
                    pressed && { opacity: 0.92 },
                    focused && focusRing,
                    webPress,
                  ]}
                >
                  <View style={styles.cardTop}>
                    <View style={[styles.typeBadge, { backgroundColor: badgeColor + "18" }]}>
                      <Text style={[styles.typeText, { color: badgeColor }]}>{s.type || "Scholarship"}</Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      {!!s.amount && <Text style={styles.amount}>{s.amount}</Text>}
                      <Pressable
                        onPress={(e) => {
                          e?.stopPropagation?.();
                          toggleBookmark(s);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={isSaved ? "Remove bookmark" : "Save scholarship"}
                        style={({ focused }) => [styles.bmBtn, focused && focusRing, webPress]}
                      >
                        <Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={19} color={isSaved ? Colors.orange : Colors.textMuted} />
                      </Pressable>
                    </View>
                  </View>

                  <Text style={styles.name}>{s.name}</Text>
                  {!!s.organization && <Text style={styles.org}>{s.organization}</Text>}
                  {!!s.description && <Text style={styles.desc} numberOfLines={2}>{s.description}</Text>}

                  <View style={styles.cardFooter}>
                    <View style={styles.deadlineRow}>
                      <Ionicons name="calendar-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.deadline}>{s.deadline ? `Deadline: ${s.deadline}` : "Open / Rolling"}</Text>
                    </View>
                    <View style={styles.viewPill}>
                      <Text style={styles.viewPillText}>View Details</Text>
                      <Ionicons name="arrow-forward" size={13} color="#FFFFFF" />
                    </View>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>

      <Modal visible={!!selected} animationType="fade" transparent onRequestClose={() => setSelected(null)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={2}>{selected?.name}</Text>
              <Pressable onPress={() => setSelected(null)} accessibilityRole="button" accessibilityLabel="Close details" style={({ focused }) => [focused && focusRing, webPress]}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {!!selected?.organization && (
                <Text style={styles.modalOrg}>{selected.organization}</Text>
              )}
              <View style={styles.metaChips}>
                {!!selected?.type && (
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>{selected.type}</Text>
                  </View>
                )}
                {!!selected?.amount && (
                  <View style={[styles.metaChip, { backgroundColor: Colors.cream }]}>
                    <Text style={[styles.metaChipText, { color: Colors.orange }]}>{selected.amount}</Text>
                  </View>
                )}
                {!!selected?.deadline && (
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>Deadline: {selected.deadline}</Text>
                  </View>
                )}
              </View>

              {!!selected?.description && (
                <View style={styles.detailBlock}>
                  <Text style={styles.detailLabel}>Overview</Text>
                  <Text style={styles.detailText}>{selected.description}</Text>
                </View>
              )}

              {!!selected?.eligibility && (
                <View style={styles.detailBlock}>
                  <Text style={styles.detailLabel}>Eligibility Criteria</Text>
                  <Text style={styles.detailText}>{selected.eligibility}</Text>
                </View>
              )}

              {!!selected?.applyLink && (
                <Pressable
                  onPress={() => Linking.openURL(selected.applyLink)}
                  accessibilityRole="button"
                  accessibilityLabel="Apply on official portal"
                  style={({ hovered, focused }) => [
                    styles.applyBtn,
                    hovered && { backgroundColor: Colors.orangeDark },
                    focused && focusRing,
                    webPress,
                  ]}
                >
                  <Text style={styles.applyText}>Apply / Official Portal</Text>
                  <Ionicons name="open-outline" size={17} color="#FFFFFF" />
                </Pressable>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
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
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: 14, height: 48, marginBottom: 14,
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
  card: {
    backgroundColor: Colors.white, borderRadius: 18, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  typeText: { fontSize: 12, fontFamily: Fonts.semiBold },
  amount: { fontSize: 13, fontFamily: Fonts.bold, color: Colors.primary },
  bmBtn: { padding: 4, borderRadius: 8 },
  name: { fontSize: 16, fontFamily: Fonts.heading, color: Colors.textPrimary },
  org: { fontSize: 13, fontFamily: Fonts.medium, color: Colors.orange, marginTop: 2 },
  desc: { fontSize: 13, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 6, lineHeight: 19 },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 14, gap: 10 },
  deadlineRow: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  deadline: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textSecondary },
  viewPill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: Colors.orange, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  viewPillText: { color: "#FFFFFF", fontSize: 12, fontFamily: Fonts.semiBold },
  backdrop: { flex: 1, backgroundColor: "rgba(15,38,48,0.5)", alignItems: "center", justifyContent: "center", padding: 16 },
  modalCard: { width: "100%", maxWidth: 540, maxHeight: "88%", backgroundColor: Colors.white, borderRadius: 22, padding: 20 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 8 },
  modalTitle: { flex: 1, fontSize: 20, fontFamily: Fonts.headingBold, color: Colors.textPrimary },
  modalOrg: { fontSize: 14, fontFamily: Fonts.semiBold, color: Colors.orange, marginBottom: 12 },
  metaChips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  metaChip: { backgroundColor: Colors.background, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: Colors.border },
  metaChipText: { fontSize: 12, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  detailBlock: { marginBottom: 14 },
  detailLabel: { fontSize: 13, fontFamily: Fonts.heading, color: Colors.textPrimary, marginBottom: 4 },
  detailText: { fontSize: 14, fontFamily: Fonts.regular, color: Colors.textSecondary, lineHeight: 21 },
  applyBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: Colors.orange, borderRadius: 14, height: 48, marginTop: 8 },
  applyText: { color: "#FFFFFF", fontSize: 15, fontFamily: Fonts.semiBold },
});
