import { notify } from "../../utils/notify";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { registerUser } from "../../firebase/auth";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Logo from "../../components/ui/Logo";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { useWelcome } from "../../utils/welcome";

export default function RegisterScreen() {
  const router = useRouter();
  const welcome = useWelcome();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  function validate() {
    const e = {};
    if (!name.trim()) e.name = "Name is required";
    if (!email.trim()) e.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = "Enter a valid email";
    if (!password) e.password = "Password is required";
    else if (password.length < 8) e.password = "Minimum 8 characters";
    if (confirm !== password) e.confirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleRegister() {
    if (!validate()) return;
    setLoading(true);
    try {
      await registerUser(email.trim(), password, name.trim());
      router.replace("/(tabs)");
    } catch (error) {
      if (error.code === "auth/email-already-in-use") {
        notify("Account already exists", "This email is already registered. Log in with it instead, or use Forgot Password if you can't remember the password.");
        router.replace({ pathname: "/(auth)/login", params: { email: email.trim() } });
      } else {
        notify("Sign Up Failed", error.message || "Registration failed. Try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <LinearGradient colors={Colors.gradientBlue} style={styles.header}>
        <Logo size={96} style={{ marginBottom: 12 }} />
        <Text style={styles.headerTitle}>Create Account</Text>
        <Text style={styles.headerSubtitle}>Start building your future with FWF</Text>
      </LinearGradient>
      <View style={styles.form}>
        <Text style={styles.title}>{welcome?.title || " "}</Text>
        <Text style={styles.subtitle}>{welcome?.line || " "}</Text>
        <Input label="Full Name" placeholder="Your full name" value={name} onChangeText={setName} error={errors.name} />
        <Input label="Email Address" placeholder="you@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" error={errors.email} />
        <Input label="Password" placeholder="Create a password" value={password} onChangeText={setPassword} secureTextEntry error={errors.password} />
        <Input label="Confirm Password" placeholder="Repeat your password" value={confirm} onChangeText={setConfirm} secureTextEntry error={errors.confirm} />
        <Button title="Create Account" onPress={handleRegister} loading={loading} style={{ marginTop: 8 }} />
        <TouchableOpacity onPress={() => router.push("/privacy")} accessibilityRole="link" style={styles.privacy}>
          <Text style={styles.privacyText}>Under 18? Ask a parent first. Read our <Text style={styles.privacyLink}>Privacy Policy</Text></Text>
        </TouchableOpacity>
        <View style={styles.row}>
          <Text style={styles.rowText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.replace("/(auth)/login")}>
            <Text style={styles.rowLink}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  content: { flexGrow: 1 },
  header: { paddingTop: 60, paddingBottom: 40, paddingHorizontal: 24, alignItems: "center" },
  headerTitle: { color: "#FFFFFF", fontSize: Fonts.sizes.xxl, fontFamily: Fonts.bold },
  headerSubtitle: { color: "rgba(255,255,255,0.8)", fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, marginTop: 6, textAlign: "center" },
  form: { flex: 1, backgroundColor: Colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -20, paddingHorizontal: 24, paddingTop: 32, paddingBottom: 40, maxWidth: 480, width: "100%", alignSelf: "center" },
  title: { fontSize: Fonts.sizes.xl, fontFamily: Fonts.bold, color: Colors.textPrimary, marginBottom: 6 },
  subtitle: { fontSize: Fonts.sizes.sm, lineHeight: 21, minHeight: 42, fontFamily: Fonts.regular, color: Colors.textSecondary, marginBottom: 20 },
  row: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: 24 },
  rowText: { color: Colors.textSecondary, fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular },
  rowLink: { color: Colors.primary, fontSize: Fonts.sizes.sm, fontFamily: Fonts.bold },
  privacy: { minHeight: 44, justifyContent: "center", marginTop: 8 },
  privacyText: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, textAlign: "center" },
  privacyLink: { fontFamily: Fonts.semiBold, color: Colors.primary, textDecorationLine: "underline" },
});
