import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { getCommunityPosts, deleteCommunityPost } from "../../firebase/admin";
import LoadError from "../../components/ui/LoadError";
import { timeAgo } from "../../utils/formatting";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { notify, confirmAction } from "../../utils/notify";

export default function AdminCommunity() {
  const router = useRouter();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    setLoadError(null);
    try { setPosts(await getCommunityPosts()); }
    catch (e) { console.log("Community admin error:", e); setLoadError(e); }
    finally { setLoading(false); }
  }

  function handleDelete(post) {
    confirmAction("Delete this post?", `"${post.title}" by ${post.authorName || "Anonymous"} will be removed for everyone. This cannot be undone.`, async () => {
      setDeletingId(post.id);
      try {
        await deleteCommunityPost(post.id);
        setPosts((list) => list.filter((p) => p.id !== post.id));
      } catch (e) {
        console.log("Community delete error:", e);
        notify("Error", "The post was not deleted. Check your internet and try again.");
      } finally { setDeletingId(null); }
    }, "Delete");
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace("/admin"))} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} accessibilityRole="header">Community</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} /> : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
          {loadError ? <LoadError error={loadError} onRetry={load} /> : posts.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="chatbubbles-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No community posts</Text>
            </View>
          ) : posts.map((post) => (
            <View key={post.id} style={styles.card}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.title}>{post.title}</Text>
                <Text style={styles.meta}>{post.authorName || "Anonymous"} • {post.category || "General"} • {timeAgo(post.createdAt)}</Text>
                <Text style={styles.content}>{post.content}</Text>
              </View>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(post)} disabled={!!deletingId} accessibilityRole="button" accessibilityLabel={`Delete post: ${post.title}`}>
                {deletingId === post.id ? <ActivityIndicator size="small" color={Colors.error} /> : <Ionicons name="trash-outline" size={18} color={Colors.error} />}
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingTop: 56, paddingBottom: 16, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerTitle: { color: "#FFFFFF", fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, flex: 1, textAlign: "center" },
  emptyBox: { alignItems: "center", paddingVertical: 60 },
  emptyText: { color: Colors.textSecondary, fontSize: Fonts.sizes.sm, marginTop: 12 },
  card: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: Colors.white, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Colors.border },
  title: { fontSize: Fonts.sizes.md, fontFamily: Fonts.bold, color: Colors.textPrimary },
  meta: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 2 },
  content: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textPrimary, marginTop: 8, lineHeight: 20 },
  deleteBtn: { width: 44, height: 44, borderRadius: 10, backgroundColor: Colors.error + "15", alignItems: "center", justifyContent: "center" },
});
