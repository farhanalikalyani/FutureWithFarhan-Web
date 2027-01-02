import { useEffect, useMemo, useState } from "react";
import { Modal, View, Text, TextInput, Pressable, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress } from "../ui/Cards";
import { NAV_GROUPS, routeFor } from "../nav/navItems";
import { getUniversityIndex } from "../../firebase/universities";
import { getNotesList } from "../../firebase/content";
import { matchesQuery, programmeDirectory } from "../../utils/uniExplorer";

const MAX = 6; // results of one kind

// Universities, degree programmes and notes. Both lists are kept in memory by
// their loaders, so opening search again does not read them again.
function contentOf(unis, notes) {
  return [
    ...unis.map((u) => ({ kind: "University", key: "u" + u.uniId, label: u.name, desc: [u.short, u.city].filter(Boolean).join(", "), text: [u.name, u.short, u.city, ...(u.campuses || [])].join(" "), icon: "business", color: "#3B82F6", route: "/universities/profile?id=" + encodeURIComponent(u.uniId) })),
    ...programmeDirectory(unis).map((d) => ({ kind: "Programme", key: "p" + d.key, label: d.name, desc: "Degree programme", text: d.name, icon: "school", color: "#14B8A6", route: "/universities/programmes?key=" + encodeURIComponent(d.key) })),
    ...notes.map((n) => ({ kind: "Note", key: "n" + n.id, label: n.title, desc: ["Note", n.category].filter(Boolean).join(", "), text: [n.title, n.subject, n.category].join(" "), icon: "document-text", color: "#20A779", route: "/note?id=" + encodeURIComponent(n.id) })),
  ];
}

export default function SearchModal({ visible, onClose, onSelect }) {
  const [q, setQ] = useState("");
  const all = useMemo(
    () => NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, route: routeFor(i.name), group: g.title, color: g.color }))),
    []
  );
  const [content, setContent] = useState({ items: [], loading: false, failed: false });
  useEffect(() => {
    if (!visible) return undefined;
    let on = true;
    setContent((c) => ({ ...c, loading: true }));
    Promise.allSettled([getUniversityIndex(), getNotesList()]).then(([u, n]) => {
      if (!on) return;
      setContent({
        items: contentOf(u.status === "fulfilled" ? u.value : [], n.status === "fulfilled" ? n.value || [] : []),
        loading: false, failed: u.status === "rejected" || n.status === "rejected",
      });
    });
    return () => { on = false; };
  }, [visible]);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return all;
    const pages = all.filter(
      (i) => i.label.toLowerCase().includes(t) || i.desc.toLowerCase().includes(t) || i.group.toLowerCase().includes(t)
    );
    const found = t.length < 2 ? [] : ["University", "Programme", "Note"].flatMap((k) => content.items.filter((i) => i.kind === k && matchesQuery(i.text, t)).slice(0, MAX));
    return [...found, ...pages];
  }, [q, all, content]);

  const close = () => { setQ(""); onClose(); };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={s.backdrop} onPress={close} accessibilityLabel="Close search">
        <Pressable style={s.sheet} onPress={() => {}}>
          <View style={s.inputRow}>
            <Ionicons name="search-outline" size={18} color={Colors.textSecondary} />
            <TextInput
              autoFocus
              value={q}
              onChangeText={setQ}
              placeholder="Search universities, notes, tools..."
              placeholderTextColor={Colors.textMuted}
              style={s.input}
              accessibilityLabel="Search FWF"
            />
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close" style={({ focused }) => [focused && focusRing, webPress]}>
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView style={{ maxHeight: 360 }} keyboardShouldPersistTaps="handled">
            {results.length === 0 && !content.loading && <Text style={s.none}>Nothing matches your search.</Text>}
            {!!q.trim() && content.loading && <Text style={s.none}>Looking through universities and notes...</Text>}
            {results.map((i) => (
              <Pressable
                key={i.key || i.name}
                onPress={() => { setQ(""); onSelect(i); }}
                accessibilityRole="button"
                accessibilityLabel={i.label}
                style={({ hovered, focused }) => [s.row, hovered && { backgroundColor: Colors.cream }, focused && focusRing, webPress]}
              >
                <View style={[s.icon, { backgroundColor: i.color + "1A" }]}>
                  <Ionicons name={i.icon + "-outline"} size={18} color={i.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>{i.label}</Text>
                  <Text style={s.desc} numberOfLines={1}>{i.desc}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              </Pressable>
            ))}
            {!!q.trim() && !content.loading && content.failed && <Text style={s.none}>Some results could not load. Check your internet and search again.</Text>}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,38,48,0.45)", alignItems: "center", paddingTop: 80, paddingHorizontal: 16 },
  sheet: { width: "100%", maxWidth: 520, backgroundColor: Colors.white, borderRadius: 20, padding: 12 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: Colors.background, borderRadius: 14, paddingHorizontal: 14, height: 48, marginBottom: 8 },
  input: { flex: 1, fontFamily: Fonts.regular, fontSize: 14, color: Colors.textPrimary, height: 44 },
  none: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, padding: 16, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10, borderRadius: 12 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  label: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textPrimary },
  desc: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary },
});