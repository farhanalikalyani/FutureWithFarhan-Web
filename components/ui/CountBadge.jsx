import { Text, View } from "react-native";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

// A small number for new items. Shows nothing when there are none.
export default function CountBadge({ count, style }) {
  if (!count) return null;
  return (
    <View style={[{ minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: Colors.error, alignItems: "center", justifyContent: "center" }, style]}>
      <Text style={{ color: "#FFFFFF", fontSize: 11, lineHeight: 14, fontFamily: Fonts.bold }}>{count > 9 ? "9+" : count}</Text>
    </View>
  );
}
