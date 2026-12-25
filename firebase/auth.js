import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  signOut,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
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
  };
  return errors[code] || "Something went wrong. Please try again.";
}

export async function registerUser(email, password, name) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Set display name
    await updateProfile(user, { displayName: name });

    // Create Firestore profile first, so a failed email below never leaves an account without one
    await setDoc(doc(db, "users", user.uid), {
      name: name.trim().slice(0, 100), // same limit as firestore.rules
      email: email.toLowerCase().trim(),
      isAdmin: false,
      isPremium: false,
      createdAt: serverTimestamp(),
      xp: 0,
      streak: 0,
      testsCompleted: 0,
      emailVerified: false,
    });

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
    if (user.emailVerified) {
      await setDoc(
        doc(db, "users", user.uid),
        { emailVerified: true },
        { merge: true }
      );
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
