import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { useState, useEffect, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getUserBookmarks, removeBookmark } from "../../firebase/bookmarks";
import { useAuth } from "../../context/AuthContext";
import { RefreshableScrollView } from "../../components/ui/PullToRefresh";
import { EmptyState } from "../../components/ui/EmptyState";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, shadowSm, webPress } from "../../components/ui/Cards";

const TYPE_CONFIG = {
  note: { icon: "document-text-outline", color: "#20A779", label: "Note", route: "/notes" },
  mcq: { icon: "help-circle-outline", color: "#8B5CF6", label: "MCQ", route: "/mcqs" },
  paper: { icon: "archive-outline", color: "#F59E0B", label: "Past Paper", route: "/papers" },
  video: { icon: "play-circle-outline", color: "#EF4444", label: "Video", route: "/videos" },
  scholarship: { icon: "ribbon-outline", color: "#EC4899", label: "Scholarship", route: "/scholarships" },
};

export default function BookmarksScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const data = await getUserBookmarks(user.uid);
      setBookmarks(data);
    } catch (e) {
      console.log("Bookmarks error:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function handleRemove(itemId) {
    if (!user) return;
    setBookmarks((prev) => prev.filter((b) => b.itemId !== itemId));
    try {
      await removeBookmark(user.uid, itemId);
    } catch (e) {
      load();
    }
  }

  const TYPES = ["all", "note", "paper", "mcq", "video", "scholarship"];
  const filtered = filter === "all" ? bookmarks : bookmarks.filter((b) => b.type === filter);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 28 }]}>
        <View style={styles.inner}>
          <Text style={styles.headerTitle} accessibilityRole="header">Saved Resources</Text>
          <Text style={styles.headerSubtitle}>Quick access to your bookmarked notes, papers, MCQs, and scholarships</Text>
        </View>
      </View>

      <View style={styles.innerBody}>
        <View style={styles.filterRow}>
          {TYPES.map((t) => (
            <Pressable
              key={t}
              style={({ hovered, focused }) => [
                styles.filterChip,
                filter === t && styles.filterChipActive,
                hovered && filter !== t && { backgroundColor: Colors.hover },
                focused && focusRing,
                webPress,
              ]}
              onPress={() => setFilter(t)}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === t }}
            >
              <Text style={[styles.filterText, filter === t && styles.filterTextActive]}>
                {t === "all" ? "All" : TYPE_CONFIG[t]?.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} />
        ) : (
          <RefreshableScrollView
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(); }}
            contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          >
            {filtered.length === 0 ? (
              <EmptyState
                icon="bookmark-outline"
                title="No Saved Items Yet"
                subtitle="Save notes, MCQs, past papers, videos, or scholarships by tapping the bookmark icon."
                actionLabel="Browse Notes"
                onAction={() => router.push("/notes")}
              />
            ) : (
              filtered.map((item) => {
                const config = TYPE_CONFIG[item.type] || TYPE_CONFIG.note;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => router.push(config.route)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.title}, ${config.label}`}
                    style={({ hovered, focused }) => [
                      styles.card,
                      shadowSm,
                      hovered && { borderColor: Colors.orange + "66" },
                      focused && focusRing,
                      webPress,
                    ]}
                  >
                    <View style={[styles.iconBox, { backgroundColor: config.color + "18" }]}>
                      <Ionicons name={config.icon} size={22} color={config.color} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                      <View style={styles.metaRow}>
                        <View style={[styles.badge, { backgroundColor: config.color + "18" }]}>
                          <Text style={[styles.badgeText, { color: config.color }]}>{config.label}</Text>
                        </View>
                        {!!item.category && <Text style={styles.catText}>{item.category}</Text>}
                      </View>
                    </View>
                    <Pressable
                      onPress={(e) => {
                        e?.stopPropagation?.();
                        handleRemove(item.itemId);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.title} from bookmarks`}
                      style={({ focused }) => [styles.removeBtn, focused && focusRing, webPress]}
                    >
                      <Ionicons name="bookmark" size={20} color={Colors.orange} />
                    </Pressable>
                  </Pressable>
                );
              })
            )}
          </RefreshableScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingBottom: 26, paddingHorizontal: 20 },
  inner: { maxWidth: 1120, width: "100%", alignSelf: "center" },
  innerBody: { flex: 1, maxWidth: 1120, width: "100%", alignSelf: "center" },
  headerTitle: { color: "#FFFFFF", fontSize: 26, fontFamily: Fonts.headingBold },
  headerSubtitle: { color: "rgba(255,255,255,0.78)", fontSize: 14, fontFamily: Fonts.regular, marginTop: 4 },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingTop: 14 },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 13, fontFamily: Fonts.medium, color: Colors.textSecondary },
  filterTextActive: { color: "#FFFFFF" },
  card: {
    flexDirection: "row", alignItems: "center", backgroundColor: Colors.white,
    borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Colors.border,
  },
  iconBox: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", marginRight: 12 },
  title: { fontSize: 14, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 5 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 11, fontFamily: Fonts.semiBold },
  catText: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textMuted },
  removeBtn: { padding: 8, borderRadius: 8 },
});
