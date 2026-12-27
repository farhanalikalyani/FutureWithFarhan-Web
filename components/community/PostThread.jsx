import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useEffect, useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { addReply, deleteReply, getReplies, MAX_REPLY } from "../../firebase/community";
import LoadError from "../ui/LoadError";
import { timeAgo } from "../../utils/formatting";
import { confirmAction, notify } from "../../utils/notify";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

// One post with its replies, and a box to write one.
export default function PostThread({ post, user, onClose, onShare, onCount }) {
  const [replies, setReplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef(null);

  useEffect(() => { load(); }, [post.id]);

  async function load() {
    setLoading(true);
    setError(null);
    try { setReplies(await getReplies(post.id)); }
    catch (e) { console.log("Replies error:", e); setError(e); }
    finally { setLoading(false); }
  }

  async function send() {
    const content = text.trim();
    if (!content || busy) return;
    setBusy(true);
    try {
      const reply = await addReply(post.id, content, user);
      setReplies((r) => [...r, reply]);
      setText("");
      onCount(post.id, 1);
      setTimeout(() => list.current?.scrollToEnd({ animated: true }), 100);
    } catch (e) {
      console.log("Reply error:", e);
      notify("Error", "Your reply was not sent. Check your internet and try again.");
    } finally { setBusy(false); }
  }

  function remove(reply) {
    confirmAction("Delete your reply?", "This cannot be undone.", async () => {
      try {
        await deleteReply(post.id, reply.id);
        setReplies((r) => r.filter((x) => x.id !== reply.id));
        onCount(post.id, -1);
      } catch (e) {
        console.log("Reply delete error:", e);
        notify("Error", "Your reply was not deleted. Check your internet and try again.");
      }
    }, "Delete");
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.top}>
            <Text style={styles.topTitle} accessibilityRole="header">Discussion</Text>
            <TouchableOpacity style={styles.iconBtn} onPress={onShare} accessibilityRole="button" accessibilityLabel="Share this post">
              <Ionicons name="share-social-outline" size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close discussion">
              <Ionicons name="close" size={24} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView ref={list} style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>{post.title}</Text>
            <Text style={styles.meta}>{post.authorName || "Anonymous"} • {post.category || "General"} • {timeAgo(post.createdAt)}</Text>
            <Text style={styles.content} selectable>{post.content}</Text>

            <Text style={styles.section}>Replies</Text>
            {loading ? <ActivityIndicator color={Colors.primary} style={{ marginVertical: 24 }} />
              : error ? <LoadError error={error} onRetry={load} />
              : replies.length === 0 ? <Text style={styles.empty}>No replies yet. Be the first to help.</Text>
              : replies.map((r) => (
                <View key={r.id} style={styles.reply}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Text style={[styles.meta, { flex: 1, marginTop: 0 }]}>
                      <Text style={styles.name}>{r.authorName || "Anonymous"}</Text>{r.authorId === post.authorId ? " (asked this)" : ""} • {timeAgo(r.createdAt)}
                    </Text>
                    {r.authorId === user.uid && (
                      <TouchableOpacity style={styles.iconBtn} onPress={() => remove(r)} accessibilityRole="button" accessibilityLabel="Delete your reply">
                        <Ionicons name="trash-outline" size={16} color={Colors.error} />
                      </TouchableOpacity>
                    )}
                  </View>
                  <Text style={styles.replyText} selectable>{r.content}</Text>
                </View>
              ))}
          </ScrollView>

          <View style={styles.writeRow}>
            <TextInput
              style={styles.input} multiline maxLength={MAX_REPLY} value={text} onChangeText={setText}
              placeholder="Write a reply..." placeholderTextColor={Colors.textMuted} accessibilityLabel="Your reply"
            />
            <TouchableOpacity style={[styles.send, (!text.trim() || busy) && { opacity: 0.5 }]} onPress={send} disabled={!text.trim() || busy} accessibilityRole="button" accessibilityLabel="Send reply">
              {busy ? <ActivityIndicator color="#FFFFFF" /> : <Ionicons name="send" size={18} color="#FFFFFF" />}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end", alignItems: "center" },
  sheet: { width: "100%", maxWidth: 720, height: "92%", backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  top: { flexDirection: "row", alignItems: "center", paddingLeft: 16, paddingRight: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border },
  topTitle: { flex: 1, fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, color: Colors.textPrimary },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  title: { fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, color: Colors.textPrimary },
  meta: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 4 },
  name: { fontFamily: Fonts.semiBold, color: Colors.textPrimary },
  content: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textPrimary, lineHeight: 22, marginTop: 12 },
  section: { fontSize: Fonts.sizes.md, fontFamily: Fonts.bold, color: Colors.textPrimary, marginTop: 24, marginBottom: 10 },
  empty: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textSecondary },
  reply: { backgroundColor: Colors.background, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 10 },
  replyText: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textPrimary, lineHeight: 21, marginTop: 4 },
  writeRow: { flexDirection: "row", alignItems: "flex-end", gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: Colors.border },
  input: { flex: 1, minHeight: 46, maxHeight: 120, backgroundColor: Colors.background, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, fontFamily: Fonts.regular, color: Colors.textPrimary },
  send: { width: 46, height: 46, borderRadius: 14, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
});
