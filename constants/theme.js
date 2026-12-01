import { Appearance, Platform } from "react-native";

const KEY = "fwf_theme";

// "light" | "dark" | "system"
export function getThemeMode() {
  if (Platform.OS === "web") {
    try {
      const v = window.localStorage.getItem(KEY);
      if (v === "dark" || v === "light" || v === "system") return v;
    } catch (e) {
      // storage unavailable: fall through to the default
    }
    return "light";
  }
  // On phones the app follows the phone setting when it starts.
  // Change this to "light" to force the light theme on phones.
  return "system";
}

export function isDarkMode() {
  const mode = getThemeMode();
  if (mode === "dark") return true;
  if (mode === "light") return false;
  try {
    return Appearance.getColorScheme() === "dark";
  } catch (e) {
    return false;
  }
}

// Saves the choice and reloads so every screen is rebuilt with the new palette.
// Returns false where that is not possible (phones).
export function setThemeMode(mode) {
  if (Platform.OS !== "web") return false;
  try {
    window.localStorage.setItem(KEY, mode);
    window.location.reload();
    return true;
  } catch (e) {
    return false;
  }
}