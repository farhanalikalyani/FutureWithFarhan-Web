import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Linking, TextInput, Platform } from "react-native";
import { useState, useEffect, useMemo } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { logOpen } from "../../utils/activityLog";
import { addBookmark, removeBookmark, getUserBookmarks } from "../../firebase/bookmarks";
import { collection, getDocs, query, where, orderBy } from "../../firebase/read";
import { rdb as db } from "../../firebase/read";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import LoadError from "../../components/ui/LoadError";
import SignInPrompt from "../../components/ui/SignInPrompt";
import { focusRing, shadowSm } from "../../components/ui/Cards";
import { notify } from "../../utils/notify";

const CATEGORIES = ["All", "MDCAT", "ECAT", "NTS", "CSS", "General"];
const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;

export default function VideosScreen() {
  const { user, loading: authLoading } = useAuth();
  const insets = useSafeAreaInsets();
  const [videos, setVideos] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => { loadVideos(); }, [category, user]);

  async function loadVideos() {
    setLoading(true);
    setLoadError(null);
    try {
      let q;
      if (category === "All") {
        q = query(collection(db, "videos"), orderBy("createdAt", "desc"));
      } else {
        q = query(collection(db, "videos"), where("category", "==", category));
      }
      const snapshot = await getDocs(q);
      setVideos(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      if (user) {
        const bms = await getUserBookmarks(user.uid, "video").catch(() => []);
        setSavedIds(new Set(bms.map((b) => b.itemId)));
      }
    } catch (e) {
      console.log("Videos error:", e);
      setLoadError(e);
    } finally {
      setLoading(false);
    }
  }

  async function toggleBookmark(video) {
    if (!user) { notify("Sign in required", "Please sign in to save videos."); return; }
    const isSaved = savedIds.has(video.id);
    const next = new Set(savedIds);
    if (isSaved) next.delete(video.id);
    else next.add(video.id);
    setSavedIds(next);
    try {
      if (isSaved) await removeBookmark(user.uid, video.id);
      else await addBookmark(user.uid, { id: video.id, type: "video", title: video.title, category: video.category || video.subject || "" });
    } catch (e) {
      setSavedIds(savedIds);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos.filter((v) =>
      !q ||
      v.title?.toLowerCase().includes(q) ||
      v.subject?.toLowerCase().includes(q) ||
      v.instructor?.toLowerCase().includes(q)
    );
  }, [videos, search]);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={[styles.header, { paddingTop: insets.top + 28 }]}>
        <View style={styles.inner}>
          <Text style={styles.headerTitle} accessibilityRole="header">Video Lectures</Text>
          <Text style={styles.headerSubtitle}>Learn from structured video lessons by subject and exam</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search lectures, subjects, or instructors..."
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
            accessibilityLabel="Search video lectures"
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
          <SignInPrompt icon="play-circle-outline" title="Log in to open Videos" text="Accounts are free, and your progress is saved." />
        ) : loading ? (
          <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} />
        ) : loadError ? (
          <LoadError error={loadError} onRetry={loadVideos} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="play-circle-outline" size={38} color={Colors.orange} />
            </View>
            <Text style={styles.emptyTitle}>No Videos Found</Text>
            <Text style={styles.emptySubtitle}>Check back soon or select a different exam category</Text>
          </View>
        ) : (
          filtered.map((video) => {
            const isSaved = savedIds.has(video.id);
            return (
              <Pressable
                key={video.id}
                style={({ hovered, pressed, focused }) => [
                  styles.videoCard,
                  shadowSm,
                  hovered && { borderColor: Colors.orange + "66", transform: [{ translateY: -1 }] },
                  pressed && { opacity: 0.9 },
                  focused && focusRing,
                  webPress,
                ]}
                onPress={() => {
                  if (video.url) {
                    logOpen(user ? user.uid : null, { route: "videos", title: video.title, subject: video.subject, url: video.url });
                    Linking.openURL(video.url);
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel={"Watch " + video.title}
              >
                <View style={styles.thumbnail}>
                  <Ionicons name="play-circle" size={34} color="#FFFFFF" />
                </View>
                <View style={styles.videoInfo}>
                  <Text style={styles.videoTitle} numberOfLines={2}>{video.title}</Text>
                  <Text style={styles.videoMeta}>{video.subject} • {video.category}</Text>
                  <View style={styles.metaRow}>
                    {video.instructor ? (
                      <View style={styles.metaTag}>
                        <Ionicons name="person-outline" size={12} color={Colors.textMuted} />
                        <Text style={styles.metaTagText}>{video.instructor}</Text>
                      </View>
                    ) : null}
                    {video.duration ? (
                      <View style={styles.metaTag}>
                        <Ionicons name="time-outline" size={12} color={Colors.textMuted} />
                        <Text style={styles.metaTagText}>{video.duration}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <Pressable
                  onPress={(e) => { e?.stopPropagation?.(); toggleBookmark(video); }}
                  accessibilityRole="button"
                  accessibilityLabel={isSaved ? "Remove bookmark" : "Save video"}
                  style={({ focused }) => [styles.bmBtn, focused && focusRing, webPress]}
                >
                  <Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={19} color={isSaved ? Colors.orange : Colors.textMuted} />
                </Pressable>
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
  videoCard: {
    flexDirection: "row", alignItems: "center", backgroundColor: Colors.white,
    borderRadius: 16, overflow: "hidden", marginBottom: 12,
    borderWidth: 1, borderColor: Colors.border, paddingRight: 10,
  },
  thumbnail: { width: 92, height: 86, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  videoInfo: { flex: 1, padding: 12 },
  videoTitle: { fontSize: 14, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  videoMeta: { fontSize: 12, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 3 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 6 },
  metaTag: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaTagText: { fontSize: 11, fontFamily: Fonts.medium, color: Colors.textMuted },
  bmBtn: { padding: 8, borderRadius: 10 },
});
