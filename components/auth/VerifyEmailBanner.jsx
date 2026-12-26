// Gentle reminder for accounts whose email is not verified yet. It never blocks the app:
// a student can study straight away and verify when the email arrives.
import { useState } from "react";
import { View, Text, Pressable, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { auth } from "../../firebase/config";
import { resendVerificationEmail } from "../../firebase/auth";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { CONTACT, findAuthEmailUrl } from "../../constants/contact";
import { linkProps } from "../ui/LinkButton";

const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;

export default function VerifyEmailBanner() {
  const user = auth.currentUser;
  const [hidden, setHidden] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  if (!user || user.emailVerified || hidden) return null;

  const gmailUrl = findAuthEmailUrl(user.email);

  async function resend() {
    setBusy(true);
    try {
      await resendVerificationEmail();
      setNote(`Sent to ${user.email}. Look for ${CONTACT.authEmailSender}, also in Spam.`);
    } catch (e) {
      setNote(e?.message || "Could not send the email. Try again later.");
    } finally {
      setBusy(false);
    }
  }

  async function check() {
    setBusy(true);
    try {
      await user.reload();
      if (auth.currentUser?.emailVerified) setHidden(true);
      else setNote("Not verified yet. Open the link in the email, then tap this again.");
    } catch {
      setNote("Could not check right now. Try again later.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={s.box} accessibilityRole="alert">
      <Ionicons name="mail-unread-outline" size={20} color={Colors.warning} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.title}>Please verify your email</Text>
        <Text style={s.text}>
          {note || "We sent a link to " + user.email + ". Check Spam too. Verifying helps you recover your account if you forget your password."}
        </Text>
        <View style={s.row}>
          <Pressable onPress={resend} disabled={busy} style={[s.btn, webPress]} accessibilityRole="button">
            <Text style={s.btnText}>Resend email</Text>
          </Pressable>
          <Pressable onPress={check} disabled={busy} style={[s.btn, webPress]} accessibilityRole="button">
            <Text style={s.btnText}>I've verified</Text>
          </Pressable>
          {!!gmailUrl && (
            <Pressable {...linkProps(gmailUrl, "Find it in Gmail")} style={[s.btn, webPress]}>
              <Text style={s.btnText}>Find it in Gmail</Text>
            </Pressable>
          )}
        </View>
      </View>
      <Pressable onPress={() => setHidden(true)} hitSlop={10} style={webPress} accessibilityRole="button" accessibilityLabel="Hide reminder">
        <Ionicons name="close" size={18} color={Colors.textMuted} />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14, marginBottom: 16,
    borderRadius: 14, borderWidth: 1, borderColor: Colors.warning + "55", backgroundColor: Colors.warning + "14",
  },
  title: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.textPrimary },
  text: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, marginTop: 2, lineHeight: 19 },
  row: { flexDirection: "row", gap: 8, marginTop: 10, flexWrap: "wrap" },
  btn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: Colors.warning + "88" },
  btnText: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.textPrimary },
});
