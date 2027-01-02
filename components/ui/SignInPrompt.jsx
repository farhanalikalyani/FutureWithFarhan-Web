import { View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { EmptyState } from "./EmptyState";
import Button from "./Button";

// Shown on a study page to a visitor who is not signed in, in place of an empty list.
export default function SignInPrompt({ icon = "log-in-outline", title, text }) {
  const router = useRouter();
  return (
    <View style={s.box}>
      <EmptyState icon={icon} title={title} subtitle={text} actionLabel="Create a free account" onAction={() => router.push("/(auth)/register")} />
      <Button title="I already have an account" variant="outline" onPress={() => router.push("/(auth)/login")} style={s.second} />
    </View>
  );
}

const s = StyleSheet.create({
  box: { alignItems: "center", paddingBottom: 32 },
  second: { marginTop: -36, minWidth: 240 },
});
