import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useEffect, useState } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { resetPassword } from "../../firebase/auth";
import AuthShell, { FormError } from "../../components/auth/AuthShell";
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
  const [problem, setProblem] = useState("");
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
    setProblem("");
    setLoading(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
      setWait(RESEND_WAIT);
    } catch (e) {
      setProblem(e?.message || "Could not send reset email. Check the address.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={sent ? "Check your email" : "Forgot your password?"}
      subtitle={sent
        ? `If an account exists for ${email.trim()}, a reset link is on its way. It can take a few minutes.`
        : "Enter the email you signed up with. We'll email you a link where you can choose a new password."}
    >
      {!sent ? (
        <>
          <FormError>{problem}</FormError>
          <Input label="Email address" placeholder="you@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" error={error} onSubmitEditing={handleReset} />
          <Button title="Send reset link" onPress={handleReset} loading={loading} />
          <TouchableOpacity onPress={() => router.replace({ pathname: "/(auth)/login", params: { email: email.trim() } })} style={styles.againBtn} accessibilityRole="link">
            <Text style={styles.again}>Back to log in</Text>
          </TouchableOpacity>
        </>
      ) : (
        <View style={styles.successBox}>
          <View style={styles.steps}>
            <Text style={styles.step}>1. Look for an email from <Text style={styles.sender} selectable>{CONTACT.authEmailSender}</Text>. It often lands in <Text style={styles.sender}>Spam</Text> or Promotions. If it does, mark it "Not spam".</Text>
            <Text style={styles.step}>2. Tap the link and type your new password (at least 8 characters).</Text>
            <Text style={styles.step}>3. Come back here and log in with the new password.</Text>
          </View>
          {!!gmailUrl && <LinkButton url={gmailUrl} label="Find it in Gmail" icon="search-outline" color="#173746" style={{ marginTop: 20, alignSelf: "stretch" }} />}
          <Button title="Back to log in" onPress={() => router.replace({ pathname: "/(auth)/login", params: { email: email.trim() } })} style={{ marginTop: 12, alignSelf: "stretch" }} />
          <TouchableOpacity onPress={() => setSent(false)} disabled={wait > 0} style={[styles.againBtn, wait > 0 && { opacity: 0.7 }]} accessibilityRole="button" accessibilityState={{ disabled: wait > 0 }}>
            <Text style={styles.again}>{wait > 0 ? `You can send again in ${wait}s` : "Didn't get it? Send again or use another email"}</Text>
          </TouchableOpacity>
          <Text style={styles.successText}>
            Still nothing? Write to <Text {...linkProps(MAILTO, "Email " + CONTACT.email)} style={styles.sender}>{CONTACT.email}</Text>
          </Text>
        </View>
      )}
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  successBox: { alignItems: "center" },
  steps: { alignSelf: "stretch", gap: 8, padding: 16, borderRadius: 14, backgroundColor: Colors.primary + "0D" },
  step: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textPrimary, lineHeight: 21 },
  sender: { fontFamily: Fonts.semiBold },
  againBtn: { marginTop: 8, minHeight: 44, justifyContent: "center" },
  again: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, color: Colors.primary, textAlign: "center" },
  successText: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, color: Colors.textSecondary, textAlign: "center", lineHeight: 22 },
});
