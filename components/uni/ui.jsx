// Building blocks shared by the University Explorer pages and its admin screen.
import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, Modal, StyleSheet, Platform, Linking, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { EmptyBlock, Skeleton, shadowSm, webPress, focusRing } from "../ui/Cards";

export const PAGES = [
  { id: "index", path: "/universities", label: "Universities", icon: "business-outline" },
  { id: "compare", path: "/universities/compare", label: "Compare", icon: "git-compare-outline" },
  { id: "programmes", path: "/universities/programmes", label: "Degree Programmes", icon: "school-outline" },
  { id: "admissions", path: "/universities/admissions", label: "Admission Requirements", icon: "clipboard-outline" },
  { id: "scholarships", path: "/universities/scholarships", label: "Scholarships", icon: "ribbon-outline" },
  { id: "fees", path: "/universities/fees", label: "Fees & Financial Aid", icon: "cash-outline" },
  { id: "faculty", path: "/universities/faculty", label: "Faculty & Research", icon: "people-outline" },
  { id: "careers", path: "/universities/careers", label: "Careers & Job Market", icon: "briefcase-outline" },
];
export const place = (d) => (d.city === d.province ? d.city : `${d.city}, ${d.province}`);
export const profileHref = (id, tab) => ({ pathname: "/universities/profile", params: tab ? { id, tab } : { id } });

// Loads data once the student is signed in. `fn` must not change between renders.
export function useLoad(fn, key = "") {
  const { user, loading: authLoading } = useAuth();
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const run = useCallback(async () => {
    if (authLoading) return;
    if (!user) { setState({ data: null, loading: false, error: "signin" }); return; }
    setState({ data: null, loading: true, error: null });
    try {
      setState({ data: await fn(), loading: false, error: null });
    } catch (e) {
      console.log("University Explorer:", e.message);
      setState({ data: null, loading: false, error: "failed" });
    }
  }, [user, authLoading, key]);
  useEffect(() => { run(); }, [run]);
  return { ...state, reload: run };
}

