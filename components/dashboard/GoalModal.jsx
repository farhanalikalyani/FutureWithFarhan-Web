import { useEffect, useState } from "react";
import { Modal, View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress } from "../ui/Cards";

const PRESETS = [10, 20, 30, 50, 100];

export default function GoalModal({ visible, current, onClose, onSave }) {
  const [text, setText] = useState(String(current));
  const [error, setError] = useState("");

  useEffect(() => {
    if (visible) { setText(String(current)); setError(""); }
  }, [visible, current]);

  function submit() {
    const n = Number(text);
    if (!Number.isInteger(n) || n < 1 || n > 500) { setError("Enter a whole number from 1 to 500."); return; }
    onSave(n);
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet}>
          <Text style={s.title}>Daily question target</Text>
          <Text style={s.hint}>How many questions do you want to answer each day?</Text>
          <View style={s.chips}>
            {PRESETS.map((p) => (
              <Pressable
                key={p}
                onPress={() => { setText(String(p)); setError(""); }}
                accessibilityRole="button"
                accessibilityState={{ selected: text === String(p) }}
                style={({ focused }) => [s.chip, text === String(p) && s.chipActive, focused && focusRing, webPress]}
              >
                <Text style={[s.chipText, text === String(p) && s.chipTextActive]}>{p}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={s.label}>Or enter your own</Text>
          <TextInput
            value={text}
            onChangeText={(v) => { setText(v); setError(""); }}
            keyboardType="numeric"
            style={s.input}
            accessibilityLabel="Daily question target"
            maxLength={3}
          />
          {!!error && <Text style={s.error} accessibilityRole="alert">{error}</Text>}
          <View style={s.actions}>
            <Pressable onPress={onClose} accessibilityRole="button" style={({ focused }) => [s.ghost, focused && focusRing, webPress]}>
              <Text style={s.ghostText}>Cancel</Text>
            </Pressable>
            <Pressable onPress={submit} accessibilityRole="button" style={({ hovered, focused }) => [s.primary, hovered && { backgroundColor: Colors.orangeDark }, focused && focusRing, webPress]}>
              <Text style={s.primaryText}>Save target</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,38,48,0.45)", alignItems: "center", justifyContent: "center", padding: 16 },
  sheet: { width: "100%", maxWidth: 380, backgroundColor: Colors.white, borderRadius: 22, padding: 20 },
  title: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  hint: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, marginTop: 4, marginBottom: 14 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  chip: { minWidth: 52, height: 38, borderRadius: 999, borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  chipActive: { backgroundColor: Colors.orange, borderColor: Colors.orange },
  chipText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  label: { fontFamily: Fonts.semiBold, fontSize: 12, color: Colors.textPrimary, marginBottom: 6 },
  input: { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, paddingHorizontal: 12, height: 44, fontFamily: Fonts.regular, fontSize: 14, color: Colors.textPrimary },
  error: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.error, marginTop: 8 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 18 },
  ghost: { height: 42, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  ghostText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary },
  primary: { height: 42, paddingHorizontal: 18, borderRadius: 12, backgroundColor: Colors.orange, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.white },
});