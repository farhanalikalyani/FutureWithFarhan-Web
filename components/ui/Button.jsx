import { Pressable, Text, ActivityIndicator, StyleSheet, Platform } from "react-native";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

export const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;
export const focusRing =
  Platform.OS === "web"
    ? { outlineWidth: 2, outlineStyle: "solid", outlineColor: Colors.orange, outlineOffset: 2 }
    : null;

export default function Button({ title, onPress, loading, variant = "primary", style, icon, disabled }) {
  const isPrimary = variant === "primary";
  const isOutline = variant === "outline";
  const isGhost = variant === "ghost";
  const isDanger = variant === "danger";

  return (
    <Pressable
      onPress={onPress}
      disabled={loading || disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ hovered, pressed, focused }) => [
        styles.button,
        isPrimary && styles.primary,
        isOutline && styles.outline,
        isGhost && styles.ghost,
        isDanger && styles.danger,
        hovered && isPrimary && { backgroundColor: Colors.orangeDark },
        hovered && isOutline && { backgroundColor: Colors.cream },
        hovered && isDanger && { backgroundColor: "#DC2626" },
        pressed && { opacity: 0.88 },
        focused && focusRing,
        webPress,
        (loading || disabled) && { opacity: 0.55 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary || isDanger ? Colors.white : Colors.primary} size="small" />
      ) : (
        <Text style={[styles.text, (isOutline || isGhost) && styles.outlineText, isDanger && styles.dangerText]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center",
    paddingHorizontal: 24, flexDirection: "row", gap: 8,
  },
  primary: { backgroundColor: Colors.orange },
  outline: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: Colors.primary },
  ghost: { backgroundColor: "transparent" },
  danger: { backgroundColor: Colors.error },
  text: { color: Colors.white, fontSize: 15, fontFamily: Fonts.semiBold, letterSpacing: 0.1 },
  outlineText: { color: Colors.primary },
  dangerText: { color: Colors.white },
});
