import { Stack } from "expo-router";
import { useEffect } from "react";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { APP_FONTS } from "../utils/appFonts";
import { AuthProvider } from "../context/AuthContext";
import { Platform } from "react-native";
import { Colors } from "../constants/colors";
import { isDarkMode } from "../constants/theme";
import { loadKatex } from "../utils/katexLoader";

SplashScreen.preventAutoHideAsync();

if (Platform.OS === "web" && typeof document !== "undefined") {
  document.documentElement.style.backgroundColor = Colors.background;
  document.documentElement.style.colorScheme = isDarkMode() ? "dark" : "light";
}

export default function RootLayout() {
  const [loaded, error] = useFonts(APP_FONTS);

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  // Get the formula renderer once the first screen is up, ready for notes and tests.
  useEffect(() => {
    const t = setTimeout(() => loadKatex().catch(() => {}), 2500);
    return () => clearTimeout(t);
  }, []);

  // If fonts fail to load, show the app anyway with system fonts. The website
  // never waits: text shows in a system font until its own arrives.
  if (Platform.OS !== "web" && !loaded && !error) return null;

  return (
    <AuthProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </AuthProvider>
  );
}