import { useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView, Platform, StyleSheet, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { focusRing, webPress } from "../ui/Cards";
import { recordVisit } from "../dashboard/activity";
import { NAV_GROUPS, MOBILE_TABS, LEARNING_ROUTES, resolveMobileTab } from "./navItems";

export const DESKTOP_BREAKPOINT = 1024;
const COLLAPSE_KEY = "fwf_sidebar_collapsed";

const icon = (base, active) => (active ? base : base + "-outline");

const pillShadow = Platform.select({
  web: { boxShadow: "0 10px 28px rgba(23,55,70,0.28)" },
  default: { elevation: 8 },
});

function SidebarItem({ item, active, collapsed, onPress }) {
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
      accessibilityLabel={item.label}
      accessibilityState={{ selected: active }}
      style={({ hovered, pressed, focused }) => [
        s.item,
        collapsed && s.itemCollapsed,
        active && s.itemActive,
        !active && hovered && s.itemHover,
        pressed && { opacity: 0.85 },
        focused && focusRing,
        webPress,
      ]}
    >
      {active && <View style={s.activeBar} />}
      <Ionicons name={icon(item.icon, active)} size={20} color={active ? Colors.orange : Colors.textSecondary} />
      {!collapsed && (
        <Text numberOfLines={1} style={[s.itemLabel, active && s.itemLabelActive]}>{item.label}</Text>
      )}
    </Pressable>
  );
}

function Sidebar({ activeName, go }) {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const name = user?.displayName || user?.email || "Student";

  useEffect(() => {
    AsyncStorage.getItem(COLLAPSE_KEY).then((v) => { if (v === "1") setCollapsed(true); }).catch(() => {});
  }, []);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    AsyncStorage.setItem(COLLAPSE_KEY, next ? "1" : "0").catch(() => {});
  };

  return (
    <View style={[s.sidebar, { width: collapsed ? 76 : 248 }]}>
      <View style={[s.brandRow, collapsed && { justifyContent: "center", paddingHorizontal: 0 }]}>
        <View style={s.logo}>
          <Text style={s.logoText}>FWF</Text>
          <View style={s.logoDot} />
        </View>
        {!collapsed && (
          <View style={{ flex: 1 }}>
            <Text style={s.brandName} numberOfLines={1}>Future With Farhan</Text>
            <Text style={s.brandSub} numberOfLines={1}>Your learning companion</Text>
          </View>
        )}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        {NAV_GROUPS.map((group) => (
          <View key={group.id} style={{ marginTop: 14 }}>
            {collapsed ? (
              <View style={s.groupRule} />
            ) : (
              <Text style={s.groupTitle}>{group.title.toUpperCase()}</Text>
            )}
            {group.items.map((item) => (
              <SidebarItem
                key={item.name}
                item={item}
                active={activeName === item.name}
                collapsed={collapsed}
                onPress={() => go(item.name)}
              />
            ))}
          </View>
        ))}
      </ScrollView>

      <View style={s.footer}>
        <View style={[s.userRow, collapsed && { justifyContent: "center" }]}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{name[0].toUpperCase()}</Text>
          </View>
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
    <View style={[s.dock, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={[s.pill, pillShadow]} accessibilityRole="tablist">
        {MOBILE_TABS.map((t) => {
          const active = t.name === activeTab;
          return (
            <Pressable
              key={t.name}
              onPress={() => go(t.name)}
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              accessibilityState={{ selected: active }}
              style={({ hovered, focused }) => [
                s.tab,
                active && s.tabActive,
                !active && hovered && s.tabHover,
                focused && focusRing,
                webPress,
              ]}
            >
              <Ionicons name={icon(t.icon, active)} size={21} color={active ? Colors.white : "rgba(255,255,255,0.72)"} />
              {active && <Text numberOfLines={1} style={s.tabLabel}>{t.label}</Text>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function AppTabBar({ state, navigation, descriptors }) {
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const activeName = state.routes[state.index]?.name;
  const go = (name) => navigation.navigate(name);

  // Keep a history of learning screens for Continue Learning
  useEffect(() => {
    if (user?.uid && LEARNING_ROUTES.includes(activeName)) recordVisit(user.uid, activeName);
  }, [activeName, user?.uid]);

  const current = descriptors ? descriptors[state.routes[state.index].key] : null;
  const tabStyle = current && current.options ? current.options.tabBarStyle : null;
  if (tabStyle && tabStyle.display === "none") return null;
  if (width >= DESKTOP_BREAKPOINT) return <Sidebar activeName={activeName} go={go} />;
  return <BottomBar activeTab={resolveMobileTab(activeName)} go={go} />;
}

const s = StyleSheet.create({
  sidebar: { backgroundColor: Colors.white, borderRightWidth: 1, borderRightColor: Colors.border, alignSelf: "stretch" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, height: 72, borderBottomWidth: 1, borderBottomColor: Colors.border },
  logo: { width: 40, height: 40, borderRadius: 13, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  logoText: { color: "#FFFFFF", fontFamily: Fonts.headingBold, fontSize: 13 },
  logoDot: { position: "absolute", right: 5, top: 5, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.orange },
  brandName: { fontFamily: Fonts.heading, fontSize: 15, color: Colors.textPrimary },
  brandSub: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary },
  groupTitle: { fontFamily: Fonts.semiBold, fontSize: 11, color: Colors.textMuted, letterSpacing: 0.8, marginBottom: 6, paddingLeft: 10 },
  groupRule: { height: 1, backgroundColor: Colors.border, marginBottom: 8, marginHorizontal: 12 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, height: 40, paddingHorizontal: 12, borderRadius: 12, marginBottom: 2 },
  itemCollapsed: { justifyContent: "center", paddingHorizontal: 0 },
  itemActive: { backgroundColor: Colors.cream },
  itemHover: { backgroundColor: Colors.hover },
  activeBar: { position: "absolute", left: 0, top: 9, bottom: 9, width: 3, borderRadius: 2, backgroundColor: Colors.orange },
  itemLabel: { flex: 1, fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary },
  itemLabelActive: { fontFamily: Fonts.semiBold, color: Colors.primary },
  footer: { borderTopWidth: 1, borderTopColor: Colors.border, padding: 12, gap: 6 },
  userRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFFFFF", fontFamily: Fonts.bold, fontSize: 15 },
  userName: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary },
  userSub: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary },
  collapseBtn: { height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  dock: { backgroundColor: Colors.background, paddingHorizontal: 16, paddingTop: 8 },
  pill: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: Colors.primary, borderRadius: 999, padding: 6 },
  tab: { height: 44, minWidth: 44, borderRadius: 999, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  tabActive: { backgroundColor: Colors.orange, paddingHorizontal: 16 },
  tabHover: { backgroundColor: "rgba(255,255,255,0.10)" },
  tabLabel: { fontFamily: Fonts.semiBold, fontSize: 13, color: "#FFFFFF" },
});