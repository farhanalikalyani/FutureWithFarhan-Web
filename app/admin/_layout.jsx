import { useEffect, useState } from "react";
import { useRouter, Stack } from "expo-router";
import { View, ActivityIndicator, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { isUserAdmin } from "../../firebase/admin-check";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

export default function AdminLayout() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkAccess() {
      if (authLoading) return;
      if (!user) {
        router.replace("/(auth)/login");
        return;
      }
      try {
        const adminStatus = await isUserAdmin(user.uid);
        if (!active) return;
        if (adminStatus) {
          setIsAdmin(true);
          setChecking(false);
        } else {
          setDenied(true);
          setChecking(false);
          setTimeout(() => router.replace("/(tabs)"), 1800);
        }
      } catch (e) {
        console.log("Admin check error:", e);
        if (active) router.replace("/(tabs)");
      }
    }
    checkAccess();
    return () => { active = false; };
  }, [user, authLoading]);

  if (checking) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.checkingText}>Verifying administrator access...</Text>
      </View>
    );
  }

  if (denied) {
    return (
      <View style={styles.center}>
        <View style={styles.deniedBox}>
          <Ionicons name="shield-outline" size={38} color={Colors.error} />
        </View>
        <Text style={styles.deniedTitle}>Access Denied</Text>
        <Text style={styles.deniedText}>
          You don't have administrator permissions.{"\n"}Redirecting back to the app...
        </Text>
      </View>
    );
  }

  if (isAdmin) {
    return <Stack screenOptions={{ headerShown: false }} />;
  }

  return null;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
    padding: 24,
  },
  checkingText: {
    marginTop: 16,
    fontSize: 15,
    fontFamily: Fonts.medium,
    color: Colors.textSecondary,
  },
  deniedBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: Colors.error + "15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  deniedTitle: {
    fontSize: 22,
    fontFamily: Fonts.headingBold,
    color: Colors.error,
    marginBottom: 8,
  },
  deniedText: {
    fontSize: 14,
    fontFamily: Fonts.regular,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
});
