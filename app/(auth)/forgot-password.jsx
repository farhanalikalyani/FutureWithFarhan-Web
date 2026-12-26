import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { useEffect, useState } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { resetPassword } from "../../firebase/auth";
import { notify } from "../../utils/notify";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { CONTACT, MAILTO, findAuthEmailUrl } from "../../constants/contact";
import LinkButton, { linkProps } from "../../components/ui/LinkButton";

const RESEND_WAIT = 60; // seconds; quick repeats make Firebase refuse more emails

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [email, setEmail] = useState(typeof params.email === "string" ? params.email : "");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);
  const gmailUrl = findAuthEmailUrl(email);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function handleReset() {
    if (!email.trim()) { setError("Email is required"); return; }
    if (!/\S+@\S+\.\S+/.test(email)) { setError("Enter a valid email"); return; }
    setError("");
    setLoading(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
      setWait(RESEND_WAIT);
    } catch (e) {
      notify("Error", e?.message || "Could not send reset email. Check the address.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
      </TouchableOpacity>
      <View style={styles.iconBox}>
        <Ionicons name="lock-closed-outline" size={48} color={Colors.primary} />
      </View>
      {!sent ? (
        <>
          <Text style={styles.title}>Forgot Password?</Text>
          <Text style={styles.subtitle}>
            Enter the email you signed up with. We'll email you a link where you can choose a new password.
          </Text>
          <Input label="Email Address" placeholder="you@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" error={error} />
          <Button title="Send Reset Link" onPress={handleReset} loading={loading} />
        </>
      ) : (
        <View style={styles.successBox}>
          <Ionicons name="checkmark-circle" size={56} color={Colors.success} />
          <Text style={styles.successTitle}>Check your email</Text>
          <Text style={styles.successText}>
            If an account exists for {email.trim()}, a reset link is on its way. It can take a few minutes.
          </Text>
          <View style={styles.steps}>
            <Text style={styles.step}>1. Look for an email from <Text style={styles.sender} selectable>{CONTACT.authEmailSender}</Text>. It often lands in <Text style={styles.sender}>Spam</Text> or Promotions. If it does, mark it "Not spam".</Text>
            <Text style={styles.step}>2. Tap the link and type your new password (at least 8 characters).</Text>
            <Text style={styles.step}>3. Come back here and log in with the new password.</Text>
          </View>
          {!!gmailUrl && <LinkButton url={gmailUrl} label="Find it in Gmail" icon="search-outline" color="#173746" style={{ marginTop: 20, alignSelf: "stretch" }} />}
          <Button title="Back to Login" onPress={() => router.replace({ pathname: "/(auth)/login", params: { email: email.trim() } })} style={{ marginTop: 12 }} />
          <TouchableOpacity onPress={() => setSent(false)} disabled={wait > 0} style={[styles.againBtn, wait > 0 && { opacity: 0.7 }]} accessibilityRole="button" accessibilityState={{ disabled: wait > 0 }}>
            <Text style={styles.again}>{wait > 0 ? `You can send again in ${wait}s` : "Didn't get it? Send again or use another email"}</Text>
          </TouchableOpacity>
          <Text style={styles.successText}>
            Still nothing? Write to <Text {...linkProps(MAILTO, "Email " + CONTACT.email)} style={styles.sender}>{CONTACT.email}</Text>
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  content: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 60, paddingBottom: 40, maxWidth: 460, width: "100%", alignSelf: "center" },
  backBtn: { marginBottom: 32 },
  iconBox: { width: 90, height: 90, borderRadius: 24, backgroundColor: "#EEF2FF", alignItems: "center", justifyContent: "center", marginBottom: 24 },
  title: { fontSize: Fonts.sizes.xxl, fontFamily: Fonts.bold, color: Colors.textPrimary, marginBottom: 10 },
  subtitle: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textSecondary, lineHeight: 22, marginBottom: 32 },
  successBox: { alignItems: "center", paddingTop: 40 },
  successTitle: { fontSize: Fonts.sizes.xl, fontFamily: Fonts.bold, color: Colors.textPrimary, marginTop: 16, marginBottom: 10 },
  steps: { alignSelf: "stretch", marginTop: 20, gap: 8, padding: 16, borderRadius: 14, backgroundColor: Colors.primary + "0D" },
  step: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textPrimary, lineHeight: 21 },
  sender: { fontFamily: Fonts.semiBold },
  againBtn: { marginTop: 8, minHeight: 44, justifyContent: "center" },
  again: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, color: Colors.primary, textAlign: "center" },
  successText: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textSecondary, textAlign: "center", lineHeight: 22 },
});
