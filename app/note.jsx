// One study note, read on the site (?id=...). It comes from the server after an
// access check, and is not offered as a download.
import { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { openNote } from "../firebase/content";
import Protected from "../components/ui/Protected";
import NoteContent from "../components/learning/NoteContent";
import { focusRing, webPress } from "../components/ui/Cards";
import { Colors } from "../constants/colors";
import { Fonts } from "../constants/fonts";

export default function NoteScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, loading: authLoading } = useAuth();
  const [note, setNote] = useState(null);
  const [state, setState] = useState("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace("/(auth)/login"); return; }
    let live = true;
    openNote(String(id || ""))
      .then((n) => {
        if (!live) return;
        setNote(n);
        setMessage("This note is not available.");
        setState(n.content ? "ready" : "error");
      })
      .catch((e) => {
        if (!live) return;
        const known = ["not-found", "permission-denied", "resource-exhausted"].includes(String(e?.code).replace("functions/", ""));
        setMessage(known ? e.message : "The note could not load. Check your connection and refresh the page.");
        setState("error");
      });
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
      </View>
      {state === "loading" && <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 60 }} />}
      {state === "error" && <Text style={st.msg}>{message}</Text>}
      {state === "ready" && (
        <Protected seed={note.id}>
        <View style={st.card}>
          <Text style={st.kicker}>{note.subject}{(note.exams || []).length ? " · " + note.exams.join(", ") : ""}</Text>
          <Text style={st.h1} accessibilityRole="header">{note.title}</Text>
          <NoteContent text={note.content} />
        </View>
        </Protected>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  page: { maxWidth: 860, width: "100%", alignSelf: "center", padding: 16, paddingBottom: 48 },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  back: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8 },
  backText: { fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary },
  msg: { fontFamily: Fonts.medium, fontSize: 15, color: Colors.textSecondary, textAlign: "center", marginTop: 60 },
  card: { backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 20 },
  kicker: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary },
  h1: { fontFamily: Fonts.headingBold, fontSize: 26, color: Colors.textPrimary, marginTop: 4, marginBottom: 12 },
});
