// Calls the exam server (functions/api.js).
import { getFunctions, httpsCallable, httpsCallableFromURL } from "firebase/functions";
import app from "./config";

// Address of the live server on Netlify.
// It is public, not a secret. See step 4 of docs/LAUNCH.md. If it is
// empty, the app calls Firebase Cloud Functions, which need the Blaze plan.
const LIVE_SERVER = "https://fwf-exam-server.netlify.app";

// Local testing uses the Functions emulator, or EXPO_PUBLIC_FWF_SERVER if set.
const USE_EMULATORS = process.env.EXPO_PUBLIC_FIREBASE_EMULATORS === "1";
const SERVER = (process.env.EXPO_PUBLIC_FWF_SERVER || (USE_EMULATORS ? "" : LIVE_SERVER)).replace(/\/+$/, "");

export function serverCall(name, timeout = 30000) {
  const fns = getFunctions(app);
  return SERVER ? httpsCallableFromURL(fns, `${SERVER}/api/${name}`, { timeout }) : httpsCallable(fns, name, { timeout });
}
