import { useState } from "react";
import { continueWithGoogle } from "../../firebase/auth";

// Google sign-in for the Log in and Sign up screens.
export function useGoogle({ onDone, onError }) {
  const [busy, setBusy] = useState(false);
  async function start() {
    if (busy) return;
    onError("");
    setBusy(true);
    try {
      const result = await continueWithGoogle();
      if (result) onDone(result.isNew);
    } catch (e) {
      onError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return [busy, start];
}
