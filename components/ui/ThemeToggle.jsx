import { Pressable, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { isDarkMode, setThemeMode } from "../../constants/theme";
import { focusRing, webPress } from "./Cards";

// Shown on web only. Phones follow the phone's own dark mode setting.
export default function ThemeToggle() {
  if (Platform.OS !== "web") return null;
  const dark = isDarkMode();
  return (
    <Pressable
      onPress={() => setThemeMode(dark ? "light" : "dark")}
      accessibilityRole="button"
      accessibilityLabel={dark ? "Switch to light mode" : "Switch to dark mode"}
      style={({ hovered, focused }) => [
        { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
        hovered && { backgroundColor: Colors.hover },
        focused && focusRing,
        webPress,
      ]}
    >
      <Ionicons name={dark ? "sunny-outline" : "moon-outline"} size={19} color={Colors.primary} />
    </Pressable>
  );
}