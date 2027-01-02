// The frame shared by Log in, Sign up and Forgot password: one card on a phone,
// with a short introduction beside it on a wide screen.
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import Logo from "../ui/Logo";
import SiteFooter from "../ui/SiteFooter";

const POINTS = [
  ["book-outline", "Notes, past papers and practice questions for your exam"],
  ["timer-outline", "Timed tests in an exam-style screen"],
  ["business-outline", "Compare universities and work out your merit"],
];

export default function AuthShell({ title, subtitle, children }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={[s.scroll, { paddingTop: insets.top + (wide ? 40 : 24) }]} keyboardShouldPersistTaps="handled">
        <View style={[s.frame, wide && s.frameWide]}>
          {wide && (
            <View style={s.side}>
              <Logo size={72} />
              <Text style={s.brand}>Future With Farhan</Text>
              <Text style={s.tagline}>Learn • Prepare • Achieve</Text>
              <View style={{ gap: 18, marginTop: 36 }}>
                {POINTS.map(([icon, text]) => (
                  <View key={text} style={s.point}>
                    <Ionicons name={icon} size={20} color={Colors.orange} />
                    <Text style={s.pointText}>{text}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
          <View style={[s.main, wide && s.mainWide]}>
            {!wide && (
              <View style={{ alignItems: "center", marginBottom: 18 }}>
                <Logo size={64} />
                <Text style={s.brandSmall}>Future With Farhan</Text>
              </View>
            )}
            <Text style={[s.title, !wide && s.center]} accessibilityRole="header" aria-level={1}>{title}</Text>
            <Text style={[s.subtitle, !wide && s.center]}>{subtitle || " "}</Text>
            {children}
          </View>
        </View>
        <SiteFooter />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return (
    <View style={s.error} accessibilityRole="alert">
      <Ionicons name="alert-circle-outline" size={18} color={Colors.error} />
      <Text style={s.errorText}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 20, paddingBottom: 24 },
  frame: { width: "100%", maxWidth: 440, alignSelf: "center" },
  frameWide: { maxWidth: 940, flexDirection: "row", borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  side: { flex: 1, padding: 44, justifyContent: "center", backgroundColor: "#173746" },
  brand: { fontFamily: Fonts.headingBold, fontSize: 26, color: "#FFFFFF", marginTop: 20 },
  brandSmall: { fontFamily: Fonts.semiBold, fontSize: 14, color: Colors.textSecondary, marginTop: 8 },
  tagline: { fontFamily: Fonts.medium, fontSize: 14, color: "#DCE7EC", marginTop: 4 },
  point: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  pointText: { flex: 1, fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22, color: "#FFFFFF" },
  main: { width: "100%" },
  mainWide: { flex: 1.1, width: "auto", padding: 44 },
  title: { fontFamily: Fonts.headingBold, fontSize: 26, lineHeight: 33, color: Colors.textPrimary },
  // Room for two lines, so the form does not jump when the message appears.
  subtitle: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22, minHeight: 44, color: Colors.textSecondary, marginTop: 6, marginBottom: 20 },
  center: { textAlign: "center" },
  error: { flexDirection: "row", gap: 10, alignItems: "flex-start", padding: 12, borderRadius: 12, marginBottom: 16, backgroundColor: Colors.error + "14", borderWidth: 1, borderColor: Colors.error + "55" },
  errorText: { flex: 1, fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20, color: Colors.textPrimary },
});
