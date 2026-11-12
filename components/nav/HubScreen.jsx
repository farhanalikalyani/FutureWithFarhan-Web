import { View, Text, ScrollView, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { FeatureCard, SectionHeader, ResponsiveGrid } from "../ui/Cards";
import { NAV_GROUPS, routeFor } from "./navItems";

export default function HubScreen({ title, subtitle, groupIds }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pad = width < 600 ? 16 : 24;
  const groups = NAV_GROUPS.filter((g) => !groupIds || groupIds.includes(g.id));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: Colors.background }}
      contentContainerStyle={{
        padding: pad,
        paddingTop: insets.top + pad,
        paddingBottom: 32,
        maxWidth: 1120,
        width: "100%",
        alignSelf: "center",
      }}
    >
      <Text style={{ fontFamily: Fonts.headingBold, fontSize: 26, color: Colors.textPrimary }} accessibilityRole="header">
        {title}
      </Text>
      {!!subtitle && (
        <Text style={{ fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, marginTop: 4 }}>
          {subtitle}
        </Text>
      )}
      {groups.map((g) => (
        <View key={g.id} style={{ marginTop: 24 }}>
          <SectionHeader title={g.title} />
          <ResponsiveGrid minItemWidth={190}>
            {g.items.map((item) => (
              <FeatureCard
                key={item.name}
                icon={item.icon + "-outline"}
                title={item.label}
                description={item.desc}
                color={g.color}
                onPress={() => router.push(routeFor(item.name))}
              />
            ))}
          </ResponsiveGrid>
        </View>
      ))}
    </ScrollView>
  );
}