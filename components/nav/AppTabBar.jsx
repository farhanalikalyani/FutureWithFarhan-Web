import { useEffect, useState } from "react";
import { usePathname, useRouter } from "expo-router";
import { View, Text, Pressable, ScrollView, Platform, StyleSheet, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress } from "../ui/Cards";
import Avatar from "../ui/Avatar";
import Logo from "../ui/Logo";
import CountBadge from "../ui/CountBadge";
import { useAnnouncements } from "../../utils/announcements";
import { recordVisit } from "../dashboard/activity";
import { SIDEBAR_MAIN, SIDEBAR_MORE, MOBILE_TABS, LEARNING_ROUTES, menuName, resolveMobileTab, routeFor } from "./navItems";

export const DESKTOP_BREAKPOINT = 1024;
const COLLAPSE_KEY = "fwf_sidebar_collapsed";
const MORE_KEY = "fwf_sidebar_more";

const icon = (base, active) => (active ? base : base + "-outline");

function SidebarItem({ item, active, child, collapsed, badge, onPress }) {
  // When collapsed, show the browser's native tooltip with the item name
  const setTip = (node) => {
    if (Platform.OS !== "web" || !node || !node.setAttribute) return;
    if (collapsed) node.setAttribute("title", item.label);
    else node.removeAttribute("title");
  };
  return (
    <Pressable
      ref={setTip}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${item.label}, ${badge} new` : item.label}
      accessibilityState={{ selected: active }}
      style={({ hovered, pressed, focused }) => [
        s.item,
        child && !collapsed && s.itemChild,
        collapsed && s.itemCollapsed,
        active && s.itemActive,
        !active && hovered && s.itemHover,
        pressed && { opacity: 0.85 },
        focused && focusRing,
        webPress,
      ]}
    >
      {active && <View style={s.activeBar} />}
      <Ionicons name={icon(item.icon, active)} size={child ? 17 : 20} color={active ? Colors.orange : Colors.textSecondary} />
      {!collapsed && (
        <Text numberOfLines={1} style={[s.itemLabel, active && s.itemLabelActive]}>{item.label}</Text>
      )}
      <CountBadge count={badge} style={collapsed && { position: "absolute", top: 2, right: 6 }} />
    </Pressable>
  );
}

function Sidebar({ activeName, go }) {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const { badge } = useAnnouncements(user?.uid);
  const name = user?.displayName || user?.email || "Student";

  useEffect(() => {
    AsyncStorage.getItem(COLLAPSE_KEY).then((v) => { if (v === "1") setCollapsed(true); }).catch(() => {});
    AsyncStorage.getItem(MORE_KEY).then((v) => { if (v === "1") setMoreOpen(true); }).catch(() => {});
  }, []);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    AsyncStorage.setItem(COLLAPSE_KEY, next ? "1" : "0").catch(() => {});
  };

  const toggleMore = () => {
    setMoreOpen(!moreOpen);
    AsyncStorage.setItem(MORE_KEY, moreOpen ? "0" : "1").catch(() => {});
  };

  const row = (item, child) => (
    <SidebarItem
      key={item.name}
      item={item}
      child={child}
      active={activeName === item.name}
      collapsed={collapsed}
      badge={item.name === "notifications" ? badge : 0}
      onPress={() => go(item.name)}
    />
  );
  // The pages of an area show under it while the student is in that area.
  const inArea = (item) => item.children && (activeName === item.name || item.children.some((c) => c.name === activeName));
  // A page from the closed list still shows where the student is.
  const more = moreOpen ? SIDEBAR_MORE : SIDEBAR_MORE.filter((i) => i.name === activeName);

  return (
    <View style={[s.sidebar, { width: collapsed ? 76 : 248 }]}>
      <View style={[s.brandRow, collapsed && { justifyContent: "center", paddingHorizontal: 0 }]}>
        <Logo size={44} />
        {!collapsed && (
          <View style={{ flex: 1 }}>
            <Text style={s.brandName} numberOfLines={1}>Future With Farhan</Text>
            <Text style={s.brandSub} numberOfLines={1}>Your learning companion</Text>
          </View>
        )}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ height: 12 }} />
        {SIDEBAR_MAIN.map((item) => (
          <View key={item.name}>
            {row(item)}
            {inArea(item) && item.children.map((c) => row(c, true))}
          </View>
        ))}
        <View style={s.groupRule} />
        <Pressable
          onPress={toggleMore}
          accessibilityRole="button"
          accessibilityLabel="More tools"
          accessibilityState={{ expanded: moreOpen }}
          aria-expanded={moreOpen}
          style={({ hovered, focused }) => [s.item, collapsed && s.itemCollapsed, hovered && s.itemHover, focused && focusRing, webPress]}
        >
          <Ionicons name={moreOpen ? "chevron-up" : "chevron-down"} size={18} color={Colors.textSecondary} />
          {!collapsed && <Text style={s.itemLabel}>More tools</Text>}
        </Pressable>
        {more.map((item) => row(item))}
      </ScrollView>

      <View style={s.footer}>
        <View style={[s.userRow, collapsed && { justifyContent: "center" }]}>
          <Avatar size={36} />
          {!collapsed && (
            <View style={{ flex: 1 }}>
              <Text style={s.userName} numberOfLines={1}>{name}</Text>
              <Text style={s.userSub} numberOfLines={1}>Signed in</Text>
            </View>
          )}
        </View>
        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityLabel={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          style={({ hovered, focused }) => [s.collapseBtn, hovered && s.itemHover, focused && focusRing, webPress]}
        >
          <Ionicons name={collapsed ? "chevron-forward" : "chevron-back"} size={18} color={Colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

function BottomBar({ activeTab, go }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.dock, { paddingBottom: Math.max(insets.bottom, 6) }]} accessibilityRole="tablist">
      {MOBILE_TABS.map((t) => {
        const active = t.name === activeTab;
        return (
          <Pressable
            key={t.name}
            onPress={() => go(t.name)}
            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: active }}
            style={({ hovered, focused }) => [s.tab, hovered && s.itemHover, focused && focusRing, webPress]}
          >
            <Ionicons name={icon(t.icon, active)} size={22} color={active ? Colors.orange : Colors.textSecondary} />
            <Text numberOfLines={1} style={[s.tabLabel, active && s.tabLabelActive]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function AppTabBar({ state, navigation, descriptors }) {
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const activeName = state.routes[state.index]?.name;
  const pathname = usePathname();
  const router = useRouter();
  const menu = menuName(activeName, pathname);
  const go = (name) => {
    // Comparison and the list are two pages of one tab, so they need their address.
    if (name === "compare" || name === "universities") router.navigate(routeFor(name));
    else navigation.navigate(name);
  };

  // Keep a history of learning screens for Continue Learning
  useEffect(() => {
    if (user?.uid && LEARNING_ROUTES.includes(activeName)) recordVisit(user.uid, activeName);
  }, [activeName, user?.uid]);

  const current = descriptors ? descriptors[state.routes[state.index].key] : null;
  const tabStyle = current && current.options ? current.options.tabBarStyle : null;
  if (tabStyle && tabStyle.display === "none") return null;
  if (width >= DESKTOP_BREAKPOINT) return <Sidebar activeName={menu} go={go} />;
  return <BottomBar activeTab={resolveMobileTab(activeName)} go={go} />;
}

const s = StyleSheet.create({
  sidebar: { backgroundColor: Colors.white, borderRightWidth: 1, borderRightColor: Colors.border, alignSelf: "stretch" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, height: 72, borderBottomWidth: 1, borderBottomColor: Colors.border },
  brandName: { fontFamily: Fonts.heading, fontSize: 15, color: Colors.textPrimary },
  brandSub: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary },
  groupRule: { height: 1, backgroundColor: Colors.border, marginVertical: 10, marginHorizontal: 12 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, height: 40, paddingHorizontal: 12, borderRadius: 12, marginBottom: 2 },
  itemChild: { height: 36, paddingLeft: 30 },
  itemCollapsed: { justifyContent: "center", paddingHorizontal: 0 },
  itemActive: { backgroundColor: Colors.cream },
  itemHover: { backgroundColor: Colors.hover },
  activeBar: { position: "absolute", left: 0, top: 9, bottom: 9, width: 3, borderRadius: 2, backgroundColor: Colors.orange },
  itemLabel: { flex: 1, fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary },
  itemLabelActive: { fontFamily: Fonts.semiBold, color: Colors.primary },
  footer: { borderTopWidth: 1, borderTopColor: Colors.border, padding: 12, gap: 6 },
  userRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8 },
  userName: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary },
  userSub: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary },
  collapseBtn: { height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  dock: { flexDirection: "row", backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 6, paddingHorizontal: 4 },
  tab: { flex: 1, minWidth: 0, height: 50, borderRadius: 12, alignItems: "center", justifyContent: "center", gap: 3 },
  tabLabel: { fontFamily: Fonts.medium, fontSize: 11, color: Colors.textSecondary },
  tabLabelActive: { fontFamily: Fonts.semiBold, color: Colors.textPrimary },
});