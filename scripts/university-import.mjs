// Loads the research files into Firestore as "Pending review".
//
//   Emulator:  node scripts/university-import.mjs --emulator
//   Live:      node scripts/university-import.mjs --key <service-account.json>          (dry run)
//              node scripts/university-import.mjs --key <service-account.json> --write
//
// Records that already exist are left alone, so work done by admins is never
// overwritten. Nothing is verified or published by this script.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { loadRecords } from "../research/universities/index.mjs";
import { blocking } from "../utils/uniExplorer.js";

const args = process.argv.slice(2);
const emulator = args.includes("--emulator");
const keyPath = args[args.indexOf("--key") + 1];
const write = emulator || args.includes("--write");
if (!emulator && !args.includes("--key")) { console.error("Use --emulator, or --key <service-account.json>"); process.exit(1); }
if (emulator) process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";

const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
initializeApp(emulator ? { projectId: "demo-fwf" } : { credential: cert(JSON.parse(readFileSync(keyPath, "utf8"))) });
const db = getFirestore();

const records = await loadRecords();
const bad = records.filter((r) => blocking(r).some((p) => !/deadline has passed/.test(p.text)));
if (bad.length) { console.error("Not importing: these records have problems:", bad.map((r) => r.id)); process.exit(1); }

const existing = new Set();
const col = db.collection("uniRecords");
(await col.select().get()).forEach((d) => existing.add(d.id));
const fresh = records.filter((r) => !existing.has(r.id));
console.log(`${records.length} records in the research files, ${records.length - fresh.length} already in the database, ${fresh.length} new.`);
if (!write) { console.log("Dry run. Add --write to import them as Pending review."); process.exit(0); }

const at = new Date().toISOString();
for (let i = 0; i < fresh.length; i += 400) {
  const batch = db.batch();
  fresh.slice(i, i + 400).forEach(({ id, sources, ...r }) => batch.create(col.doc(id), {
    ...r, status: "review", sources: sources.map(({ check, ...s }) => s),
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    history: [{ action: "imported", status: "review", by: "", byName: "Research import", at }],
  }));
  await batch.commit();
}
console.log(`Imported ${fresh.length} records as Pending review.`);
process.exit(0);
