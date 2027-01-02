import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Colors } from "../constants/colors";
import { Fonts } from "../constants/fonts";
import { CONTACT, MAILTO } from "../constants/contact";
import { linkProps } from "../components/ui/LinkButton";

// Public page: opens without logging in, so students and parents can read it
// before signing up. Keep it true to the code. If the data the app stores
// (firestore.rules) or the services it uses change,
// change this page in the same commit.
const UPDATED = "2 January 2027";

const SECTIONS = [
  {
    title: "What we collect",
    items: [
      "Account details: your name and email address. Your password is handled by Google Firebase sign-in, and we cannot see it.",
      "If you use Continue with Google, Google shares your name, email address and profile picture link with our sign-in service. We do not get your Google password or access to your Gmail or files.",
      "Profile details you choose to add, such as your city, education, goal, the exams you prepare for, and the university and subject you are aiming for.",
      "A profile picture, if you add one. It is saved as a small copy without its location details, only you can see it in the app, and you can remove it at any time.",
      "Study records: your answers, test results, mistakes, topic progress, activity, study goal and exam date.",
      "Things you save or post: bookmarks, community posts, and the links and descriptions in your locker.",
    ],
  },
  {
    title: "How we use it",
    items: [
      "To run your account, mark your tests and show your progress.",
      "To suggest what to study next and match scholarships to your profile.",
      "To keep exams fair, by marking them on our server.",
      "We do not sell your data, and the app shows no advertising.",
    ],
  },
  {
    title: "Who can see your data",
    items: [
      "Other students can see your community posts and the name on them. They cannot see your results, profile or locker.",
      "FWF administrators can see student profiles and test results, to support students and run the app.",
      "Google Firebase stores our data and handles sign-in, Netlify runs our exam server, and GitHub hosts this website. These companies may keep data outside Pakistan.",
      "Our feedback form is a Google Form: Google stores what you send, and the FWF team reads it. Notes you contribute may be published after review.",
      "Our WhatsApp group is optional and run on WhatsApp. Its members can see your phone number and what you post there.",
    ],
  },
  {
    title: "Students under 18",
    items: [
      "If you are under 18, please read this page with a parent or guardian and get their permission before you sign up.",
      "A parent or guardian can contact us to see, correct or delete their child's data.",
    ],
  },
  {
    title: "Your choices",
    items: [
      "You can change your profile details in the app at any time.",
      "You can delete your own locker items and community replies in the app. To have a community post removed, email us.",
      "To get a copy of your data, or to delete your account and its data, email us from the address you signed up with.",
      "Some settings and planner tasks are kept only on your device. Clearing your browser data removes them.",
    ],
  },
];

export default function PrivacyScreen() {
  const router = useRouter();
  const link = linkProps(MAILTO, "Email " + CONTACT.email);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.page}>
        <TouchableOpacity style={styles.back} onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title} accessibilityRole="header">Privacy Policy</Text>
        <Text style={styles.updated}>Last updated {UPDATED}</Text>
        <Text style={styles.text}>
          This page explains what Future With Farhan (FWF) knows about you, why, and who else handles it.
        </Text>

        {SECTIONS.map((s) => (
          <View key={s.title} style={styles.section}>
            <Text style={styles.heading} accessibilityRole="header">{s.title}</Text>
            {s.items.map((t) => (
              <View key={t} style={styles.row}>
                <Text style={styles.bullet}>•</Text>
                <Text style={[styles.text, styles.rowText]}>{t}</Text>
              </View>
            ))}
          </View>
        ))}

        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">Contact and changes</Text>
          <Text style={styles.text}>
            Questions or requests: <Text {...link} style={styles.link}>{CONTACT.email}</Text>. If we change how we use your data, we will update this page and its date.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 60 },
  page: { width: "100%", maxWidth: 720, alignSelf: "center" },
  back: { width: 44, height: 44, justifyContent: "center", marginLeft: -4 },
  title: { fontFamily: Fonts.headingBold, fontSize: 28, color: Colors.textPrimary, marginTop: 8 },
  updated: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSecondary, marginTop: 4, marginBottom: 16 },
  section: { marginTop: 26 },
  heading: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.textPrimary, marginBottom: 8 },
  text: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 25, color: Colors.textPrimary },
  row: { flexDirection: "row", marginBottom: 8 },
  bullet: { width: 18, fontSize: 16, lineHeight: 25, color: Colors.orangeText },
  rowText: { flex: 1 },
  link: { fontFamily: Fonts.semiBold, textDecorationLine: "underline" },
});
