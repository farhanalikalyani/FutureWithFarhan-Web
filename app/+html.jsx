import { ScrollViewStyleReset } from "expo-router/html";

// The page shell for the website only. The manifest and icons let students
// install the site as an app on Android, Windows, Mac and iPhone.
const BASE = process.env.EXPO_BASE_URL || "";

// Which addresses the page may load code and data from. If someone ever managed
// to inject a script, the browser would refuse to run it. GitHub Pages cannot
// send this as a header, so it is a tag; a new outside service must be added here.
// The hash is Expo's own one-line start script ("...HYDRATE__=true;").
const LOCAL = process.env.EXPO_PUBLIC_FIREBASE_EMULATORS === "1" ? " http://127.0.0.1:*" : "";
const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'sha256-67fhrP0+BkBqmgGGXTtgiVO/9EQs3QruYNU/7fnRkI8=' https://apis.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.googleapis.com https://fwf-exam-server.netlify.app" + LOCAL,
  "frame-src https://futurewithfarhan.firebaseapp.com" + LOCAL,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export default function Html({ children }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        {process.env.NODE_ENV === "production" && <meta httpEquiv="Content-Security-Policy" content={POLICY} />}
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#173746" />
        <meta name="application-name" content="FWF" />
        <meta name="apple-mobile-web-app-title" content="FWF" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="preconnect" href="https://firestore.googleapis.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://identitytoolkit.googleapis.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fwf-exam-server.netlify.app" crossOrigin="anonymous" />
        <link rel="manifest" href={`${BASE}/manifest.json`} />
        <link rel="apple-touch-icon" href={`${BASE}/apple-touch-icon.png`} />
        <script src={`${BASE}/install-prompt.js`} />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
