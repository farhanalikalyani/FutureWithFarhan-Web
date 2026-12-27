import { notify } from "../../utils/notify";
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
  KeyboardAvoidingView, Platform, ScrollView, TextInput, ActivityIndicator,
} from "react-native";
import { useState } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { loginUser } from "../../firebase/auth";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import SiteFooter from "../../components/ui/SiteFooter";
import Logo from "../../components/ui/Logo";
import { useWelcome } from "../../utils/welcome";

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const welcome = useWelcome();
  const [email, setEmail] = useState(typeof params.email === "string" ? params.email : "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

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
      // Unverified accounts may log in: sign-up already lets them in, and Home shows a reminder to verify.
      await loginUser(email.trim(), password);
      // Someone who came from a shared community post goes back to it
      router.replace(typeof params.post === "string" && params.post ? { pathname: "/community", params: { post: params.post } } : "/(tabs)");
    } catch (error) {
      notify("Login Failed", error.message);
    } finally {
      setLoading(false);
    }
  }


  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Logo size={120} style={styles.logo} />
          <Text style={styles.title} accessibilityRole="header">{welcome?.title || " "}</Text>
          <Text style={styles.subtitle}>{welcome?.line || " "}</Text>
        </View>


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

        <TouchableOpacity onPress={() => router.push({ pathname: "/(auth)/forgot-password", params: { email: email.trim() } })} style={styles.forgot}>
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
        <SiteFooter />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, padding: 24, maxWidth: 460, width: "100%", alignSelf: "center", justifyContent: "center" },
  header: { alignItems: "center", paddingTop: 40, paddingBottom: 28 },
  logo: { marginBottom: 20 },
  title: { fontSize: 26, lineHeight: 34, fontFamily: Fonts.bold, color: Colors.textPrimary, marginBottom: 6, textAlign: "center" },
  // Room for two lines, so the form does not jump when the message appears.
  subtitle: { fontSize: 15, lineHeight: 22, minHeight: 44, fontFamily: Fonts.regular, color: Colors.textSecondary, textAlign: "center" },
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