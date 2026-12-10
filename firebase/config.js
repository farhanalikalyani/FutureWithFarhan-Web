import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions, connectFunctionsEmulator } from "firebase/functions";
import { Platform } from "react-native";

// Local testing only: start the app with EXPO_PUBLIC_FIREBASE_EMULATORS=1 to use
// the Firebase Emulator Suite (see docs/exam-simulator/README.md). Normal builds
// never set this, so they always talk to the live project.
const USE_EMULATORS = process.env.EXPO_PUBLIC_FIREBASE_EMULATORS === "1";

const firebaseConfig = {
  apiKey: "AIzaSyC_n3cv6GtwPLJKzoPifJH9T4RQCw-B8tg",
  authDomain: "futurewithfarhan.firebaseapp.com",
  projectId: USE_EMULATORS ? "demo-fwf" : "futurewithfarhan",
  storageBucket: "futurewithfarhan.firebasestorage.app",
  messagingSenderId: "763151641247",
  appId: "1:763151641247:web:6a25097d11277dfd28d0aa",
};

const app = initializeApp(firebaseConfig);

let auth;
if (Platform.OS === "web") {
  auth = getAuth(app);
} else {
  const { initializeAuth, getReactNativePersistence } = require("firebase/auth");
  const AsyncStorage = require("@react-native-async-storage/async-storage").default;
  auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
}

export { auth };
export const db = getFirestore(app);
export const storage = getStorage(app);

if (USE_EMULATORS) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectFunctionsEmulator(getFunctions(app), "127.0.0.1", 5001);
}

export default app;
