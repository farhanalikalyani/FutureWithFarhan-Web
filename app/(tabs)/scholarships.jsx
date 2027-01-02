import { useState, useEffect, useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Modal, Linking } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { db } from "../../firebase/config";
import { useAuth } from "../../context/AuthContext";
import { addBookmark, removeBookmark, getUserBookmarks } from "../../firebase/bookmarks";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import LoadError from "../../components/ui/LoadError";
import { EmptyBlock, Skeleton, shadowSm, webPress, focusRing } from "../../components/ui/Cards";
import { notify } from "../../utils/notify";
import { doc, setDoc } from "firebase/firestore";
import * as read from "../../firebase/read";
import { matchScholarship, verification } from "../../utils/insights";
import { LEVELS, PROVINCES, FIELDS } from "../../constants/eligibility";

const MATCH = {
  match: { label: "You match", color: Colors.success, icon: "checkmark-circle" },
  partial: { label: "Possible match", color: Colors.warning, icon: "help-circle" },
  no: { label: "Not eligible", color: Colors.error, icon: "close-circle" },
  check: { label: "Read criteria", color: Colors.textMuted, icon: "document-text-outline" },
  closed: { label: "Closed", color: Colors.textMuted, icon: "lock-closed-outline" },
};

const TYPES = ["All", "Need Based", "Merit Based", "International", "Government", "Private"];
const TYPE_COLORS = {
  "Need Based": Colors.success,
  "Merit Based": Colors.info,
  International: "#8B5CF6",
  Government: Colors.primary,
  Private: Colors.orange,
};

