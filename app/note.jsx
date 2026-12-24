// One study note, read on the site (?id=...). "Save as PDF" prints only the note.
import { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, Platform, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { getNote } from "../firebase/content";
import { logOpen } from "../utils/activityLog";
import NoteContent from "../components/learning/NoteContent";
import { focusRing, webPress } from "../components/ui/Cards";
import { Colors } from "../constants/colors";
import { Fonts } from "../constants/fonts";

const PRINT_CSS = "@page{size:A4;margin:16mm}body{font:11pt/1.5 Arial,sans-serif;color:#111;margin:0}h1{font-size:20pt;margin:0 0 4px}h2{font-size:14pt;border-bottom:1px solid #999;padding-bottom:3px;margin:18px 0 8px;break-after:avoid}h3{font-size:12pt;margin:12px 0 4px;break-after:avoid}p{margin:0 0 8px}ul,ol{margin:0 0 10px;padding-left:20px}li{margin-bottom:3px}table{border-collapse:collapse;margin:0 0 12px}th,td{border:1px solid #999;padding:5px 8px;text-align:left;vertical-align:top}tr,.tip{break-inside:avoid}.tip{border:1px solid #999;padding:8px 10px;margin:10px 0}.by{color:#555;margin-bottom:14px}";

function printNote(note) {
  const body = document.getElementById("fwf-note").cloneNode(true);
  body.querySelectorAll("style").forEach((s) => s.remove());
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  document.body.appendChild(frame);
  const d = frame.contentDocument;
  d.title = note.title;
  const add = (tag, text, cls) => { const e = d.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  d.head.appendChild(add("style", PRINT_CSS));
  d.body.append(add("h1", note.title), add("div", "FutureWithFarhan study notes", "by"), d.importNode(body, true));
  // The browser suggests the page title as the file name.
  const title = document.title;
  document.title = note.title;
  frame.contentWindow.onafterprint = () => { document.title = title; setTimeout(() => frame.remove(), 500); };
  frame.contentWindow.focus();
  frame.contentWindow.print();
}

export default function NoteScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, loading: authLoading } = useAuth();
  const [note, setNote] = useState(null);
  const [state, setState] = useState("loading");

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace("/(auth)/login"); return; }
    let live = true;
    getNote(String(id || ""))
      .then((n) => {
        if (!live) return;
        setNote(n);
        setState(n && n.content ? "ready" : "missing");
        if (n) logOpen(user.uid, { route: "notes", title: n.title, subject: n.subject });
      })
      .catch(() => { if (live) setState("error"); });
    return () => { live = false; };
  }, [id, user, authLoading]);

  const back = () => (router.canGoBack() ? router.back() : router.replace("/notes"));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.background }} contentContainerStyle={[st.page, { paddingTop: insets.top + 16 }]}>
      <View style={st.bar}>
        <Pressable onPress={back} accessibilityRole="button" style={({ focused }) => [st.back, webPress, focused && focusRing]}>
          <Ionicons name="arrow-back" size={18} color={Colors.textSecondary} />
          <Text style={st.backText}>Study Notes</Text>
        </Pressable>
        {state === "ready" && Platform.OS === "web" && (
          <Pressable onPress={() => printNote(note)} accessibilityRole="button" style={({ focused }) => [st.btn, webPress, focused && focusRing]}>
            <Ionicons name="download-outline" size={16} color="#FFFFFF" />
            <Text style={st.btnText}>Save as PDF</Text>
          </Pressable>
        )}
      </View>
      {state === "loading" && <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 60 }} />}
      {state === "missing" && <Text style={st.msg}>This note is not available.</Text>}
      {state === "error" && <Text style={st.msg}>The note could not load. Check your connection and refresh the page.</Text>}
      {state === "ready" && (
        <View style={st.card}>
          <Text style={st.kicker}>{note.subject}{(note.exams || []).length ? " · " + note.exams.join(", ") : ""}</Text>
          <Text style={st.h1} accessibilityRole="header">{note.title}</Text>
          <NoteContent text={note.content} />
        </View>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  page: { maxWidth: 860, width: "100%", alignSelf: "center", padding: 16, paddingBottom: 48 },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  back: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8 },
  backText: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary },
  btn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: Colors.orange, borderRadius: 11, paddingHorizontal: 14, height: 40 },
  btnText: { fontFamily: Fonts.semiBold, fontSize: 14, color: "#FFFFFF" },
  msg: { fontFamily: Fonts.medium, fontSize: 15, color: Colors.textSecondary, textAlign: "center", marginTop: 60 },
  card: { backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 20 },
  kicker: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary },
  h1: { fontFamily: Fonts.headingBold, fontSize: 26, color: Colors.textPrimary, marginTop: 4, marginBottom: 12 },
});
