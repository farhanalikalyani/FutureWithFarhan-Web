import { initializeApp } from "firebase/app";
import {
  initializeAuth, connectAuthEmulator, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence,
} from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getFunctions, connectFunctionsEmulator } from "firebase/functions";
import { Platform } from "react-native";

// Local testing only: start the app with EXPO_PUBLIC_FIREBASE_EMULATORS=1 to use
// the Firebase Emulator Suite (see docs/exam-simulator/README.md). Normal builds
// never set this, so they always talk to the live project.
export const USE_EMULATORS = process.env.EXPO_PUBLIC_FIREBASE_EMULATORS === "1";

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
  // getAuth() would also set up Google-style popup sign-in, which makes phones load
  // an extra page before the app knows who is signed in. Only email sign-in is
  // used, so it is left out. Where the sign-in is kept is the same as before.
  auth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
  });
} else {
  const { getReactNativePersistence } = require("firebase/auth");
  const AsyncStorage = require("@react-native-async-storage/async-storage").default;
  auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
}

export { auth };
export const db = getFirestore(app);

if (USE_EMULATORS) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectFunctionsEmulator(getFunctions(app), "127.0.0.1", 5001);
}

export default app;
