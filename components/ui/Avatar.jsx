import { Image, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../../context/AuthContext";
import { useProfilePhoto } from "../../utils/profilePhoto";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

// The signed-in student's picture, or the first letter of their name.
export default function Avatar({ size = 40, color = Colors.primary }) {
  const { user } = useAuth();
  const photo = useProfilePhoto(user?.uid) || user?.photoURL;
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (photo) return <Image source={{ uri: photo }} style={shape} accessibilityLabel="Profile picture" />;
  const letter = (user?.displayName || user?.email || "S")[0].toUpperCase();
  return (
    <View style={[s.circle, shape, { backgroundColor: color }]}>
      <Text style={[s.letter, { fontSize: Math.round(size * 0.4) }]}>{letter}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center" },
  letter: { color: "#FFFFFF", fontFamily: Fonts.heading },
});
