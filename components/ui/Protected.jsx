// Apps: the watermark and copy deterrents are for the website (Protected.web.jsx).
import { View } from "react-native";

export default function Protected({ children, style }) {
  return <View style={style}>{children}</View>;
}
