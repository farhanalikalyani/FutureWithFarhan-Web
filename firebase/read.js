// One-time reads, for student screens. Each is a single direct request, while the
// full database client first opens a live connection, which takes several trips
// and makes the first screen slow on a phone.
// Use it only to show data. Writes, and admin screens that save back what they
// read, use "firebase/firestore": its dates and references cannot be mixed with these.
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore/lite";
import app, { USE_EMULATORS } from "./config";

export const rdb = getFirestore(app);
if (USE_EMULATORS) connectFirestoreEmulator(rdb, "127.0.0.1", 8080);

export { doc, collection, query, where, orderBy, limit, getDoc, getDocs } from "firebase/firestore/lite";
