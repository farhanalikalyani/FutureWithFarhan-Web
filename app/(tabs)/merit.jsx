import { useState } from "react";
import { View, Text, ScrollView, TextInput, Pressable, Linking, StyleSheet, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { shadowSm, webPress, focusRing } from "../../components/ui/Cards";
import { FORMULAS, CHECKED_ON } from "../../utils/meritFormulas";

const STATUS_STYLE = {
  checked: { color: Colors.success, icon: "checkmark-circle" },
  single: { color: Colors.warning, icon: "alert-circle" },
  none: { color: Colors.textSecondary, icon: "information-circle" },
};

function initVals(f) {
  const v = {};
  (f.parts || []).forEach((p) => { v[p.key] = { got: "", total: p.total ? String(p.total) : "" }; });
  return v;
}

function parseNum(t) {
  const s = String(t == null ? "" : t).trim();
  if (s === "") return NaN;
  const n = Number(s);
  return isFinite(n) ? n : NaN;
}

export default function MeritScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pad = width < 600 ? 16 : 24;
  const [sel, setSel] = useState(FORMULAS[0].id);
  const [vals, setVals] = useState(initVals(FORMULAS[0]));
  const [closing, setClosing] = useState("");
  const [res, setRes] = useState(null);
  const f = FORMULAS.find((x) => x.id === sel);
  const st = STATUS_STYLE[f.status];

  function choose(x) { setSel(x.id); setVals(initVals(x)); setClosing(""); setRes(null); }
  function setVal(key, field, v) {
    setVals((p) => ({ ...p, [key]: { ...p[key], [field]: v } }));
    setRes(null);
  }

  function calculate() {
    const errors = [];
    const rows = [];
    let total = 0;
    f.parts.forEach((p) => {
      const got = parseNum(vals[p.key].got);
      const out = parseNum(vals[p.key].total);
      if (isNaN(got) || isNaN(out)) { errors.push(p.label + ": enter your marks and the total marks."); return; }
      if (out <= 0) { errors.push(p.label + ": total marks must be more than 0."); return; }
      if (got < 0 || got > out) { errors.push(p.label + ": your marks must be between 0 and " + out + "."); return; }
      const pts = (got / out) * p.weight;
      total += pts;
      rows.push({ label: p.label, weight: p.weight, pct: (got / out) * 100, pts });
    });
    setRes(errors.length ? { errors } : { total, rows });
  }

  const close = parseNum(closing);
  const diff = res && res.rows && !isNaN(close) ? res.total - close : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.background }} contentContainerStyle={{ padding: pad, paddingTop: insets.top + pad, paddingBottom: 40, maxWidth: 760, width: "100%", alignSelf: "center" }} keyboardShouldPersistTaps="handled">
      <Text style={s.h1} accessibilityRole="header">Merit calculator</Text>
      <Text style={s.sub}>Formulas last checked {CHECKED_ON}. Universities change them, so confirm on the official site before you decide.</Text>

      <View style={s.chips}>
        {FORMULAS.map((x) => (
          <Pressable key={x.id} onPress={() => choose(x)} accessibilityRole="button" accessibilityState={{ selected: sel === x.id }} style={({ hovered, focused }) => [s.chip, sel === x.id && { backgroundColor: Colors.primary, borderColor: Colors.primary }, hovered && sel !== x.id && { backgroundColor: Colors.hover }, focused && focusRing, webPress]}>
            <Text style={[s.chipText, sel === x.id && { color: "#FFFFFF" }]}>{x.name}</Text>
          </Pressable>
        ))}
      </View>

      <View style={[s.card, shadowSm]}>
        <View style={s.cardHead}>
          <View style={[s.icon, { backgroundColor: f.color + "22" }]}><Ionicons name={f.icon} size={22} color={f.color} /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.cardTitle}>{f.name}</Text>
            <Text style={s.cardSub}>{f.full}</Text>
          </View>
        </View>
        <View style={s.statusRow}>
          <Ionicons name={st.icon} size={16} color={st.color} />
          <Text style={[s.statusText, { color: st.color }]}>{f.statusText}</Text>
        </View>

        {f.parts ? (
          <>
            <View style={s.weights}>
              {f.parts.map((p) => (
                <View key={p.key} style={s.weight}><Text style={s.weightNum}>{p.weight}%</Text><Text style={s.weightLbl} numberOfLines={1}>{p.label}</Text></View>
              ))}
            </View>
            {!!f.note && <Text style={s.note}>{f.note}</Text>}

            {f.parts.map((p) => (
              <View key={p.key} style={{ marginTop: 14 }}>
                <Text style={s.label}>{p.label} ({p.weight}%)</Text>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.mini}>Your marks</Text>
                    <TextInput value={vals[p.key].got} onChangeText={(v) => setVal(p.key, "got", v)} keyboardType="numeric" placeholder="0" placeholderTextColor={Colors.textMuted} style={s.input} accessibilityLabel={p.label + " marks obtained"} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.mini}>Out of</Text>
                    <TextInput value={vals[p.key].total} onChangeText={(v) => setVal(p.key, "total", v)} keyboardType="numeric" placeholder="total marks" placeholderTextColor={Colors.textMuted} style={s.input} accessibilityLabel={p.label + " total marks"} />
                  </View>
                </View>
              </View>
            ))}

            <Pressable onPress={calculate} accessibilityRole="button" style={({ hovered, focused }) => [s.btn, hovered && { backgroundColor: Colors.actionHover }, focused && focusRing, webPress]}>
              <Ionicons name="calculator-outline" size={18} color="#FFFFFF" />
              <Text style={s.btnText}>Calculate my aggregate</Text>
            </Pressable>

            {res && res.errors && (
              <View style={s.errBox} accessibilityRole="alert">
                {res.errors.map((e) => <Text key={e} style={s.errText}>{e}</Text>)}
              </View>
            )}

            {res && res.rows && (
              <View style={s.result}>
                <Text style={s.aggLabel}>Your aggregate</Text>
                <Text style={s.agg}>{res.total.toFixed(2)}%</Text>
                {res.rows.map((r) => (
                  <View key={r.label} style={s.row}>
                    <Text style={s.rowLabel} numberOfLines={1}>{r.label}  ({r.pct.toFixed(1)}%)</Text>
                    <Text style={s.rowVal}>{r.pts.toFixed(2)} / {r.weight}</Text>
                  </View>
                ))}
                <Text style={[s.label, { marginTop: 16 }]}>Compare with a closing merit (optional)</Text>
                <TextInput value={closing} onChangeText={setClosing} keyboardType="numeric" placeholder="e.g. last year's closing aggregate" placeholderTextColor={Colors.textMuted} style={s.input} accessibilityLabel="Closing merit to compare" />
                {diff !== null && (
                  <Text style={[s.diff, { color: diff >= 0 ? Colors.success : Colors.error }]}>
                    {diff >= 0 ? "You are " + diff.toFixed(2) + " points above that figure." : "You are " + Math.abs(diff).toFixed(2) + " points below that figure."}
                  </Text>
                )}
                <Text style={s.fine}>Closing merits change every year and by program, so this is only a guide.</Text>
              </View>
            )}
          </>
        ) : (
          <Text style={s.info}>{f.info}</Text>
        )}

        <Pressable onPress={() => Linking.openURL(f.site)} accessibilityRole="link" style={({ focused }) => [s.siteBtn, focused && focusRing, webPress]}>
          <Ionicons name="open-outline" size={16} color={Colors.orange} />
          <Text style={s.siteText}>Official website</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  h1: { fontFamily: Fonts.headingBold, fontSize: 26, color: Colors.textPrimary },
  sub: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary, marginTop: 4, lineHeight: 19 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 16 },
  chip: { borderWidth: 1, borderColor: Colors.border, borderRadius: 999, paddingHorizontal: 14, height: 36, alignItems: "center", justifyContent: "center", backgroundColor: Colors.white },
  chipText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary },
  card: { backgroundColor: Colors.white, borderRadius: 20, borderWidth: 1, borderColor: Colors.border, padding: 18 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  cardSub: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 },
  statusText: { flex: 1, fontFamily: Fonts.medium, fontSize: 12 },
  weights: { flexDirection: "row", gap: 8, marginTop: 14 },
  weight: { flex: 1, backgroundColor: Colors.background, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, padding: 10, alignItems: "center" },
  weightNum: { fontFamily: Fonts.headingBold, fontSize: 18, color: Colors.orangeText },
  weightLbl: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary, marginTop: 2, textAlign: "center" },
  note: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, marginTop: 12, lineHeight: 18 },
  label: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary, marginBottom: 6 },
  mini: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginBottom: 4 },
  input: { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, paddingHorizontal: 12, height: 44, fontFamily: Fonts.regular, fontSize: 14, color: Colors.textPrimary },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: Colors.action, borderRadius: 12, height: 48, marginTop: 18 },
  btnText: { fontFamily: Fonts.semiBold, fontSize: 14, color: "#FFFFFF" },
  errBox: { marginTop: 12, backgroundColor: Colors.error + "18", borderRadius: 12, padding: 12, gap: 4 },
  errText: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.error },
  result: { marginTop: 16, backgroundColor: Colors.background, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 16 },
  aggLabel: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSecondary, textAlign: "center" },
  agg: { fontFamily: Fonts.headingBold, fontSize: 40, color: Colors.orangeText, textAlign: "center", marginBottom: 10 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 8, paddingVertical: 8, borderTopWidth: 1, borderTopColor: Colors.border },
  rowLabel: { flex: 1, fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSecondary },
  rowVal: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary },
  diff: { fontFamily: Fonts.semiBold, fontSize: 13, marginTop: 10 },
  fine: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textMuted, marginTop: 10 },
  info: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, lineHeight: 21, marginTop: 14 },
  siteBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 18, alignSelf: "flex-start" },
  siteText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.orangeText },
});