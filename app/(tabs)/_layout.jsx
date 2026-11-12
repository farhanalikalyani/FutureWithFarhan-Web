import { Tabs } from "expo-router";
import { useWindowDimensions } from "react-native";
import AppTabBar, { DESKTOP_BREAKPOINT } from "../../components/nav/AppTabBar";

// All files inside app/(tabs) are registered automatically.
// AppTabBar decides what is shown: a left sidebar on wide screens,
// a five-item bottom bar on small screens.
export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarPosition: isDesktop ? "left" : "bottom",
      }}
    />
  );
}