// Installing the website as an app. Does nothing in the native apps.
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { notify } from "./notify";

const web = Platform.OS === "web" && typeof window !== "undefined";

export function isInstalled() {
  return web && (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true);
}

// Steps for browsers that do not let a page open the install window.
export function installSteps(ua, touchPoints = 0) {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
  if (ios) return "Open this website in Safari, tap the Share button, then tap \"Add to Home Screen\".";
  if (/Android/.test(ua)) return "Open the browser menu, then tap \"Install app\" or \"Add to Home screen\".";
  if (/Macintosh/.test(ua) && !/Chrome|Firefox/.test(ua)) return "In Safari, open the File menu, then click \"Add to Dock\".";
  if (/Firefox/.test(ua)) return "Open this website in Chrome or Edge to install it.";
  return "In Chrome or Edge, click the install icon at the right end of the address bar, or look for the install option in the browser menu.";
}

// installed: null until known, so pages built ahead of time match the browser.
// ready: the browser can show its own install window now.
export function useInstall() {
  const [state, setState] = useState({ installed: null, ready: false });
  useEffect(() => {
    if (!web) return;
    const read = () => setState({ installed: isInstalled(), ready: !!window.fwfInstallPrompt });
    const done = () => { window.fwfInstallPrompt = null; setState({ installed: true, ready: false }); };
    read();
    window.addEventListener("fwf-install", read);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("fwf-install", read);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  async function install() {
    const prompt = window.fwfInstallPrompt;
    if (!prompt) {
      notify("Install FWF", installSteps(window.navigator.userAgent, window.navigator.maxTouchPoints));
      return;
    }
    // A prompt can be used once. The browser sends a new one if it was declined.
    window.fwfInstallPrompt = null;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setState({ installed: outcome === "accepted", ready: false });
  }

  return { ...state, install };
}
