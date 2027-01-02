import { View, Text, ScrollView, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { FeatureCard, SectionHeader, ResponsiveGrid } from "../ui/Cards";
import ExamSwitcher from "../prep/ExamSwitcher";
import { NAV_GROUPS, findItem, routeFor } from "./navItems";

// A page that lists the pages of one or more areas. forExam: shows the student's
// exam on top, because the pages below open on it. also: [title, item names]
// for pages of another area that help here.
export default function HubScreen({ title, subtitle, groupIds, forExam, also }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pad = width < 600 ? 16 : 24;
  const groups = groupIds.map((id) => NAV_GROUPS.find((g) => g.id === id));
  const sections = [
    ...groups.map((g) => ({ title: groups.length > 1 ? g.title : null, items: g.items.map((i) => findItem(i.name)) })),
    ...(also ? [{ title: also[0], items: also[1].map(findItem) }] : []),
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: Colors.background }}
      contentContainerStyle={{ padding: pad, paddingTop: insets.top + pad, paddingBottom: 32, maxWidth: 1120, width: "100%", alignSelf: "center" }}
    >
      <Text style={{ fontFamily: Fonts.headingBold, fontSize: 26, color: Colors.textPrimary }} accessibilityRole="header" aria-level={1}>{title}</Text>
      {!!subtitle && <Text style={{ fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22, color: Colors.textSecondary, marginTop: 4 }}>{subtitle}</Text>}
      {forExam && <ExamSwitcher style={{ marginTop: 18 }} note="The pages below open on this exam. You can still choose any other exam there." />}
      {sections.map((sec, i) => (
        <View key={sec.title || i} style={{ marginTop: 24 }}>
          {!!sec.title && <SectionHeader title={sec.title} />}
          <ResponsiveGrid minItemWidth={width < 360 ? 260 : width < 600 ? 150 : 220}>
            {sec.items.map((item) => (
              <FeatureCard key={item.name} icon={item.icon + "-outline"} title={item.label} description={item.desc} color={item.color} onPress={() => router.push(routeFor(item.name))} />
            ))}
          </ResponsiveGrid>
        </View>
      ))}
    </ScrollView>
  );
}
