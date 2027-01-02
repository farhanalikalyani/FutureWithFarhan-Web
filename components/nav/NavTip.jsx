// The label beside a sidebar item: its name and what it is for. It shows on
// hover and on keyboard focus, and Escape hides it. `tip` is {label, desc, top, left}.
import { StyleSheet, Text, View } from "react-native";
import { Fonts } from "../../constants/fonts";

export default function NavTip({ tip }) {
  if (!tip) return null;
  return (
    <View style={[s.tip, { top: tip.top, left: tip.left }]} pointerEvents="none" aria-hidden>
      <Text style={s.label}>{tip.label}</Text>
      {!!tip.desc && <Text style={s.desc}>{tip.desc}</Text>}
    </View>
  );
}

// Fixed dark colours, so it stands out in light and dark mode.
const s = StyleSheet.create({
  tip: { position: "absolute", width: 232, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, backgroundColor: "#0F2630", borderWidth: 1, borderColor: "#2B5669", zIndex: 30 },
  label: { fontFamily: Fonts.semiBold, fontSize: 13, lineHeight: 18, color: "#FFFFFF" },
  desc: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 17, color: "#DCE7EC" },
});
