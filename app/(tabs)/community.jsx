import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, ActivityIndicator } from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { addPost, getPost, getPosts, likePost as sendLike } from "../../firebase/community";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import LoadError from "../../components/ui/LoadError";
import { notify } from "../../utils/notify";
import WhatsAppCard from "../../components/community/WhatsAppCard";
import PostThread from "../../components/community/PostThread";
import SharePost from "../../components/community/SharePost";
import { timeAgo } from "../../utils/formatting";

const CATEGORIES = ["All", "MDCAT", "ECAT", "CSS", "Scholarships", "University", "Career", "General"];
const TAGS_COLOR = { MDCAT: "#EF4444", ECAT: "#3B82F6", CSS: "#10B981", Scholarships: "#F5A623", University: "#8B5CF6", Career: "#EC4899", General: "#14B8A6" };

export default function CommunityScreen() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { post: linkedId } = useLocalSearchParams();
  const [openPost, setOpenPost] = useState(null);
  const [sharing, setSharing] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [category, setCategory] = useState("All");
  const [showPost, setShowPost] = useState(false);
  const [form, setForm] = useState({ title: "", content: "", category: "General" });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => { if (user) loadPosts(); }, [user?.uid]);

  // A shared link (/community?post=...) opens that post.
  useEffect(() => {
    if (!user || typeof linkedId !== "string" || !linkedId) return;
    let active = true;
    getPost(linkedId)
      .then((p) => { if (active) { if (p) setOpenPost(p); else { notify("Post not found", "This post was removed."); router.setParams({ post: undefined }); } } })
      .catch((e) => { console.log("Shared post error:", e); if (active) notify("Error", "This post could not be opened. Check your internet and try again."); });
    return () => { active = false; };
  }, [user?.uid, linkedId]);

  function closePost() {
    setOpenPost(null);
    if (linkedId) router.setParams({ post: undefined });
  }

  function changeCount(id, by) {
    setPosts((list) => list.map((p) => (p.id === id ? { ...p, replies: Math.max(0, (p.replies || 0) + by) } : p)));
  }

  async function loadPosts() {
    setLoading(true);
    setLoadError(null);
    try {
      setPosts(await getPosts());
    } catch (e) { console.log(e); setLoadError(e); }
    finally { setLoading(false); }
  }

  async function submitPost() {
    if (!form.title || !form.content) { notify("Error", "Title and content required"); return; }
    setSaving(true);
    try {
      await addPost(form, user);
      setShowPost(false);
      setForm({ title: "", content: "", category: "General" });
      loadPosts();
    } catch (e) { notify("Error", "Failed to post"); }
    finally { setSaving(false); }
  }

  async function likePost(id) {
    try {
      await sendLike(id);
      setPosts(posts.map(p => p.id === id ? { ...p, likes: (p.likes || 0) + 1 } : p));
    } catch (e) { console.log(e); }
  }

  const filtered = posts.filter(p => {
    const matchCat = category === "All" || p.category === category;
    const matchSearch = p.title?.toLowerCase().includes(search.toLowerCase()) || p.content?.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  if (!authLoading && !user) {
    return (
      <View style={[styles.container, styles.emptyBox, { justifyContent: "center", paddingHorizontal: 24 }]}>
        <Ionicons name="chatbubbles-outline" size={56} color={Colors.textMuted} />
        <Text style={styles.emptyTitle}>{linkedId ? "Log in to read this post" : "Log in to join the community"}</Text>
        <Text style={styles.emptySubtitle}>Ask questions and help other students. It is free.</Text>
        <TouchableOpacity style={styles.startBtn} accessibilityRole="button" onPress={() => router.replace({ pathname: "/(auth)/login", params: typeof linkedId === "string" ? { post: linkedId } : {} })}>
          <Text style={styles.startBtnText}>Log in</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* One scroll for the whole page, so the header and WhatsApp card never squeeze the posts on a small screen */}
      <ScrollView keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Community 👥</Text>
        <Text style={styles.headerSubtitle}>Ask questions, share resources, help each other</Text>
      </View>

      <View style={styles.body}>
        <WhatsAppCard compact style={{ marginBottom: 14 }} />
        <View style={styles.topRow}>
          <View style={styles.searchRow}>
            <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
            <TextInput style={styles.searchInput} placeholder="Search discussions..." value={search} onChangeText={setSearch} placeholderTextColor={Colors.textMuted} />
          </View>
          <TouchableOpacity style={styles.postBtn} onPress={() => setShowPost(true)}>
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.postBtnText}>Post</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity key={cat} style={[styles.catChip, category === cat && styles.catChipActive]} onPress={() => setCategory(cat)}>
              <Text style={[styles.catText, category === cat && styles.catTextActive]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading ? (
          <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} />
        ) : loadError ? (
          <LoadError error={loadError} onRetry={loadPosts} />
        ) : (
          <View>
            {filtered.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="chatbubbles-outline" size={56} color={Colors.textMuted} />
                <Text style={styles.emptyTitle}>No Discussions Yet</Text>
                <Text style={styles.emptySubtitle}>Be the first to start a discussion!</Text>
                <TouchableOpacity style={styles.startBtn} onPress={() => setShowPost(true)}>
                  <Text style={styles.startBtnText}>Start Discussion</Text>
                </TouchableOpacity>
              </View>
            ) : filtered.map(post => (
              <View key={post.id} style={styles.postCard}>
                <View style={styles.postHeader}>
                  <View style={styles.authorAvatar}>
                    <Text style={styles.authorAvatarText}>{post.authorName?.[0]?.toUpperCase() || "A"}</Text>
                  </View>
                  <View style={styles.postMeta}>
                    <Text style={styles.authorName}>{post.authorName}</Text>
                    <Text style={styles.postTime}>{timeAgo(post.createdAt)}</Text>
                  </View>
                  <View style={[styles.categoryBadge, { backgroundColor: (TAGS_COLOR[post.category] || Colors.primary) + "18" }]}>
                    <Text style={[styles.categoryText, { color: TAGS_COLOR[post.category] || Colors.primary }]}>{post.category}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setOpenPost(post)} accessibilityRole="button" accessibilityLabel={`Open post: ${post.title}`}>
                  <Text style={styles.postTitle}>{post.title}</Text>
                  <Text style={styles.postContent} numberOfLines={3}>{post.content}</Text>
                </TouchableOpacity>
                <View style={styles.postFooter}>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => likePost(post.id)} accessibilityRole="button" accessibilityLabel="Like">
                    <Ionicons name="heart-outline" size={16} color={Colors.error} />
                    <Text style={styles.actionText}>{post.likes || 0}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => setOpenPost(post)} accessibilityRole="button" accessibilityLabel="Read and write replies">
                    <Ionicons name="chatbubble-outline" size={16} color={Colors.primary} />
                    <Text style={styles.actionText}>{post.replies ? `${post.replies} ${post.replies === 1 ? "reply" : "replies"}` : "Reply"}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => setSharing(post)} accessibilityRole="button" accessibilityLabel="Share">
                    <Ionicons name="share-outline" size={16} color={Colors.textMuted} />
                    <Text style={styles.actionText}>Share</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
      </ScrollView>

      {!!openPost && !!user && <PostThread post={openPost} user={user} onClose={closePost} onShare={() => setSharing(openPost)} onCount={changeCount} />}
      <SharePost post={sharing} onClose={() => setSharing(null)} />

      <Modal visible={showPost} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Discussion</Text>
              <TouchableOpacity onPress={() => setShowPost(false)}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.label}>Title *</Text>
              <TextInput style={styles.input} placeholder="What's your question?" value={form.title} onChangeText={v => setForm(p => ({ ...p, title: v }))} placeholderTextColor={Colors.textMuted} />
              <Text style={styles.label}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {CATEGORIES.slice(1).map(cat => (
                  <TouchableOpacity key={cat} style={[styles.catChip, form.category === cat && styles.catChipActive]} onPress={() => setForm(p => ({ ...p, category: cat }))}>
                    <Text style={[styles.catText, form.category === cat && styles.catTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Text style={styles.label}>Content *</Text>
              <TextInput style={[styles.input, { height: 120 }]} multiline placeholder="Describe your question or topic..." value={form.content} onChangeText={v => setForm(p => ({ ...p, content: v }))} placeholderTextColor={Colors.textMuted} />
              <TouchableOpacity style={styles.submitBtn} onPress={submitPost} disabled={saving}>
                {saving ? <ActivityIndicator color="#FFFFFF" /> : (
                  <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                    <Ionicons name="send-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.submitBtnText}>Post Discussion</Text>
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
  header: { backgroundColor: Colors.primary, paddingTop: 56, paddingBottom: 20, paddingHorizontal: 20 },
  headerTitle: { color: "#FFFFFF", fontSize: Fonts.sizes.xxl, fontFamily: Fonts.bold },
  headerSubtitle: { color: "rgba(255,255,255,0.8)", fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, marginTop: 4 },
  body: { padding: 16 },
  topRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  searchRow: { flex: 1, flexDirection: "row", alignItems: "center", backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 12, height: 44, gap: 8 },
  searchInput: { flex: 1, fontSize: Fonts.sizes.sm, color: Colors.textPrimary },
  postBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 14, height: 44 },
  postBtnText: { color: "#FFFFFF", fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold },
  catScroll: { marginBottom: 14 },
  catChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border, marginRight: 8 },
  catChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catText: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.medium, color: Colors.textSecondary },
  catTextActive: { color: "#FFFFFF" },
  emptyBox: { alignItems: "center", paddingVertical: 60 },
  emptyTitle: { fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, color: Colors.textPrimary, marginTop: 16 },
  emptySubtitle: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, marginTop: 8, textAlign: "center" },
  startBtn: { marginTop: 16, backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  startBtnText: { color: "#FFFFFF", fontSize: Fonts.sizes.sm, fontFamily: Fonts.bold },
  postCard: { backgroundColor: Colors.white, borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  postHeader: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  authorAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center", marginRight: 10 },
  authorAvatarText: { color: "#FFFFFF", fontSize: Fonts.sizes.md, fontFamily: Fonts.bold },
  postMeta: { flex: 1 },
  authorName: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  postTime: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, color: Colors.textMuted },
  categoryBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  categoryText: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.semiBold },
  postTitle: { fontSize: Fonts.sizes.md, fontFamily: Fonts.bold, color: Colors.textPrimary, marginBottom: 6 },
  postContent: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textSecondary, lineHeight: 20, marginBottom: 12 },
  postFooter: { flexDirection: "row", gap: 8, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 4, marginBottom: -8 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingRight: 12 },
  actionText: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, color: Colors.textSecondary },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "85%" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, color: Colors.textPrimary },
  label: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.medium, color: Colors.textPrimary, marginBottom: 6 },
  input: { backgroundColor: Colors.background, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14, paddingVertical: 10, fontSize: Fonts.sizes.sm, color: Colors.textPrimary, marginBottom: 14 },
  submitBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 8, marginBottom: 20 },
  submitBtnText: { color: "#FFFFFF", fontSize: Fonts.sizes.md, fontFamily: Fonts.bold },
});
