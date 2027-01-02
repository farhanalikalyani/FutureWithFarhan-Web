import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  signOut,
  signInWithPopup,
  GoogleAuthProvider,
  browserPopupRedirectResolver,
} from "firebase/auth";
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./config";

// Friendly error messages — no more Firebase error codes shown to users
function getFriendlyError(code) {
  const errors = {
    "auth/user-not-found": "No account found with this email address.",
    "auth/wrong-password": "Incorrect password. Try again, or tap Forgot Password to set a new one.",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/weak-password": "Please choose a longer password (at least 8 characters).",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/too-many-requests": "Too many attempts. Please wait a few minutes and try again.",
    "auth/network-request-failed": "No internet connection. Please check your network.",
    "auth/invalid-credential": "Incorrect email or password. Check both, or use Forgot Password to set a new one.",
    "auth/invalid-login-credentials": "Incorrect email or password. Check both, or use Forgot Password to set a new one.",
    "auth/missing-email": "Please enter your email address.",
    "auth/user-disabled": "This account has been disabled. Please contact support.",
    "auth/popup-blocked": "Your browser stopped the Google window. Tap Continue with Google once more.",
    "auth/account-exists-with-different-credential": "You already have an account with this email. Log in with your email and password.",
    "auth/operation-not-allowed": "Google sign-in is not available right now. Please use your email and password.",
    "auth/unauthorized-domain": "Google sign-in is not available on this address. Please use your email and password.",
    "auth/operation-not-supported-in-this-environment": "Google sign-in does not work in this browser. Open FWF in Chrome or Safari, or use your email and password.",
    "auth/web-storage-unsupported": "Your browser is blocking storage that Google sign-in needs. Allow cookies, or use your email and password.",
  };
  return errors[code] || "Something went wrong. Please try again.";
}

const newProfile = (name, email, emailVerified) => ({
  name: (name || "").trim().slice(0, 100), // same limit as firestore.rules
  email: (email || "").toLowerCase().trim(),
  isAdmin: false,
  isPremium: false,
  createdAt: serverTimestamp(),
  xp: 0,
  streak: 0,
  testsCompleted: 0,
  emailVerified,
});

// Gives an account its profile if it has none: a first Google sign-in, or a
// sign-up that lost its connection half way. Returns true when one was made.
export async function ensureProfile(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (snap.get("email")) return false;
  // The rules compare these with the sign-in itself, which keeps the email as written.
  const { claims } = await user.getIdTokenResult();
  const made = { ...newProfile(user.displayName || "Student", "", !!claims.email_verified), email: claims.email || "" };
  // A half-made profile keeps what it has and gets the student's own details.
  const { name, email, emailVerified } = made;
  await (snap.exists() ? setDoc(ref, { name, email, emailVerified }, { merge: true }) : setDoc(ref, made));
  return !snap.exists();
}

// Sign-up and login in one. Resolves to null when the student closes the Google window.
export async function continueWithGoogle() {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    // The Google part is loaded here, not at start, to keep the first screen fast.
    const { user } = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
    // Signed in from here on. Home makes the profile if it could not be made now.
    const isNew = await ensureProfile(user).catch((e) => { console.log("Profile not ready:", e.code || e.message); return false; });
    return { user, isNew };
  } catch (error) {
    if (["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"].includes(error.code)) return null;
    console.log("Google sign-in:", error.code);
    const e = new Error(getFriendlyError(error.code));
    e.code = error.code;
    throw e;
  }
}

export async function registerUser(email, password, name) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Set display name
    await updateProfile(user, { displayName: name });

    // Create Firestore profile first, so a failed email below never leaves an account without one
    await setDoc(doc(db, "users", user.uid), newProfile(name, email, false));

    // Verification email is a nice-to-have: the account works without it
    try { await sendEmailVerification(user); } catch { /* resend is offered in the app */ }

    return {
      user,
      message: "Account created! Please check your email to verify your account.",
    };
  } catch (error) {
    const e = new Error(getFriendlyError(error.code));
    e.code = error.code;
    throw e;
  }
}

export async function loginUser(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Update emailVerified status in Firestore
    // (updateDoc never makes a half-empty profile; Home makes a missing one)
    if (user.emailVerified) {
      await updateDoc(
        doc(db, "users", user.uid),
        { emailVerified: true }
      ).catch((e) => console.log("Verified mark not saved:", e.code)); // the login itself worked
    }

    return userCredential;
  } catch (error) {
    throw new Error(getFriendlyError(error.code));
  }
}

export async function resetPassword(email) {
  try {
    await sendPasswordResetEmail(auth, email);
    return { message: "Password reset email sent! Check your inbox." };
  } catch (error) {
    throw new Error(getFriendlyError(error.code));
  }
}

export async function logoutUser() {
  try {
    await signOut(auth);
  } catch (error) {
    throw new Error(getFriendlyError(error.code));
  }
}

export async function getUserProfile(uid) {
  try {
    const docRef = doc(db, "users", uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    throw new Error("Failed to load profile.");
  }
}

export async function resendVerificationEmail() {
  try {
    const user = auth.currentUser;
    if (user && !user.emailVerified) {
      await sendEmailVerification(user);
      return { message: "Verification email sent!" };
    }
  } catch (error) {
    throw new Error("Could not send verification email. Try again later.");
  }
}
