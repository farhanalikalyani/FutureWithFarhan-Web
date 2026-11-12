import { useState } from "react";
import { View, Text, Pressable, ScrollView, Platform, StyleSheet, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { NAV_GROUPS, MOBILE_TABS, resolveMobileTab } from "./navItems";

export const DESKTOP_BREAKPOINT = 1024;

const webOnly =
  Platform.OS === "web"
    ? { cursor: "pointer", transitionProperty: "background-color", transitionDuration: "150ms" }
    : null;

const icon = (base, active) => (active ? base : base + "-outline");

function SidebarItem({ item, active, collapsed, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: active }}
      style={({ hovered, pressed }) => [
        s.item,
        collapsed && s.itemCollapsed,
        active && s.itemActive,
        !active && hovered && s.itemHover,
        pressed && { opacity: 0.85 },
        webOnly,
      ]}
    >
      {active && <View style={s.activeBar} />}
      <Ionicons name={icon(item.icon, active)} size={20} color={active ? Colors.primary : Colors.textSecondary} />
      {!collapsed && (
        <Text numberOfLines={1} style={[s.itemLabel, active && s.itemLabelActive]}>
          {item.label}
        </Text>
      )}
    </Pressable>
  );
}

function Sidebar({ activeName, go }) {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const name = user?.displayName || user?.email || "Student";

  return (
    <View style={[s.sidebar, { width: collapsed ? 76 : 248 }]}>
      <View style={[s.brandRow, collapsed && { justifyContent: "center", paddingHorizontal: 0 }]}>
        <View style={s.logo}>
          <Text style={s.logoText}>FWF</Text>
        </View>
        {!collapsed && (
          <View style={{ flex: 1 }}>
            <Text style={s.brandName} numberOfLines={1}>Future With Farhan</Text>
            <Text style={s.brandSub} numberOfLines={1}>Student success platform</Text>
          </View>
        )}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        {NAV_GROUPS.filter((g) => g.id !== "account").map((group) => (
          <View key={group.id} style={{ marginTop: 14 }}>
            {!collapsed && <Text style={s.groupTitle}>{group.title.toUpperCase()}</Text>}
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
        <Pressable
          onPress={() => go("profile")}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          style={({ hovered }) => [s.userRow, hovered && s.itemHover, webOnly]}
        >
          <View style={s.avatar}>
            <Text style={s.avatarText}>{name[0].toUpperCase()}</Text>
          </View>
          {!collapsed && (
            <View style={{ flex: 1 }}>
              <Text style={s.userName} numberOfLines={1}>{name}</Text>
              <Text style={s.userSub} numberOfLines={1}>View profile</Text>
            </View>
          )}
        </Pressable>
        <Pressable
          onPress={() => setCollapsed(!collapsed)}
          accessibilityRole="button"
          accessibilityLabel={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          style={({ hovered }) => [s.collapseBtn, hovered && s.itemHover, webOnly]}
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
    <View style={[s.bottom, { paddingBottom: Math.max(insets.bottom, 6) }]} accessibilityRole="tablist">
      {MOBILE_TABS.map((t) => {
        const active = t.name === activeTab;
        return (
          <Pressable
            key={t.name}
            onPress={() => go(t.name)}
            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: active }}
            style={s.bottomItem}
          >
            <View style={[s.pill, active && s.pillActive]}>
              <Ionicons name={icon(t.icon, active)} size={22} color={active ? Colors.primary : Colors.textSecondary} />
            </View>
            <Text numberOfLines={1} style={[s.bottomLabel, active && s.bottomLabelActive]}>
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function AppTabBar({ state, navigation }) {
  const { width } = useWindowDimensions();
  const activeName = state.routes[state.index]?.name;
  const go = (name) => navigation.navigate(name);

  if (width >= DESKTOP_BREAKPOINT) return <Sidebar activeName={activeName} go={go} />;
  return <BottomBar activeTab={resolveMobileTab(activeName)} go={go} />;
}

const s = StyleSheet.create({
  sidebar: { backgroundColor: Colors.white, borderRightWidth: 1, borderRightColor: Colors.border, alignSelf: "stretch" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, height: 72, borderBottomWidth: 1, borderBottomColor: Colors.border },
  logo: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  logoText: { color: Colors.white, fontFamily: Fonts.headingBold, fontSize: 14 },
  brandName: { fontFamily: Fonts.heading, fontSize: 15, color: Colors.textPrimary },
  brandSub: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary },
  groupTitle: { fontFamily: Fonts.semiBold, fontSize: 11, color: Colors.textMuted, letterSpacing: 0.8, marginBottom: 6, paddingLeft: 10 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, height: 40, paddingHorizontal: 12, borderRadius: 10, marginBottom: 2 },
  itemCollapsed: { justifyContent: "center", paddingHorizontal: 0 },
  itemActive: { backgroundColor: "rgba(23,59,108,0.08)" },
  itemHover: { backgroundColor: "#F1F5F9" },
  activeBar: { position: "absolute", left: 0, top: 8, bottom: 8, width: 3, borderRadius: 2, backgroundColor: Colors.primary },
  itemLabel: { flex: 1, fontFamily: Fonts.medium, fontSize: 14, color: Colors.textSecondary },
  itemLabelActive: { fontFamily: Fonts.semiBold, color: Colors.primary },
  footer: { borderTopWidth: 1, borderTopColor: Colors.border, padding: 12, gap: 6 },
  userRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8, borderRadius: 10 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: Colors.white, fontFamily: Fonts.bold, fontSize: 15 },
  userName: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary },
  userSub: { fontFamily: Fonts.regular, fontSize: 11, color: Colors.textSecondary },
  collapseBtn: { height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  bottom: { flexDirection: "row", backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 6 },
  bottomItem: { flex: 1, alignItems: "center", gap: 2, minHeight: 48 },
  pill: { width: 52, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  pillActive: { backgroundColor: "rgba(23,59,108,0.10)" },
  bottomLabel: { fontFamily: Fonts.medium, fontSize: 10, color: Colors.textSecondary, maxWidth: "100%" },
  bottomLabelActive: { fontFamily: Fonts.semiBold, color: Colors.primary },
});