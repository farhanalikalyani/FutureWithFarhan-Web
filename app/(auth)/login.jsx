import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { loginUser } from "../../firebase/auth";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import AuthShell, { FormError } from "../../components/auth/AuthShell";
import GoogleButton from "../../components/auth/GoogleButton";
import { useGoogle } from "../../components/auth/useGoogle";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { focusRing, webPress } from "../../components/ui/Cards";
import { useWelcome } from "../../utils/welcome";

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const welcome = useWelcome();
  const { user, loading: authLoading } = useAuth();
  const [email, setEmail] = useState(typeof params.email === "string" ? params.email : "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState("");
  const signingIn = useRef(false);

  // Someone who came from a shared community post goes back to it
  const post = typeof params.post === "string" && params.post ? params.post : null;
  const enter = (isNew) => router.replace(post ? { pathname: "/community", params: { post } } : isNew ? "/onboarding" : "/(tabs)");
  const [googleBusy, google] = useGoogle({ onDone: enter, onError: setProblem });

  // Already signed in on this device: no need to log in again.
  useEffect(() => {
    if (!authLoading && user && !signingIn.current && !googleBusy) enter(false);
  }, [authLoading, user]);

  function validate() {
    const e = {};
    if (!email.trim()) e.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = "Enter a valid email";
    if (!password) e.password = "Password is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleLogin() {
    if (loading || googleBusy || !validate()) return;
    setProblem("");
    setLoading(true);
    signingIn.current = true;
    try {
      // Unverified accounts may log in: sign-up already lets them in, and Home shows a reminder to verify.
      await loginUser(email.trim(), password);
      enter(false);
    } catch (error) {
      signingIn.current = false;
      setProblem(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title={welcome?.title || "Welcome to FWF"} subtitle={welcome?.line}>
      <FormError>{problem}</FormError>
      <GoogleButton onPress={google} loading={googleBusy} disabled={loading} />
      <Input label="Email address" placeholder="you@example.com" value={email} onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: null })); }} keyboardType="email-address" autoComplete="email" error={errors.email} onSubmitEditing={handleLogin} />
      <Input label="Password" placeholder="Your password" value={password} onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: null })); }} secureTextEntry autoComplete="current-password" error={errors.password} onSubmitEditing={handleLogin} />
      <Pressable onPress={() => router.push({ pathname: "/(auth)/forgot-password", params: { email: email.trim() } })} accessibilityRole="link" style={({ focused }) => [s.forgot, webPress, focused && focusRing]}>
        <Text style={s.link}>Forgot password?</Text>
      </Pressable>
      <Button title="Log in" onPress={handleLogin} loading={loading} disabled={googleBusy} />
      <View style={s.row}>
        <Text style={s.text}>New to FWF?</Text>
        <Pressable onPress={() => router.push("/(auth)/register")} accessibilityRole="link" style={({ focused }) => [s.rowLink, webPress, focused && focusRing]}>
          <Text style={s.link}>Create a free account</Text>
        </Pressable>
      </View>
    </AuthShell>
  );
}

const s = StyleSheet.create({
  forgot: { alignSelf: "flex-end", minHeight: 40, justifyContent: "center", marginTop: -10, marginBottom: 10 },
  link: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.primary },
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 16 },
  rowLink: { minHeight: 44, justifyContent: "center" },
  text: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary },
});
