// Phones: a note as plain React Native text. The web build uses NoteContent.web.jsx.
import { View, Text, StyleSheet } from "react-native";
import MathText from "../exam/MathText";
import { parseNote } from "../../utils/noteFormat";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

const clean = (t) => t.replace(/\*\*|`/g, "");

export default function NoteContent({ text }) {
  return (
    <View>
      {parseNote(text).map((b, i) => {
        if (b.type === "ul" || b.type === "ol") {
          return b.items.map((t, j) => (
            <View key={i + "-" + j} style={st.li}>
              <Text style={st.p}>{b.type === "ul" ? "•" : j + 1 + "."}</Text>
              <View style={{ flex: 1 }}><MathText style={st.p}>{clean(t)}</MathText></View>
            </View>
          ));
        }
        if (b.type === "table") {
          return b.items.slice(1).map((row, j) => (
            <View key={i + "-" + j} style={st.row}>
              {row.map((c, k) => <MathText key={k} style={st.p}>{clean((b.items[0][k] || "") + ": " + c)}</MathText>)}
            </View>
          ));
        }
        return <MathText key={i} style={st[b.type]}>{clean(b.text)}</MathText>;
      })}
    </View>
  );
}

const st = StyleSheet.create({
  h2: { fontFamily: Fonts.headingBold, fontSize: 19, color: Colors.textPrimary, marginTop: 24, marginBottom: 8 },
  h3: { fontFamily: Fonts.semiBold, fontSize: 16, color: Colors.textPrimary, marginTop: 14, marginBottom: 6 },
  p: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 24, color: Colors.textPrimary },
  tip: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 22, color: Colors.textPrimary, backgroundColor: Colors.orangeSoft, padding: 12, borderRadius: 10, marginVertical: 8 },
  li: { flexDirection: "row", gap: 8, marginBottom: 4 },
  row: { borderBottomWidth: 1, borderColor: Colors.border, paddingVertical: 8 },
});
