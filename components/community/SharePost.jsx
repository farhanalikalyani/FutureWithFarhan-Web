import { Linking, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

const SITE = "https://farhanalikalyani.github.io/FutureWithFarhan-Web";
export const postLink = (id) => `${SITE}/community?post=${encodeURIComponent(id)}`;

// Send a post's link on WhatsApp, or copy it.
export default function SharePost({ post, onClose }) {
  const [copied, setCopied] = useState(null);
  useEffect(() => { setCopied(null); }, [post?.id]);
  if (!post) return null;
  const link = postLink(post.id);

  async function copy() {
    try { await navigator.clipboard.writeText(link); setCopied(true); }
    catch (e) { setCopied(false); }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel="Close share options">
        <Pressable style={styles.box} onPress={() => {}}>
          <Text style={styles.title} accessibilityRole="header">Share this post</Text>
          <Text style={styles.name} numberOfLines={2}>{post.title}</Text>
          <TouchableOpacity style={[styles.btn, { backgroundColor: "#1FA855" }]} accessibilityRole="button" onPress={() => { Linking.openURL("https://wa.me/?text=" + encodeURIComponent(`${post.title}\n${link}`)); onClose(); }}>
            <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
            <Text style={styles.btnText}>Send on WhatsApp</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, styles.copyBtn]} accessibilityRole="button" onPress={copy}>
            <Ionicons name={copied ? "checkmark" : "link-outline"} size={18} color={Colors.textPrimary} />
            <Text style={[styles.btnText, { color: Colors.textPrimary }]}>{copied ? "Link copied" : "Copy link"}</Text>
          </TouchableOpacity>
          {copied === false && <Text style={styles.link} selectable>{link}</Text>}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: 20 },
  box: { width: "100%", maxWidth: 380, backgroundColor: Colors.white, borderRadius: 20, padding: 20, cursor: "auto" },
  title: { fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, color: Colors.textPrimary },
  name: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 4, marginBottom: 16 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 48, borderRadius: 12, marginBottom: 10 },
  btnText: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.bold, color: "#FFFFFF" },
  copyBtn: { borderWidth: 1.5, borderColor: Colors.border },
  link: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, color: Colors.textSecondary },
});
