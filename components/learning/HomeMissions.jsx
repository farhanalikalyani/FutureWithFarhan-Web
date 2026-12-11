// Home dashboard card: today's missions plus the top recommendation.
import { View, Text, Pressable, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { useLearningData, dailyGoalOf } from "./useLearningData";
import MissionList, { MissionSummary } from "./MissionList";
import { Card, Muted } from "./ui";
import { SectionHeader } from "../ui/Cards";
import { subjectLabel } from "../../constants/examProfiles";
import { weakTopics, recommendations, dailyMissions, daysSinceLastMock, ymdOf } from "../../utils/insights";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

const webPress = Platform.OS === "web" ? { cursor: "pointer" } : null;

export default function HomeMissions() {
  const { user } = useAuth();
  const router = useRouter();
  const { loading, profile, topics, unresolved, examResults } = useLearningData(user);

  const { missions, rec } = useMemo(() => {
    const weak = weakTopics(topics);
    const lastMockDays = daysSinceLastMock(examResults.map((r) => ({ ...r, createdAt: r.submittedAt })));
    const opts = { weak, unresolved, lastMockDays, subjectLabel };
    return {
      missions: dailyMissions({ ...opts, today: (profile?.activity || {})[ymdOf(new Date())], dailyGoal: dailyGoalOf(profile) }),
      rec: recommendations(opts)[0] || null,
    };
  }, [profile, topics, unresolved, examResults]);

  if (!user) return null;
  return (
    <View style={{ marginBottom: 20 }}>
      <SectionHeader title="Today's missions" actionLabel="My progress" onAction={() => router.push("/progress")} />
      <Card>
        {loading ? <Muted>Loading…</Muted> : (
          <>
            <MissionSummary missions={missions} />
            <MissionList missions={missions} onOpen={(r) => router.push(r)} />
          </>
        )}
        {!loading && rec && (
          <Pressable
            onPress={() => router.push(rec.route)}
            style={({ hovered }) => [{
              marginTop: 14, padding: 14, borderRadius: 16, flexDirection: "row", alignItems: "center", gap: 12,
              backgroundColor: hovered ? Colors.primaryLight : Colors.primary,
            }, webPress]}
            accessibilityRole="button"
            accessibilityLabel={`Suggested next: ${rec.title}. ${rec.reason}`}
          >
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.orange, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="bulb" size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontFamily: Fonts.semiBold, fontSize: Fonts.sizes.xs, color: "#FFFFFFAA", letterSpacing: 0.6 }}>SUGGESTED NEXT</Text>
              <Text style={{ fontFamily: Fonts.bold, fontSize: Fonts.sizes.sm, color: "#FFFFFF", marginTop: 2 }}>{rec.title}</Text>
              <Text style={{ fontFamily: Fonts.regular, fontSize: Fonts.sizes.xs, color: "#FFFFFFCC", marginTop: 2 }}>{rec.reason}</Text>
            </View>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </Pressable>
        )}
      </Card>
    </View>
  );
}
