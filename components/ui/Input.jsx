import { View, TextInput, Text, StyleSheet, Pressable, Platform } from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

export default function Input({
  label, placeholder, value, onChangeText, secureTextEntry,
  keyboardType, error, autoCapitalize, leftIcon, rightElement, hint, autoComplete, onSubmitEditing,
}) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const isPassword = secureTextEntry;
  return (
    <View style={styles.wrapper}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[
        styles.inputRow,
        focused && styles.inputFocused,
        error && styles.inputError,
      ]}>
        {leftIcon && (
          <Ionicons name={leftIcon} size={18} color={error ? Colors.error : focused ? Colors.orange : Colors.textMuted} style={{ marginRight: 8 }} />
        )}
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={Colors.textMuted}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={isPassword && !visible}
          keyboardType={keyboardType || "default"}
          autoCapitalize={autoCapitalize || "none"}
          autoComplete={autoComplete}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label || placeholder}
        />
        {rightElement}
        {isPassword && (
          <Pressable onPress={() => setVisible(!visible)} accessibilityRole="button" accessibilityLabel={visible ? "Hide password" : "Show password"} style={styles.eyeBtn}>
            <Ionicons name={visible ? "eye-outline" : "eye-off-outline"} size={20} color={Colors.textMuted} />
          </Pressable>
        )}
      </View>
      {hint && !error && <Text style={styles.hint}>{hint}</Text>}
      {error && <Text style={styles.errorText} accessibilityRole="alert">{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 18 },
  label: { fontSize: 13, fontFamily: Fonts.semiBold, color: Colors.textPrimary, marginBottom: 7 },
  inputRow: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: Colors.white, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: 14, height: 52,
  },
  inputFocused: { borderColor: Colors.orange, backgroundColor: Colors.white },
  inputError: { borderColor: Colors.error },
  input: { flex: 1, fontSize: 15, fontFamily: Fonts.regular, color: Colors.textPrimary },
  eyeBtn: { padding: 4 },
  errorText: { color: Colors.error, fontSize: 12, fontFamily: Fonts.regular, marginTop: 5 },
  hint: { color: Colors.textMuted, fontSize: 12, fontFamily: Fonts.regular, marginTop: 5 },
});