// Nearest deadline first, then those without a date.
const byDeadline = (a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999");

export default function ScholarshipsScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [type, setType] = useState("All");
  // ?search=LUMS opens the scholarship found by the search on Home.
  const params = useLocalSearchParams();
  const linked = typeof params.search === "string" ? params.search : "";
  const [search, setSearch] = useState("");
  useEffect(() => { setSearch(linked); if (linked) setShowClosed(true); }, [linked]);
  const [selected, setSelected] = useState(null);
  const [elig, setElig] = useState({});
  const [showElig, setShowElig] = useState(false);
  const [onlyMatches, setOnlyMatches] = useState(false);
  const [showClosed, setShowClosed] = useState(false);

  useEffect(() => {
    loadScholarships();
  }, [user]);

  async function loadScholarships() {
    setLoading(true);
    setLoadError(null);
    try {
      const snap = await read.getDocs(read.query(read.collection(read.rdb, "scholarships"), read.orderBy("createdAt", "desc"), read.limit(100)));
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byDeadline));
      if (user) {
        const prof = await read.getDoc(read.doc(read.rdb, "users", user.uid)).catch(() => null);
        if (prof && prof.exists() && prof.data().eligibility) setElig(prof.data().eligibility);
        const bms = await getUserBookmarks(user.uid, "scholarship").catch(() => []);
        setSavedIds(new Set(bms.map((b) => b.itemId)));
      }
    } catch (e) {
      console.log("Scholarships error:", e);
      setLoadError(e);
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

  async function saveElig(next) {
    setElig(next);
    if (!user) return;
    try {
      await setDoc(doc(db, "users", user.uid), { eligibility: next }, { merge: true });
    } catch (e) {
      notify("Error", "Could not save your details.");
    }
  }

  const matches = useMemo(() => Object.fromEntries(items.map((s) => [s.id, matchScholarship(s, elig)])), [items, elig]);
  const hasElig = Object.values(elig || {}).some((v) => v !== "" && v != null);
  const closedCount = items.filter((s) => matches[s.id]?.status === "closed").length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((s) => {
      const st = matches[s.id]?.status;
      if (st === "closed" && !showClosed) return false;
      if (onlyMatches && st !== "match" && st !== "partial") return false;
      const matchType = type === "All" || s.type === type;
      const matchQuery =
        !q ||
        s.name?.toLowerCase().includes(q) ||
        s.organization?.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [items, type, search, matches, onlyMatches, showClosed]);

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

          <View style={styles.eligBox}>
            <Pressable onPress={() => setShowElig(!showElig)} style={[styles.eligHead, webPress]} accessibilityRole="button" accessibilityState={{ expanded: showElig }}>
              <Ionicons name="person-circle-outline" size={20} color={Colors.primary} />
              <Text style={styles.eligTitle}>
                {hasElig ? `Matching for: ${[elig.level, elig.marks ? elig.marks + "%" : null, elig.province, elig.field].filter(Boolean).join(" · ") || "your details"}` : "Add your details to see which scholarships you match"}
              </Text>
              <Ionicons name={showElig ? "chevron-up" : "chevron-down"} size={18} color={Colors.textMuted} />
            </Pressable>
            {showElig && (
              <View style={{ gap: 10, marginTop: 10 }}>
                <ChipPick label="Level" options={LEVELS} value={elig.level} onChange={(v) => saveElig({ ...elig, level: v })} />
                <View>
                  <Text style={styles.eligLabel}>Latest marks (%)</Text>
                  <TextInput style={styles.eligInput} keyboardType="numeric" placeholder="e.g. 82" placeholderTextColor={Colors.textMuted}
                    value={elig.marks == null ? "" : String(elig.marks)}
                    onChangeText={(v) => { const n = v.replace(/[^0-9.]/g, ""); setElig({ ...elig, marks: n }); }}
                    onBlur={() => saveElig({ ...elig, marks: elig.marks === "" ? "" : Math.min(100, Number(elig.marks)) })} />
                </View>
                <ChipPick label="Province / region" options={PROVINCES} value={elig.province} onChange={(v) => saveElig({ ...elig, province: v })} />
                <ChipPick label="Field" options={FIELDS.filter((f) => f !== "Any")} value={elig.field} onChange={(v) => saveElig({ ...elig, field: v })} />
                <ChipPick label="Do you need financial support?" options={["Yes", "No"]} value={elig.needBased === true ? "Yes" : elig.needBased === false ? "No" : ""}
                  onChange={(v) => saveElig({ ...elig, needBased: v === "" ? "" : v === "Yes" })} />
                <Text style={styles.eligNote}>Saved to your profile. Matching is a guide only: always confirm eligibility on the official page.</Text>
              </View>
            )}
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
            <Pressable onPress={() => setOnlyMatches(!onlyMatches)} style={[styles.catChip, onlyMatches && styles.catChipActive, webPress]} accessibilityRole="checkbox" accessibilityState={{ checked: onlyMatches }}>
              <Text style={[styles.catText, onlyMatches && styles.catTextActive]}>Matches me</Text>
            </Pressable>
            {closedCount > 0 && (
              <Pressable onPress={() => setShowClosed(!showClosed)} style={[styles.catChip, showClosed && styles.catChipActive, webPress]} accessibilityRole="checkbox" accessibilityState={{ checked: showClosed }}>
                <Text style={[styles.catText, showClosed && styles.catTextActive]}>Show closed ({closedCount})</Text>
              </Pressable>
            )}
          </View>

          {loading ? (
            <View style={{ gap: 12 }}>
              <Skeleton height={130} radius={18} />
              <Skeleton height={130} radius={18} />
              <Skeleton height={130} radius={18} />
            </View>
          ) : loadError ? (
            <LoadError error={loadError} onRetry={loadScholarships} />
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
                  {(() => {
                    const m = MATCH[matches[s.id]?.status || "check"];
                    const v = verification(s);
                    return (
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 4 }}>
                        <View style={styles.inlineBadge}><Ionicons name={m.icon} size={14} color={m.color} /><Text style={[styles.inlineBadgeText, { color: m.color }]}>{m.label}</Text></View>
                        <View style={styles.inlineBadge}>
                          <Ionicons name={v.state === "verified" ? "shield-checkmark-outline" : "alert-circle-outline"} size={14} color={v.state === "verified" ? Colors.success : Colors.textMuted} />
                          <Text style={[styles.inlineBadgeText, { color: v.state === "verified" ? Colors.success : Colors.textMuted }]}>{v.state === "verified" ? "Checked " + s.checkedOn : v.state === "stale" ? "Needs re-check" : "Not verified"}</Text>
                        </View>
                      </View>
                    );
                  })()}
                  {!!s.organization && <Text style={styles.org}>{s.organization}</Text>}
                  {!!s.description && <Text style={styles.desc} numberOfLines={2}>{s.description}</Text>}

                  <View style={styles.cardFooter}>
                    <View style={styles.deadlineRow}>
                      <Ionicons name="calendar-outline" size={14} color={Colors.textMuted} />
                      <Text style={styles.deadline}>{s.deadline ? `Deadline: ${s.deadline}` : "Dates: check official page"}</Text>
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
                    <Text style={[styles.metaChipText, { color: Colors.orangeText }]}>{selected.amount}</Text>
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

              {!!selected && (
                <View style={styles.detailBlock}>
                  <Text style={styles.detailLabel}>Your match</Text>
                  {matches[selected.id]?.reasons.map((r, i) => (
                    <View key={i} style={{ flexDirection: "row", gap: 6, alignItems: "flex-start", marginBottom: 4 }}>
                      <Ionicons name={r.ok === true ? "checkmark-circle" : r.ok === false ? "close-circle" : "help-circle"} size={16} color={r.ok === true ? Colors.success : r.ok === false ? Colors.error : Colors.textMuted} />
                      <Text style={[styles.detailText, { flex: 1 }]}>{r.text}</Text>
                    </View>
                  ))}
                  <Text style={[styles.detailText, { marginTop: 6 }]}>{verification(selected).text}</Text>
                  {!!verification(selected).source && (
                    <Pressable onPress={() => Linking.openURL(verification(selected).source)} accessibilityRole="link" style={webPress}>
                      <Text style={{ color: Colors.primary, fontFamily: Fonts.semiBold, marginTop: 4 }}>Open the official source</Text>
                    </Pressable>
                  )}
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
                    hovered && { backgroundColor: Colors.actionHover },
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

function ChipPick({ label, options, value, onChange }) {
  return (
    <View>
      <Text style={styles.eligLabel}>{label}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {options.map((o) => (
          <Pressable key={o} onPress={() => onChange(value === o ? "" : o)} style={[styles.catChip, { marginRight: 0 }, value === o && styles.catChipActive, webPress]}
            accessibilityRole="radio" accessibilityLabel={`${label}: ${o}`} accessibilityState={{ checked: value === o }}>
            <Text style={[styles.catText, value === o && styles.catTextActive]}>{o}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  eligBox: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, padding: 12, marginBottom: 12 },
  eligHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  eligTitle: { flex: 1, fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  eligLabel: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.semiBold, color: Colors.textSecondary, marginBottom: 6 },
  eligInput: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, maxWidth: 160, color: Colors.textPrimary, fontSize: Fonts.sizes.sm },
  eligNote: { fontSize: Fonts.sizes.xs, color: Colors.textMuted },
  inlineBadge: { flexDirection: "row", alignItems: "center", gap: 4 },
  inlineBadgeText: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.semiBold },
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
  org: { fontSize: 13, fontFamily: Fonts.medium, color: Colors.orangeText, marginTop: 2 },
  desc: { fontSize: 13, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 6, lineHeight: 19 },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 14, gap: 10 },
  deadlineRow: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  deadline: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textSecondary },
  viewPill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: Colors.action, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  viewPillText: { color: "#FFFFFF", fontSize: 12, fontFamily: Fonts.semiBold },
  backdrop: { flex: 1, backgroundColor: "rgba(15,38,48,0.5)", alignItems: "center", justifyContent: "center", padding: 16 },
  modalCard: { width: "100%", maxWidth: 540, maxHeight: "88%", backgroundColor: Colors.white, borderRadius: 22, padding: 20 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 8 },
  modalTitle: { flex: 1, fontSize: 20, fontFamily: Fonts.headingBold, color: Colors.textPrimary },
  modalOrg: { fontSize: 14, fontFamily: Fonts.semiBold, color: Colors.orangeText, marginBottom: 12 },
  metaChips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  metaChip: { backgroundColor: Colors.background, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: Colors.border },
  metaChipText: { fontSize: 12, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  detailBlock: { marginBottom: 14 },
  detailLabel: { fontSize: 13, fontFamily: Fonts.heading, color: Colors.textPrimary, marginBottom: 4 },
  detailText: { fontSize: 14, fontFamily: Fonts.regular, color: Colors.textSecondary, lineHeight: 21 },
  applyBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: Colors.action, borderRadius: 14, height: 48, marginTop: 8 },
  applyText: { color: "#FFFFFF", fontSize: 15, fontFamily: Fonts.semiBold },
});
