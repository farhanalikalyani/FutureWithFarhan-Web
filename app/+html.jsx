import { ScrollViewStyleReset } from "expo-router/html";

// The page shell for the website only. The manifest and icons let students
// install the site as an app on Android, Windows, Mac and iPhone.
const BASE = process.env.EXPO_BASE_URL || "";

// Browsers offer the install prompt once, often before the app has loaded, so it
// is kept here for utils/install.js.
const KEEP_PROMPT = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.fwfInstallPrompt=e;window.dispatchEvent(new Event("fwf-install"))});`;

export default function Html({ children }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#173746" />
        <meta name="application-name" content="FWF" />
        <meta name="apple-mobile-web-app-title" content="FWF" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="manifest" href={`${BASE}/manifest.json`} />
        <link rel="apple-touch-icon" href={`${BASE}/apple-touch-icon.png`} />
        <script dangerouslySetInnerHTML={{ __html: KEEP_PROMPT }} />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
