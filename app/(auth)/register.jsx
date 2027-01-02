import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { registerUser } from "../../firebase/auth";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import AuthShell, { FormError } from "../../components/auth/AuthShell";
import GoogleButton from "../../components/auth/GoogleButton";
import { useGoogle } from "../../components/auth/useGoogle";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { focusRing, webPress } from "../../components/ui/Cards";
import { notify } from "../../utils/notify";
import { useWelcome } from "../../utils/welcome";

export default function RegisterScreen() {
  const router = useRouter();
  const welcome = useWelcome();
  const { user, loading: authLoading } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState("");
  const signingUp = useRef(false);
  const [googleBusy, google] = useGoogle({ onDone: (isNew) => router.replace(isNew ? "/onboarding" : "/(tabs)"), onError: setProblem });
  const field = (k) => ({
    value: form[k], error: errors[k], onSubmitEditing: handleRegister,
    onChangeText: (v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: null })); },
  });

  useEffect(() => {
    if (!authLoading && user && !signingUp.current && !googleBusy) router.replace("/(tabs)");
  }, [authLoading, user]);

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email";
    if (!form.password) e.password = "Password is required";
    else if (form.password.length < 8) e.password = "Use at least 8 characters";
    if (form.confirm !== form.password) e.confirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleRegister() {
    if (loading || googleBusy || !validate()) return;
    const email = form.email.trim();
    setProblem("");
    setLoading(true);
    signingUp.current = true;
    try {
      await registerUser(email, form.password, form.name.trim());
      router.replace("/onboarding");
    } catch (error) {
      signingUp.current = false;
      if (error.code === "auth/email-already-in-use") {
        notify("Account already exists", "This email is already registered. Log in with it instead, or use Forgot Password if you can't remember the password.");
        router.replace({ pathname: "/(auth)/login", params: { email } });
      } else {
        setProblem(error.message || "Registration failed. Try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Create your free account" subtitle={welcome?.line}>
      <FormError>{problem}</FormError>
      <GoogleButton onPress={google} loading={googleBusy} disabled={loading} />
      <Input label="Full name" placeholder="Your full name" autoCapitalize="words" autoComplete="name" {...field("name")} />
      <Input label="Email address" placeholder="you@example.com" keyboardType="email-address" autoComplete="email" {...field("email")} />
      <Input label="Password" placeholder="At least 8 characters" secureTextEntry autoComplete="new-password" {...field("password")} />
      <Input label="Confirm password" placeholder="Type it again" secureTextEntry autoComplete="new-password" {...field("confirm")} />
      <Button title="Create account" onPress={handleRegister} loading={loading} disabled={googleBusy} />
      <Pressable onPress={() => router.push("/privacy")} accessibilityRole="link" style={({ focused }) => [s.privacy, webPress, focused && focusRing]}>
        <Text style={[s.text, { textAlign: "center" }]}>Under 18? Ask a parent first. Read our <Text style={[s.link, { textDecorationLine: "underline" }]}>Privacy Policy</Text></Text>
      </Pressable>
      <View style={s.row}>
        <Text style={s.text}>Already have an account?</Text>
        <Pressable onPress={() => router.replace("/(auth)/login")} accessibilityRole="link" style={({ focused }) => [s.rowLink, webPress, focused && focusRing]}>
          <Text style={s.link}>Log in</Text>
        </Pressable>
      </View>
    </AuthShell>
  );
}

const s = StyleSheet.create({
  privacy: { minHeight: 44, justifyContent: "center", marginTop: 12 },
  link: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.primary },
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 6 },
  rowLink: { minHeight: 44, justifyContent: "center" },
  text: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary },
});