// Page frame: header, links to the other Explorer pages, and the loading,
// error and nothing-published states.
export function Page({ id, title, subtitle, back, load, isEmpty, emptyText, children }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const pad = width < 600 ? 14 : 24;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.background }} keyboardShouldPersistTaps="handled">
      <View style={[st.header, { paddingTop: insets.top + 22, paddingHorizontal: pad }]}>
        <View style={st.inner}>
          {!!back && (
            <Pressable onPress={() => router.navigate(back.href)} accessibilityRole="link" style={({ focused }) => [st.back, webPress, focused && focusRing]}>
              <Ionicons name="arrow-back" size={15} color="#FFFFFF" />
              <Text style={st.backText}>{back.label}</Text>
            </Pressable>
          )}
          <Text style={st.title} accessibilityRole="header" aria-level={1}>{title}</Text>
          {!!subtitle && <Text style={st.subtitle}>{subtitle}</Text>}
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.nav} contentContainerStyle={{ paddingHorizontal: pad, gap: 6, paddingVertical: 10 }}>
        {PAGES.map((p) => {
          const on = p.id === id;
          return (
            <Pressable key={p.id} onPress={() => !on && router.navigate(p.path)} accessibilityRole="link" aria-current={on ? "page" : undefined} style={({ focused, hovered }) => [st.navItem, on && st.navOn, hovered && !on && { backgroundColor: Colors.hover }, webPress, focused && focusRing]}>
              <Ionicons name={p.icon} size={15} color={on ? "#FFFFFF" : Colors.textSecondary} />
              <Text style={[st.navText, on && { color: "#FFFFFF" }]}>{p.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={[st.inner, { padding: pad, paddingBottom: 48 }]}>
        <Body load={load} isEmpty={isEmpty} emptyText={emptyText}>{children}</Body>
      </View>
    </ScrollView>
  );
}

function Body({ load, isEmpty, emptyText, children }) {
  const router = useRouter();
  if (load.loading) return <View style={{ gap: 12 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={92} radius={16} />)}</View>;
  if (load.error === "signin") {
    return (
      <EmptyBlock icon="log-in-outline" title="Sign in to use University Explorer" text="It is free. Your account keeps the research pages available to students and parents.">
        <View style={{ marginTop: 12 }}><Btn label="Sign in" primary onPress={() => router.push("/login")} /></View>
      </EmptyBlock>
    );
  }
  if (load.error) {
    return (
      <EmptyBlock icon="cloud-offline-outline" title="Could not load this page" text="Check your connection and try again.">
        <View style={{ marginTop: 12 }}><Btn label="Try again" primary onPress={load.reload} /></View>
      </EmptyBlock>
    );
  }
  if (isEmpty) return <EmptyBlock icon="hourglass-outline" title="Not published yet" text={emptyText || "Our team is checking this information against official sources. Only verified details are shown here."} />;
  return typeof children === "function" ? children() : children;
}

export function Btn({ label, icon, onPress, primary, danger, disabled, on }) {
  const filled = primary || on;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} style={({ focused, hovered }) => [st.btn, primary && st.btnPrimary, on && st.navOn, hovered && { opacity: 0.88 }, disabled && { opacity: 0.45 }, webPress, focused && focusRing]}>
      {!!icon && <Ionicons name={icon} size={15} color={filled ? "#FFFFFF" : danger ? Colors.error : Colors.primary} />}
      <Text style={[st.btnText, filled && { color: "#FFFFFF" }, danger && { color: Colors.error }]}>{label}</Text>
    </Pressable>
  );
}

export function Select({ label, value, onChange, options }) {
  const [open, setOpen] = useState(false);
  const current = options.find(([k]) => k === value)?.[1] || label;
  return (
    <View>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${current}`} style={({ focused }) => [st.select, !!value && { borderColor: Colors.orange }, webPress, focused && focusRing]}>
        <Text style={st.selectText} numberOfLines={1}>{current}</Text>
        <Ionicons name="chevron-down" size={14} color={Colors.textSecondary} />
      </Pressable>
      <Modal visible={open} transparent animationType="none" onRequestClose={() => setOpen(false)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close">
          <View style={st.menu}>
            <Text style={st.menuTitle}>{label}</Text>
            <ScrollView style={{ maxHeight: 420 }}>
              {options.map(([k, l]) => (
                <Pressable key={k || "all"} accessibilityRole="button" onPress={() => { onChange(k); setOpen(false); }} style={({ hovered, focused }) => [st.menuItem, (hovered || focused) && { backgroundColor: Colors.hover }, webPress]}>
                  <Text style={[st.p, k === value && { color: Colors.orangeText, fontFamily: Fonts.semiBold }]}>{l}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

export function Pill({ text, color = Colors.textSecondary, icon }) {
  if (!text) return null;
  return (
    <View style={[st.pill, { borderColor: color }]}>
      {!!icon && <Ionicons name={icon} size={12} color={color} />}
      <Text style={[st.pillText, { color }]}>{text}</Text>
    </View>
  );
}

// A real link on the web, so it can be opened in a new tab or copied.
export function Ext({ url, label, style }) {
  if (!url) return null;
  const web = Platform.OS === "web" ? { href: url, hrefAttrs: { target: "_blank", rel: "noopener noreferrer" } } : { onPress: () => Linking.openURL(url) };
  return <Text {...web} accessibilityRole="link" style={[st.link, style]}>{label || url} ↗</Text>;
}

export function Card({ title, right, children, style }) {
  return (
    <View style={[st.card, shadowSm, style]}>
      {(!!title || !!right) && (
        <View style={[st.row, { justifyContent: "space-between", marginBottom: 6 }]}>
          {!!title && <Text style={[st.h3, { flexShrink: 1 }]} accessibilityRole="header" aria-level={3}>{title}</Text>}
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

export const H2 = ({ children, sub }) => (
  <View style={{ marginTop: 22, marginBottom: 10 }}>
    <Text style={st.h2} accessibilityRole="header" aria-level={2}>{children}</Text>
    {!!sub && <Text style={[st.p, { marginTop: 2 }]}>{sub}</Text>}
  </View>
);
export const P = ({ children, style }) => <Text style={[st.p, style]}>{children}</Text>;

export function KV({ k, v }) {
  if (v == null || v === "" || (Array.isArray(v) && !v.length)) return null;
  return (
    <View style={st.kv}>
      <Text style={[st.k, st.kvK]}>{k}</Text>
      {typeof v === "string" || typeof v === "number" ? <Text style={[st.v, st.kvV]}>{v}</Text> : Array.isArray(v) ? <Text style={[st.v, st.kvV]}>{v.join(", ")}</Text> : <View style={st.kvV}>{v}</View>}
    </View>
  );
}

export function Note({ children, tone = "info", icon }) {
  const color = tone === "warn" ? Colors.warning : tone === "error" ? Colors.error : Colors.info;
  return (
    <View style={[st.note, { borderLeftColor: color }]}>
      <Ionicons name={icon || (tone === "info" ? "information-circle-outline" : "alert-circle-outline")} size={16} color={color} style={{ marginTop: 1 }} />
      <Text style={[st.p, { flex: 1, color: Colors.textPrimary }]}>{children}</Text>
    </View>
  );
}

// cols: [{ label, w (share of the width), min }]. Scrolls sideways when narrow.
export function Table({ cols, rows, caption }) {
  const [w, setW] = useState(0);
  const need = cols.reduce((n, c) => n + (c.min || 100), 0);
  const total = cols.reduce((n, c) => n + (c.w || 1), 0);
  const size = (c) => (w >= need ? (w * (c.w || 1)) / total : c.min || 100);
  return (
    <View onLayout={(e) => setW(Math.floor(e.nativeEvent.layout.width) - 2)} style={{ marginTop: 8 }}>
      <ScrollView horizontal scrollEnabled={w < need} style={st.table} accessibilityLabel={caption}>
        <View role="table" aria-label={caption}>
          <View role="row" style={[st.tr, { backgroundColor: Colors.tint, borderTopWidth: 0 }]}>
            {cols.map((c) => <Text key={c.label} role="columnheader" style={[st.th, { width: size(c) }]}>{c.label}</Text>)}
          </View>
          {rows.map((r, i) => (
            <View role="row" key={i} style={st.tr}>
              {r.map((cell, j) => (
                <View role="cell" key={j} style={[st.td, { width: size(cols[j]) }]}>
                  {typeof cell === "string" || typeof cell === "number" ? <Text style={st.v}>{cell}</Text> : cell}
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

// Initials, because we have no permission to use university logos.
export function Monogram({ text: name, size = 44 }) {
  const first = String(name).split(/[\s-]/)[0];
  const text = first === first.toUpperCase() ? name : String(name).split(/\s+/).map((w) => w[0]).join("").toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: 12, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center", padding: 3 }} aria-hidden>
      <Text style={{ fontFamily: Fonts.bold, color: "#FFFFFF", fontSize: String(text).length > 5 ? size * 0.2 : size * 0.26, textAlign: "center" }} numberOfLines={2}>{text}</Text>
    </View>
  );
}

// Shows the first items and a button for the rest, so long lists load quickly.
export function More({ items, first = 20, render, gap = 10 }) {
  const [n, setN] = useState(first);
  return (
    <View style={{ gap }}>
      {items.slice(0, n).map(render)}
      {items.length > n && <View style={{ alignItems: "center" }}><Btn label={`Show more (${items.length - n} left)`} onPress={() => setN(n + first * 2)} /></View>}
    </View>
  );
}

export const st = StyleSheet.create({
  header: { backgroundColor: Colors.primaryDark, paddingBottom: 20 },
  inner: { width: "100%", maxWidth: 1080, alignSelf: "center" },
  back: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8, alignSelf: "flex-start" },
  backText: { fontFamily: Fonts.medium, fontSize: 13, color: "#FFFFFF" },
  title: { fontFamily: Fonts.headingBold, fontSize: 24, color: "#FFFFFF" },
  subtitle: { fontFamily: Fonts.regular, fontSize: 14, color: "rgba(255,255,255,0.82)", marginTop: 4, lineHeight: 20 },
  nav: { backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border, flexGrow: 0 },
  navItem: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  navOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  navText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary },
  card: { backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, padding: 14 },
  h2: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary },
  h3: { fontFamily: Fonts.semiBold, fontSize: 15, color: Colors.textPrimary, lineHeight: 21 },
  p: { fontFamily: Fonts.regular, fontSize: 13.5, color: Colors.textSecondary, lineHeight: 20 },
  small: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },
  link: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.info, lineHeight: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  kv: { flexDirection: "row", flexWrap: "wrap", columnGap: 12, paddingVertical: 5 },
  k: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSecondary, lineHeight: 20 },
  v: { fontFamily: Fonts.regular, fontSize: 13.5, color: Colors.textPrimary, lineHeight: 20 },
  kvK: { width: 150 },
  kvV: { flex: 1, minWidth: 180 },
  note: { flexDirection: "row", gap: 8, backgroundColor: Colors.tint, borderLeftWidth: 3, borderRadius: 8, padding: 10, marginTop: 8 },
  table: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10 },
  tr: { flexDirection: "row", borderTopWidth: 1, borderTopColor: Colors.border },
  th: { fontFamily: Fonts.semiBold, fontSize: 12.5, color: Colors.textPrimary, paddingHorizontal: 10, paddingVertical: 8 },
  td: { paddingHorizontal: 10, paddingVertical: 8 },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, alignSelf: "flex-start", maxWidth: "100%" },
  pillText: { fontFamily: Fonts.medium, fontSize: 11.5, flexShrink: 1 },
  btn: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: Colors.surface },
  btnPrimary: { backgroundColor: Colors.action, borderColor: Colors.action },
  btnText: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.primary },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontFamily: Fonts.regular, fontSize: 14, color: Colors.textPrimary, backgroundColor: Colors.surface },
  select: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 9, backgroundColor: Colors.surface, maxWidth: 240 },
  selectText: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textPrimary, flexShrink: 1 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center", padding: 20 },
  menu: { width: 320, maxWidth: "100%", backgroundColor: Colors.surface, borderRadius: 14, paddingVertical: 8 },
  menuTitle: { fontFamily: Fonts.semiBold, fontSize: 13, color: Colors.textPrimary, paddingHorizontal: 14, paddingVertical: 6 },
  menuItem: { paddingHorizontal: 14, paddingVertical: 10 },
  big: { fontFamily: Fonts.headingBold, fontSize: 26, color: Colors.textPrimary },
});
