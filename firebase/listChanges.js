// Students get ready-made lists of notes, papers and questions from the server
// (functions/lists.js). Every admin change to that content must move its marker,
// so the server knows the list is out of date. Groups: notes, papers, questions.
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./config";

const marker = (group) => doc(db, "listChanges", group);

// In the same batch as the change, so one never happens without the other.
export const markInBatch = (batch, group) => batch.set(marker(group), { at: serverTimestamp() });
// After changes that are not in one batch.
export const markChanged = (group) => setDoc(marker(group), { at: serverTimestamp() });
