// Free backup of the Firestore database to a JSON file. The export button in
// Google Cloud needs the Blaze plan; this works on the free plan.
//
//   node scripts/firestore-backup.mjs backup  <file>
//   node scripts/firestore-backup.mjs restore <file> <collection>
//
// Needs GOOGLE_APPLICATION_CREDENTIALS = path of the service account JSON file.
// Every document costs one read of the free 50,000 a day. The file holds
// students' personal data: keep it out of this folder and do not share it.
import { createRequire } from "node:module";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, relative, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp, applicationDefault } = require("firebase-admin/app");
const { getFirestore, Timestamp, GeoPoint, DocumentReference } = require("firebase-admin/firestore");

const [mode, file, only] = process.argv.slice(2);
const stop = (m) => { console.error(m); process.exit(1); };
if (!["backup", "restore"].includes(mode) || !file || (mode === "restore" && !only)) {
  stop("Use: backup <file>   or   restore <file> <collection>");
}
const emulator = !!process.env.FIRESTORE_EMULATOR_HOST;
if (emulator) initializeApp({ projectId: "demo-fwf" });
else {
  const key = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!key || !existsSync(key)) stop("Set GOOGLE_APPLICATION_CREDENTIALS to the service account file first.");
  initializeApp({ credential: applicationDefault(), projectId: JSON.parse(readFileSync(key, "utf8")).project_id });
}
const db = getFirestore();

// Firestore types that JSON cannot hold are wrapped as {__type, ...}.
function encode(v) {
  if (v instanceof Timestamp) return { __type: "time", s: v.seconds, n: v.nanoseconds };
  if (v instanceof GeoPoint) return { __type: "geo", lat: v.latitude, lng: v.longitude };
  if (v instanceof DocumentReference) return { __type: "ref", path: v.path };
  if (Buffer.isBuffer(v)) return { __type: "bytes", b64: v.toString("base64") };
  if (typeof v === "number" && !Number.isFinite(v)) return { __type: "number", v: String(v) };
  if (Array.isArray(v)) return v.map(encode);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, encode(x)]));
  return v;
}
function decode(v) {
  if (Array.isArray(v)) return v.map(decode);
  if (!v || typeof v !== "object") return v;
  if (v.__type === "time") return new Timestamp(v.s, v.n);
  if (v.__type === "geo") return new GeoPoint(v.lat, v.lng);
  if (v.__type === "ref") return db.doc(v.path);
  if (v.__type === "bytes") return Buffer.from(v.b64, "base64");
  if (v.__type === "number") return Number(v.v);
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, decode(x)]));
}

if (mode === "backup") {
  const repo = fileURLToPath(new URL("..", import.meta.url));
  const rel = relative(repo, resolve(file));
  if (!rel.startsWith("..") && !isAbsolute(rel)) stop("Choose a file outside the project folder, so student data is never uploaded to GitHub.");
  if (existsSync(file)) stop("That file already exists. Choose a new name.");
  const docs = [];
  const counts = {};
  // listDocuments also finds documents that only hold sub-collections.
  async function walk(col) {
    const refs = await col.listDocuments();
    for (let i = 0; i < refs.length; i += 200) {
      const part = refs.slice(i, i + 200);
      (await db.getAll(...part)).forEach((d) => {
        if (d.exists) { docs.push({ path: d.ref.path, data: encode(d.data()) }); counts[col.id] = (counts[col.id] || 0) + 1; }
      });
      for (let j = 0; j < part.length; j += 20) {
        const subs = (await Promise.all(part.slice(j, j + 20).map((r) => r.listCollections()))).flat();
        for (const s of subs) await walk(s);
      }
    }
  }
  for (const col of await db.listCollections()) await walk(col);
  if (!docs.length) stop("No documents found, so nothing was saved. Check the service account file.");
  writeFileSync(file, JSON.stringify({ takenAt: new Date().toISOString(), docs }));
  const check = JSON.parse(readFileSync(file, "utf8"));
  if (check.docs.length !== docs.length) stop("The file could not be read back. Do not rely on it.");
  console.table(counts);
  console.log(`Saved ${docs.length} documents to ${file}`);
} else {
  const { docs, takenAt } = JSON.parse(readFileSync(file, "utf8"));
  const list = docs.filter((d) => d.path === only || d.path.startsWith(only + "/"));
  if (!list.length) stop(`No "${only}" documents in this backup.`);
  for (let i = 0; i < list.length; i += 400) {
    const batch = db.batch();
    list.slice(i, i + 400).forEach((d) => batch.set(db.doc(d.path), decode(d.data)));
    await batch.commit();
  }
  console.log(`Restored ${list.length} "${only}" documents from ${takenAt}.`);
}
