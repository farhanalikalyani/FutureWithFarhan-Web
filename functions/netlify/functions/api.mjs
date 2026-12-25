// Netlify host for the server calls in ../../api.js.
// Settings (Netlify > Project configuration > Environment variables):
//   FIREBASE_SERVICE_ACCOUNT  the service account JSON file, base64 encoded. Secret.
//   FWF_CACHE_SECONDS         how long questions, notes and papers stay in memory: 300 unless set, 0 turns it off
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import http from "../../http.js";

process.env.FWF_CACHE_SECONDS ??= "300";

let context;
function getContext() {
  if (!context) {
    if (!getApps().length) {
      if (process.env.FIRESTORE_EMULATOR_HOST) {
        initializeApp({ projectId: "demo-fwf" });
      } else {
        const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
        if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set.");
        const account = JSON.parse(Buffer.from(raw, "base64").toString("utf8"));
        initializeApp({ credential: cert(account), projectId: account.project_id });
      }
    }
    context = { db: getFirestore(), auth: getAuth(), origins: process.env.FWF_ALLOWED_ORIGINS };
  }
  return context;
}

export default async (req) => {
  try {
    const r = await http.handle(getContext(), {
      method: req.method,
      name: new URL(req.url).pathname.split("/").pop(),
      origin: req.headers.get("origin"),
      authorization: req.headers.get("authorization"),
      body: req.method === "POST" ? await req.text() : "",
    });
    return new Response(r.body, { status: r.status, headers: r.headers });
  } catch (e) {
    // Only the message: a parse error must never print the key itself.
    console.error("Server not ready:", e.name);
    return Response.json({ error: { status: "INTERNAL", message: "The exam server is not ready." } }, { status: 500 });
  }
};

export const config = { path: "/api/*" };
