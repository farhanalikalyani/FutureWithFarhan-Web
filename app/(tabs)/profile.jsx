import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Modal, TextInput, ActivityIndicator } from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { updateProfile, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { doc, updateDoc, getDoc } from "firebase/firestore";
import { auth, db } from "../../firebase/config";
import { useAuth } from "../../context/AuthContext";
import { logoutUser } from "../../firebase/auth";
import { isUserAdmin } from "../../firebase/admin-check";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { isDarkMode, setThemeMode } from "../../constants/theme";
import { notify, confirmAction } from "../../utils/notify";
import { useInstall } from "../../utils/install";
import Avatar from "../../components/ui/Avatar";
import Logo from "../../components/ui/Logo";
import { setAnnouncementBadges, useAnnouncements } from "../../utils/announcements";
import { canPickPhoto, pickImageFile, removeProfilePhoto, saveProfilePhoto, useProfilePhoto } from "../../utils/profilePhoto";
import { usePrep } from "../../utils/prep";
import { findPrepExam } from "../../constants/prepExams";
import { computeStreakFrom } from "../../components/dashboard/activityStats";

export default function ProfileScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { installed, install } = useInstall();
  const [darkMode, setDarkMode] = useState(isDarkMode());
  const { badges } = useAnnouncements(user?.uid);
  const { prep } = usePrep();
  const hasPassword = !!user?.providerData?.some((p) => p.providerId === "password");
  const [isAdmin, setIsAdmin] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const photo = useProfilePhoto(user?.uid);
  const [savingPhoto, setSavingPhoto] = useState(false);

  // Modals
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  // Edit Profile Form
  const [editName, setEditName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editEducation, setEditEducation] = useState("");
  const [editDream, setEditDream] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password Form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      loadProfile();
      checkAdmin();
    }
  }, [user]);

  async function loadProfile() {
    setLoading(true);
    try {
      const docRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setUserProfile(data);
        setEditName(data.name || user.displayName || "");
        setEditCity(data.city || "");
        setEditEducation(data.educationLevel || "");
        setEditDream(data.dreamCareer || "");
      }
    } catch (e) {
      console.log("Profile error:", e);
    } finally {
      setLoading(false);
    }
  }

  async function checkAdmin() {
    const adminStatus = await isUserAdmin(user.uid);
    setIsAdmin(adminStatus);
  }

  async function handleSaveProfile() {
    if (!editName.trim()) { notify("Error", "Name is required"); return; }
    setSavingProfile(true);
    try {
      await updateProfile(auth.currentUser, { displayName: editName.trim() });
      await updateDoc(doc(db, "users", user.uid), {
        name: editName.trim().slice(0, 100),
        city: editCity.trim().slice(0, 100),
        educationLevel: editEducation.trim().slice(0, 100),
        dreamCareer: editDream.trim().slice(0, 200),
        updatedAt: new Date().toISOString(),
      });
      setShowEditProfile(false);
      loadProfile();
      notify("Success", "Profile updated successfully!");
    } catch (e) {
      notify("Error", "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function choosePhoto() {
    if (savingPhoto) return;
    const file = await pickImageFile();
    if (!file) return;
    setSavingPhoto(true);
    try {
      await saveProfilePhoto(user.uid, file);
    } catch (e) {
      notify("Picture not saved", e.friendly ? e.message : "Something went wrong. Check your internet and try again.");
    } finally {
      setSavingPhoto(false);
    }
  }

  async function removePhoto() {
    setSavingPhoto(true);
    try {
      await removeProfilePhoto(user.uid);
    } catch {
      notify("Picture not removed", "Something went wrong. Check your internet and try again.");
    } finally {
      setSavingPhoto(false);
    }
  }

  async function handleChangePassword() {
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      notify("Error", "All fields are required");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      notify("Error", "New passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      notify("Error", "Password must be at least 8 characters");
      return;
    }
    setSavingPassword(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(auth.currentUser, credential);
      await updatePassword(auth.currentUser, newPassword);
      setShowChangePassword(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      notify("Success", "Password changed successfully!");
    } catch (e) {
      if (["auth/wrong-password", "auth/invalid-credential", "auth/invalid-login-credentials"].includes(e.code)) {
        notify("Error", "Current password is incorrect");
      } else {
        notify("Error", "Failed to change password");
      }
    } finally {
      setSavingPassword(false);
    }
  }

  const STATS = [
    // XP: 1 per correct answer, and the streak from daily activity; both come
    // from the server-written progress, so they match the dashboard.
    { label: "XP Points", value: userProfile?.xp || 0 },
    { label: "Streak", value: `${computeStreakFrom(userProfile?.activity, [])} 🔥` },
    { label: "Tests", value: userProfile?.testsCompleted || 0 },
  ];

  const MENU_SECTIONS = [
    {
      title: "Account",
      items: [
        { icon: "person-outline", label: "Edit Profile", color: "#3B82F6", action: () => setShowEditProfile(true) },
        { icon: "flag-outline", label: "My Exams", detail: prep?.exams.map((id) => findPrepExam(id).name).join(", ") || "Not chosen yet", color: "#F7652A", action: () => router.push("/onboarding?edit=1") },
        { icon: "trending-up-outline", label: "My Progress", color: "#20A779", action: () => router.push("/progress") },
        // An account made with Google has no FWF password to change.
        ...(hasPassword ? [{ icon: "lock-closed-outline", label: "Change Password", color: "#8B5CF6", action: () => setShowChangePassword(true) }] : []),
      ],
    },
    {
      title: "Preferences",
      items: [
        {
          icon: "notifications-outline", label: "Announcement badges", color: "#F5A623",
          toggle: true, value: badges, onToggle: setAnnouncementBadges,
        },
        {
          icon: "moon-outline", label: "Dark Mode", color: "#6366F1",
          toggle: true, value: darkMode, onToggle: (v) => { setDarkMode(v); if (!setThemeMode(v ? "dark" : "light")) { notify("Dark mode", "On phones, FWF follows the dark mode setting of your phone."); } },
        },
      ],
    },
    {
      title: "Support",
      items: [
        ...(installed === false ? [{ icon: "download-outline", label: "Install FWF on this device", color: "#F5A623", action: install }] : []),
        { icon: "help-circle-outline", label: "Help, Feedback & Contact", color: "#EC4899", action: () => router.push("/feedback") },
        { icon: "information-circle-outline", label: "About FWF", color: "#14B8A6", action: () => setShowAbout(true) },
        { icon: "shield-outline", label: "Privacy Policy", color: "#20A779", action: () => router.push("/privacy") },
      ],
    },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatarCircle}>
          {savingPhoto ? <ActivityIndicator color="#FFFFFF" /> : <Avatar size={90} color="transparent" />}
          {isAdmin && (
            <View style={styles.adminBadge}>
              <Ionicons name="shield-checkmark" size={12} color="#FFFFFF" />
            </View>
          )}
        </View>
        {canPickPhoto && !!user && (
          <View style={styles.photoRow}>
            <TouchableOpacity style={styles.photoBtn} onPress={choosePhoto} disabled={savingPhoto} accessibilityRole="button">
              <Ionicons name="camera-outline" size={16} color="#FFFFFF" />
              <Text style={styles.photoBtnText}>{photo ? "Change photo" : "Add photo"}</Text>
            </TouchableOpacity>
            {!!photo && (
              <TouchableOpacity style={styles.photoBtn} disabled={savingPhoto} accessibilityRole="button" onPress={() => confirmAction("Remove photo", "Remove your profile picture?", removePhoto, "Remove")}>
                <Text style={styles.photoBtnText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        <Text style={styles.name}>{user?.displayName || "Student"}</Text>
        {isAdmin && <Text style={styles.adminLabel}>⚡ Admin</Text>}
        <Text style={styles.email}>{user?.email}</Text>
        {userProfile?.city ? <Text style={styles.city}>📍 {userProfile.city}</Text> : null}
        {userProfile?.dreamCareer ? <Text style={styles.dream}>🎯 Dream: {userProfile.dreamCareer}</Text> : null}

        <View style={styles.statsRow}>
          {STATS.map((stat, i) => (
            <View key={i} style={styles.stat}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.body}>
        {/* Admin Panel Button - Only for admins */}
        {isAdmin && (
          <TouchableOpacity style={styles.adminPanelBtn} onPress={() => router.push("/admin")}>
            <View style={styles.adminPanelIcon}>
              <Ionicons name="shield-checkmark-outline" size={22} color="#FFFFFF" />
            </View>
            <View style={styles.adminPanelInfo}>
              <Text style={styles.adminPanelTitle}>Admin Panel</Text>
              <Text style={styles.adminPanelSubtitle}>Manage content, users & settings</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        )}

        {/* Menu Sections */}
        {MENU_SECTIONS.map((section, si) => (
          <View key={si} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionCard}>
              {section.items.map((item, ii) => (
                <TouchableOpacity
                  key={ii}
                  style={[styles.menuItem, ii < section.items.length - 1 && styles.menuItemBorder]}
                  onPress={item.action}
                  activeOpacity={item.toggle ? 1 : 0.7}
                >
                  <View style={[styles.menuIcon, { backgroundColor: item.color + "18" }]}>
                    <Ionicons name={item.icon} size={20} color={item.color} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                    {!!item.detail && <Text style={styles.menuDetail} numberOfLines={2}>{item.detail}</Text>}
                  </View>
                  {item.toggle ? (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: Colors.border, true: Colors.primary }}
                      thumbColor={Colors.white}
                    />
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => confirmAction("Logout", "Are you sure you want to logout?", async () => { await logoutUser(); router.replace("/(auth)/login"); }, "Logout")}
        >
          <Ionicons name="log-out-outline" size={20} color={Colors.error} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <Text style={styles.version}>Future With Farhan v1.0.0</Text>
      </View>

      {/* Edit Profile Modal */}
      <Modal visible={showEditProfile} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setShowEditProfile(false)}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              {[
                { label: "Full Name *", value: editName, set: setEditName, placeholder: "Your full name" },
                { label: "City", value: editCity, set: setEditCity, placeholder: "e.g. Lahore, Islamabad" },
                { label: "Education Level", value: editEducation, set: setEditEducation, placeholder: "e.g. FSC Pre-Medical" },
                { label: "Dream Career", value: editDream, set: setEditDream, placeholder: "e.g. Doctor, Software Engineer" },
              ].map((field, i) => (
                <View key={i}>
                  <Text style={styles.inputLabel}>{field.label}</Text>
                  <TextInput
                    style={styles.input}
                    value={field.value}
                    onChangeText={field.set}
                    placeholder={field.placeholder}
                    placeholderTextColor={Colors.textMuted}
                  />
                </View>
              ))}
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveProfile} disabled={savingProfile}>
                {savingProfile ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>Save Profile</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={showChangePassword} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setShowChangePassword(false)}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              {[
                { label: "Current Password", value: currentPassword, set: setCurrentPassword },
                { label: "New Password", value: newPassword, set: setNewPassword },
                { label: "Confirm New Password", value: confirmNewPassword, set: setConfirmNewPassword },
              ].map((field, i) => (
                <View key={i}>
                  <Text style={styles.inputLabel}>{field.label}</Text>
                  <TextInput
                    style={styles.input}
                    value={field.value}
                    onChangeText={field.set}
                    placeholder="••••••••"
                    placeholderTextColor={Colors.textMuted}
                    secureTextEntry
                  />
                </View>
              ))}
              <TouchableOpacity style={styles.saveBtn} onPress={handleChangePassword} disabled={savingPassword}>
                {savingPassword ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveBtnText}>Change Password</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* About Modal */}
      <Modal visible={showAbout} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>About FWF</Text>
              <TouchableOpacity onPress={() => setShowAbout(false)}>
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <View style={styles.aboutContent}>
              <Logo size={96} style={{ marginBottom: 16 }} />
              <Text style={styles.aboutTitle}>Future With Farhan</Text>
              <Text style={styles.aboutVersion}>Version 1.0.0</Text>
              <Text style={styles.aboutDesc}>
                A student success platform for Pakistan, helping students discover opportunities, prepare for competitive exams, gain scholarships, choose careers, and build a better future.
              </Text>
              {/* Counted from published content on 26 December 2026. Recount before changing. */}
              <View style={styles.aboutStats}>
                {[
                  { label: "Practice Questions", value: "4,000+" },
                  { label: "FWF Practice Papers", value: "450" },
                  { label: "Universities", value: "34" },
                  { label: "University Scholarships", value: "48" },
                ].map((stat, i) => (
                  <View key={i} style={styles.aboutStat}>
                    <Text style={styles.aboutStatValue}>{stat.value}</Text>
                    <Text style={styles.aboutStatLabel}>{stat.label}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.aboutTagline}>"Someone is guiding me toward my future."</Text>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingTop: 56, paddingBottom: 32, alignItems: "center", paddingHorizontal: 20 },
  avatarCircle: { width: 90, height: 90, borderRadius: 45, backgroundColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center", marginBottom: 12, position: "relative" },
  photoRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  photoBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.5)" },
  photoBtnText: { color: "#FFFFFF", fontSize: 13, fontFamily: Fonts.semiBold },
  adminBadge: { position: "absolute", bottom: 0, right: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.gold, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: Colors.primary },
  name: { color: "#FFFFFF", fontSize: Fonts.sizes.xl, fontFamily: Fonts.bold },
  adminLabel: { color: Colors.gold, fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, marginTop: 2 },
  email: { color: "rgba(255,255,255,0.7)", fontSize: Fonts.sizes.sm, fontFamily: Fonts.regular, marginTop: 4 },
  city: { color: "rgba(255,255,255,0.7)", fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, marginTop: 2 },
  dream: { color: "rgba(255,255,255,0.8)", fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, marginTop: 2 },
  statsRow: { flexDirection: "row", gap: 24, marginTop: 20, backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 16, paddingVertical: 14, paddingHorizontal: 24 },
  stat: { alignItems: "center" },
  statValue: { color: "#FFFFFF", fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold },
  statLabel: { color: "rgba(255,255,255,0.7)", fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, marginTop: 2 },
  body: { padding: 16, maxWidth: 920, width: "100%", alignSelf: "center" },
  adminPanelBtn: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.primaryDark, borderRadius: 16, padding: 16, marginBottom: 20, gap: 14 },
  adminPanelIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" },
  adminPanelInfo: { flex: 1 },
  adminPanelTitle: { color: "#FFFFFF", fontSize: Fonts.sizes.md, fontFamily: Fonts.bold },
  adminPanelSubtitle: { color: "rgba(255,255,255,0.7)", fontSize: Fonts.sizes.xs, fontFamily: Fonts.regular, marginTop: 2 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.semiBold, color: Colors.textSecondary, marginBottom: 8, paddingLeft: 4, textTransform: "uppercase", letterSpacing: 0.5 },
  sectionCard: { backgroundColor: Colors.white, borderRadius: 16, overflow: "hidden", shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  menuItem: { flexDirection: "row", alignItems: "center", padding: 14 },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  menuIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", marginRight: 14 },
  menuLabel: { flex: 1, fontSize: Fonts.sizes.sm, fontFamily: Fonts.medium, color: Colors.textPrimary },
  menuDetail: { fontSize: 13, fontFamily: Fonts.regular, color: Colors.textSecondary, marginTop: 1 },
  logoutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8, padding: 16, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.error + "40", backgroundColor: Colors.error + "08" },
  logoutText: { color: Colors.error, fontSize: Fonts.sizes.md, fontFamily: Fonts.semiBold },
  version: { textAlign: "center", color: Colors.textMuted, fontSize: Fonts.sizes.xs, marginTop: 16, marginBottom: 8 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "85%" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, color: Colors.textPrimary },
  inputLabel: { fontSize: Fonts.sizes.sm, fontFamily: Fonts.medium, color: Colors.textPrimary, marginBottom: 6 },
  input: { backgroundColor: Colors.background, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14, paddingVertical: 10, fontSize: Fonts.sizes.sm, color: Colors.textPrimary, marginBottom: 14 },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 8, marginBottom: 20 },
  saveBtnText: { color: "#FFFFFF", fontSize: Fonts.sizes.md, fontFamily: Fonts.bold },
  aboutContent: { alignItems: "center", paddingBottom: 20 },
  aboutTitle: { fontSize: Fonts.sizes.xl, fontFamily: Fonts.bold, color: Colors.textPrimary },
  aboutVersion: { fontSize: Fonts.sizes.sm, color: Colors.textMuted, marginTop: 4 },
  aboutDesc: { fontSize: Fonts.sizes.sm, color: Colors.textSecondary, textAlign: "center", lineHeight: 22, marginTop: 12, marginBottom: 20 },
  aboutStats: { flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "center", marginBottom: 16 },
  aboutStat: { backgroundColor: Colors.background, borderRadius: 12, padding: 12, alignItems: "center", width: "45%" },
  aboutStatValue: { fontSize: Fonts.sizes.lg, fontFamily: Fonts.bold, color: Colors.primary },
  aboutStatLabel: { fontSize: Fonts.sizes.xs, color: Colors.textSecondary, marginTop: 2, textAlign: "center" },
  aboutTagline: { fontSize: Fonts.sizes.md, fontFamily: Fonts.semiBold, color: Colors.primary, fontStyle: "italic", textAlign: "center" },
});
