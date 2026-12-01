import { notify } from "../../utils/notify";
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
  KeyboardAvoidingView, Platform, ScrollView, TextInput, ActivityIndicator,
} from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { loginUser, resendVerificationEmail } from "../../firebase/auth";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [showVerifyBanner, setShowVerifyBanner] = useState(false);

  function validate() {
    let valid = true;
    setEmailError("");
    setPasswordError("");
    if (!email.trim()) { setEmailError("Email is required"); valid = false; }
    else if (!/\S+@\S+\.\S+/.test(email)) { setEmailError("Enter a valid email"); valid = false; }
    if (!password) { setPasswordError("Password is required"); valid = false; }
    else if (password.length < 6) { setPasswordError("Password must be at least 6 characters"); valid = false; }
    return valid;
  }

  async function handleLogin() {
    if (!validate()) return;
    setLoading(true);
    try {
      const result = await loginUser(email.trim(), password);
      if (!result.user.emailVerified) {
        setShowVerifyBanner(true);
        return;
      }
      router.replace("/(tabs)");
    } catch (error) {
      notify("Login Failed", error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    try {
      await resendVerificationEmail();
      notify("Email Sent!", "Check your inbox, verify, then log in again.");
    } catch (e) {
      notify("Error", e.message);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.logoBox}><Text style={styles.logoText}>FWF</Text></View>
          <Text style={styles.title}>Welcome Back! 👋</Text>
          <Text style={styles.subtitle}>Log in to continue your journey</Text>
        </View>

        {showVerifyBanner && (
          <View style={styles.banner}>
            <Ionicons name="mail-outline" size={20} color={Colors.warning} />
            <Text style={styles.bannerText}>Email not verified. Please verify first.</Text>
            <TouchableOpacity onPress={handleResend}><Text style={styles.resend}>Resend</Text></TouchableOpacity>
          </View>
        )}

        <Text style={styles.label}>Email Address</Text>
        <View style={[styles.inputRow, !!emailError && styles.inputError]}>
          <Ionicons name="mail-outline" size={18} color={Colors.textMuted} />
          <TextInput
            value={email}
            onChangeText={(v) => { setEmail(v); setEmailError(""); }}
            placeholder="your@email.com"
            placeholderTextColor={Colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />
        </View>
        {!!emailError && <Text style={styles.error}>{emailError}</Text>}

        <Text style={styles.label}>Password</Text>
        <View style={[styles.inputRow, !!passwordError && styles.inputError]}>
          <Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} />
          <TextInput
            value={password}
            onChangeText={(v) => { setPassword(v); setPasswordError(""); }}
            placeholder="Password"
            placeholderTextColor={Colors.textMuted}
            secureTextEntry={!showPassword}
            style={styles.input}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
            <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>
        {!!passwordError && <Text style={styles.error}>{passwordError}</Text>}

        <TouchableOpacity onPress={() => router.push("/(auth)/forgot-password")} style={styles.forgot}>
          <Text style={styles.forgotText}>Forgot Password?</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.btn, loading && { opacity: 0.8 }]} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.btnText}>Log In</Text>}
        </TouchableOpacity>

        <View style={styles.signupRow}>
          <Text style={styles.signupText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => router.push("/(auth)/register")}>
            <Text style={styles.signupLink}>Sign Up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, padding: 24, maxWidth: 460, width: "100%", alignSelf: "center", justifyContent: "center" },
  header: { alignItems: "center", paddingTop: 60, paddingBottom: 32 },
  logoBox: { width: 80, height: 80, borderRadius: 22, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  logoText: { color: "#FFFFFF", fontSize: 24, fontFamily: Fonts.bold },
  title: { fontSize: 26, fontFamily: Fonts.bold, color: Colors.textPrimary, marginBottom: 6 },
  subtitle: { fontSize: 14, fontFamily: Fonts.regular, color: Colors.textSecondary },
  banner: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: Colors.warning + "15", borderRadius: 12, padding: 14, marginBottom: 16 },
  bannerText: { flex: 1, fontSize: 13, color: Colors.textSecondary },
  resend: { fontSize: 14, fontFamily: Fonts.bold, color: Colors.primary },
  label: { fontSize: 14, fontFamily: Fonts.semiBold, color: Colors.textPrimary, marginBottom: 8 },
  inputRow: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14, height: 54, marginBottom: 6, gap: 10 },
  inputError: { borderColor: Colors.error },
  input: { flex: 1, fontSize: 14, fontFamily: Fonts.regular, color: Colors.textPrimary, height: 44 },
  error: { fontSize: 12, color: Colors.error, marginBottom: 10, marginLeft: 4 },
  forgot: { alignItems: "flex-end", marginBottom: 24, marginTop: 4 },
  forgotText: { fontSize: 14, fontFamily: Fonts.medium, color: Colors.primary },
  btn: { backgroundColor: Colors.orange, borderRadius: 14, height: 54, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  btnText: { color: "#FFFFFF", fontSize: 16, fontFamily: Fonts.bold },
  signupRow: { flexDirection: "row", justifyContent: "center" },
  signupText: { fontSize: 14, color: Colors.textSecondary },
  signupLink: { fontSize: 14, fontFamily: Fonts.bold, color: Colors.primary },
});