import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Linking } from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import { linkProblem, markAnnouncementsRead, refreshAnnouncements, useAnnouncements } from "../../utils/announcements";
import { RefreshableScrollView } from "../../components/ui/PullToRefresh";
import { EmptyState } from "../../components/ui/EmptyState";
import LoadError from "../../components/ui/LoadError";
import { timeAgo } from "../../utils/formatting";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";

const PRIORITY_CONFIG = {
  Urgent: { color: Colors.error, icon: "alert-circle", bg: Colors.error + "15" },
  Important: { color: Colors.warning, icon: "warning", bg: Colors.warning + "15" },
  Normal: { color: Colors.info, icon: "information-circle", bg: Colors.info + "15" },
};

export default function NotificationsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { items, loaded, error, readIds, unread } = useAnnouncements(user?.uid);
  const [refreshing, setRefreshing] = useState(false);

  async function reload() {
    setRefreshing(true);
    await refreshAnnouncements(user?.uid, true);
    setRefreshing(false);
  }

  function openLink({ id, link }) {
    markAnnouncementsRead([id]);
    if (link.startsWith("/")) router.push(link);
    else Linking.openURL(link);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        {unread > 0 && (
          <TouchableOpacity style={styles.unreadBadge} onPress={() => markAnnouncementsRead(items.map((n) => n.id))} accessibilityRole="button" accessibilityLabel={`${unread} new. Mark all as read`}>
            <Text style={styles.unreadText}>{unread} new · Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      {!loaded ? (
        <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <RefreshableScrollView
          refreshing={refreshing}
          onRefresh={reload}
          contentContainerStyle={{ padding: 16 }}
        >
          {error && items.length === 0 ? (
            <LoadError error={error} onRetry={reload} />
          ) : items.length === 0 ? (
            <EmptyState
              icon="notifications-outline"
              title="No announcements yet"
              subtitle="New announcements from the FWF team will appear here."
            />
          ) : (
            items.map(notif => {
              const config = PRIORITY_CONFIG[notif.priority] || PRIORITY_CONFIG.Normal;
              const isRead = readIds.includes(notif.id);
              return (
                <TouchableOpacity
                  key={notif.id}
                  style={[styles.notifCard, isRead && styles.notifCardRead]}
                  onPress={() => markAnnouncementsRead([notif.id])}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                >
                  {!isRead && <View style={styles.unreadDot} />}
                  <View style={[styles.notifIcon, { backgroundColor: config.bg }]}>
                    <Ionicons name={config.icon} size={22} color={config.color} />
                  </View>
                  <View style={styles.notifContent}>
                    <View style={styles.notifTitleRow}>
                      <Text style={[styles.notifTitle, isRead && styles.notifTitleRead]}>
                        {notif.title}
                      </Text>
                      <View style={[styles.priorityBadge, { backgroundColor: config.bg }]}>
                        <Text style={[styles.priorityText, { color: config.color }]}>
                          {notif.priority || "Normal"}
                        </Text>
                      </View>
                    </View>
                    {!!notif.description && (
                      <Text style={styles.notifDesc}>
                        {notif.description}
                      </Text>
                    )}
                    {!!notif.link && !linkProblem(notif.link) && (
                      <TouchableOpacity style={styles.linkBtn} onPress={() => openLink(notif)} accessibilityRole="link">
                        <Text style={styles.linkText}>Open link</Text>
                        <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                    )}
                    <Text style={styles.notifTime}>{timeAgo(notif.createdAt)}</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </RefreshableScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary, paddingTop: 56,
    paddingBottom: 20, paddingHorizontal: 20,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  headerTitle: { color: "#FFFFFF", fontSize: Fonts.sizes.xxl, fontFamily: Fonts.bold },
  unreadBadge: {
    backgroundColor: Colors.gold, borderRadius: 12,
    paddingHorizontal: 12, paddingVertical: 4,
  },
  unreadText: { color: "#FFFFFF", fontSize: Fonts.sizes.xs, fontFamily: Fonts.bold },
  notifCard: {
    flexDirection: "row", backgroundColor: Colors.white,
    borderRadius: 16, padding: 14, marginBottom: 10,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    borderWidth: 1.5, borderColor: Colors.primary + "30",
    position: "relative",
  },
  notifCardRead: { borderColor: Colors.border, shadowOpacity: 0.03 },
  unreadDot: {
    position: "absolute", top: 5, right: 5,
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  notifIcon: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: "center", justifyContent: "center", marginRight: 12,
  },
  notifContent: { flex: 1 },
  notifTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  notifTitle: {
    flex: 1, fontSize: Fonts.sizes.sm,
    fontFamily: Fonts.bold, color: Colors.textPrimary,
  },
  notifTitleRead: { fontFamily: Fonts.medium, color: Colors.textSecondary },
  priorityBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  priorityText: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.semiBold },
  notifDesc: {
    fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular,
    color: Colors.textSecondary, lineHeight: 18, marginBottom: 6,
  },
  linkBtn: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, marginBottom: 8 },
  linkText: { color: "#FFFFFF", fontSize: Fonts.sizes.xs, fontFamily: Fonts.semiBold },
  notifTime: { fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, color: Colors.textMuted },
});
