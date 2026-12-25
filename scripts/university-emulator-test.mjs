// Database rule tests for University Explorer, against the Firebase emulators.
//   node scripts/university-emulator-test.mjs
// It only connects to 127.0.0.1, and removes the records it creates.
import { createRequire } from "node:module";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, serverTimestamp, deleteField } from "firebase/firestore";

process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
const PROJECT = "demo-fwf";
const require = createRequire(new URL("../functions/package.json", import.meta.url));
const { initializeApp: adminInit } = require("firebase-admin/app");
const { getFirestore: adminDb } = require("firebase-admin/firestore");
adminInit({ projectId: PROJECT });
const root = adminDb();

let passed = 0, failed = 0;
const ok = (n) => { passed += 1; console.log("  ✔ " + n); };
const bad = (n, e) => { failed += 1; console.log("  ✖ " + n + "  →  " + (e?.message || e)); };
async function check(n, fn) { try { await fn(); ok(n); } catch (e) { bad(n, e); } }
async function denied(n, fn) { try { await fn(); bad(n, "expected it to be refused, but it worked"); } catch (e) { if (/permission/i.test(e.code + e.message)) ok(n); else bad(n, e); } }

const run = Date.now().toString(36);
function client(name) {
  const app = initializeApp({ apiKey: "demo", projectId: PROJECT, appId: "demo" }, name + run);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  return { auth, db };
}
async function signUp(c, who) {
  const { user } = await createUserWithEmailAndPassword(c.auth, `${who}-${run}@fwf.test`, "test-" + Math.random().toString(36).slice(2));
  await setDoc(doc(c.db, "users", user.uid), { name: who, isAdmin: false, isPremium: false });
  return user.uid;
}

const guest = client("guest"), student = client("student"), admin = client("admin");
await signUp(student, "student");
const adminUid = await signUp(admin, "admin");
await root.doc("users/" + adminUid).update({ isAdmin: true });
await require("firebase-admin/auth").getAuth().updateUser(adminUid, { emailVerified: true });
await admin.auth.currentUser.getIdToken(true);

const id = "zz-test_facility_" + run;
const at = (c) => doc(c.db, "uniRecords", id);
const base = { uniId: "zz-test", type: "facility", title: "Library", data: { name: "Library", campus: "Main" }, sources: [{ title: "t", url: "https://example.edu.pk", org: "o", accessed: "2026-12-25", status: "official" }], note: "", status: "review" };
const verify = () => ({ status: "verified", verifiedAt: serverTimestamp(), verifiedBy: adminUid });

console.log("\nResearch records");
await denied("a student cannot create a record", () => setDoc(at(student), base));
await denied("an admin cannot create a record that is already published", () => setDoc(at(admin), { ...base, status: "published" }));
await denied("an admin cannot create a record that is already verified", () => setDoc(at(admin), { ...base, ...verify() }));
await check("an admin can add a record as pending review", () => setDoc(at(admin), base));
await denied("a student cannot read unpublished records", () => getDoc(at(student)));
await denied("a student cannot list unpublished records", () => getDocs(collection(student.db, "uniRecords")));
await denied("a pending record cannot jump to published", () => updateDoc(at(admin), { status: "published" }));
await denied("verifying needs the name of the admin who did it", () => updateDoc(at(admin), { status: "verified", verifiedAt: serverTimestamp(), verifiedBy: "someone-else" }));
await denied("verifying cannot be back-dated", () => updateDoc(at(admin), { status: "verified", verifiedAt: new Date("2025-01-01"), verifiedBy: adminUid }));
await denied("content cannot change in the same step as verifying", () => updateDoc(at(admin), { ...verify(), data: { name: "Changed", campus: "Main" } }));
await check("an admin can verify it", () => updateDoc(at(admin), verify()));
await denied("content cannot change in the same step as publishing", () => updateDoc(at(admin), { status: "published", data: { name: "Changed", campus: "Main" } }));
await check("a verified record can be published", () => updateDoc(at(admin), { status: "published" }));
await denied("a published record cannot be edited and stay published", () => updateDoc(at(admin), { data: { name: "Changed", campus: "Main" } }));
await denied("its sources cannot be removed while published", () => updateDoc(at(admin), { sources: [] }));
await check("its check date can be renewed", () => updateDoc(at(admin), { verifiedAt: serverTimestamp(), verifiedBy: adminUid }));
await check("it can be marked as needing an update", () => updateDoc(at(admin), { status: "needs_update" }));
await denied("an outdated record cannot go straight back to published", () => updateDoc(at(admin), { status: "published" }));
await check("an edit sends it back to pending review", () => updateDoc(at(admin), { data: { name: "New library", campus: "Main" }, status: "review", verifiedAt: deleteField(), verifiedBy: deleteField() }));
await denied("a record cannot be moved to another university", () => updateDoc(at(admin), { uniId: "other" }));
await denied("an unknown status is refused", () => updateDoc(at(admin), { status: "live" }));
await check("a record without sources can be saved for review", () => updateDoc(at(admin), { sources: [], status: "review" }));
await denied("but it cannot be verified", () => updateDoc(at(admin), verify()));
await denied("a student cannot delete a record", () => deleteDoc(at(student)));
await check("an admin can delete a record", () => deleteDoc(at(admin)));

console.log("\nPublished pages");
const pub = (c) => doc(c.db, "uniPublic", "zz-test-" + run);
await denied("a student cannot write a public page", () => setDoc(pub(student), { count: 1 }));
await check("an admin can write a public page", () => setDoc(pub(admin), { count: 1 }));
await check("a signed-in student can read it", async () => { if (!(await getDoc(pub(student))).exists()) throw new Error("missing"); });
await denied("someone who is not signed in cannot", () => getDoc(pub(guest)));
await deleteDoc(pub(admin));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
