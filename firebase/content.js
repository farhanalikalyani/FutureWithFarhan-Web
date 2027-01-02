// Notes that are read on the site and papers that are taken on the site.
import { addDoc, collection, doc, getDocs, serverTimestamp, updateDoc, writeBatch } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { db, auth } from "./config";
import * as read from "./read";
import { serverCall } from "./server";
import { markChanged } from "./listChanges";

// Students cannot read these collections; the server sends lists without the
// text, and one note at a time. Lists stay in memory for 5 minutes and are
// dropped when the account changes, so nothing passes between two students.
const FRESH = 5 * 60 * 1000;
const lists = new Map();
let owner = null;
onAuthStateChanged(auth, (u) => {
  if ((u ? u.uid : null) !== owner) lists.clear();
  owner = u ? u.uid : null;
});

function list(name) {
  const hit = lists.get(name);
  if (hit && Date.now() - hit.at < FRESH) return hit.value;
  const value = serverCall(name)({}).then((r) => r.data);
  lists.set(name, { value, at: Date.now() });
  value.catch(() => lists.delete(name));
  return value;
}

export const getNotesList = () => list("notesList").then((d) => d.notes);
export const getPapersList = () => list("papersList").then((d) => d.papers);
// The names of the scholarships, for search. Kept for the visit, because every
// scholarship costs one read.
let scholarshipNames = null;
export function getScholarshipNames() {
  if (!scholarshipNames) {
    scholarshipNames = read.getDocs(read.query(read.collection(read.rdb, "scholarships"), read.limit(100)))
      .then((snap) => snap.docs.map((d) => ({ id: d.id, name: d.get("name") || "", organization: d.get("organization") || "", type: d.get("type") || "", deadline: d.get("deadline") || "" })));
    scholarshipNames.catch(() => { scholarshipNames = null; });
  }
  return scholarshipNames;
}

export const openNote = (id) => serverCall("noteOpen")({ id }).then((r) => r.data.note);

// Adds or updates documents, matched by title, so importing a file twice never
// makes copies. Fields that are not in the file are left as they are.
async function upsertByTitle(col, rows) {
  const byTitle = new Map((await getDocs(collection(db, col))).docs.map((d) => [d.get("title"), d.id]));
  const out = { added: 0, updated: 0 };
  for (const row of rows) {
    const id = byTitle.get(row.title);
    if (id) {
      await updateDoc(doc(db, col, id), { ...row, updatedAt: serverTimestamp() });
      out.updated += 1;
    } else {
      const ref = await addDoc(collection(db, col), { ...row, createdAt: serverTimestamp(), downloads: 0 });
      byTitle.set(row.title, ref.id);
      out.added += 1;
    }
  }
  return out;
}

// Saved in one batch, matched by name: either every scholarship is saved or none is.
export async function importScholarships(rows) {
  const byName = new Map((await getDocs(collection(db, "scholarships"))).docs.map((d) => [d.get("name"), d.id]));
  const out = { added: 0, updated: 0 };
  const batch = writeBatch(db);
  for (const row of rows) {
    const id = byName.get(row.name);
    if (id) {
      batch.update(doc(db, "scholarships", id), { ...row, updatedAt: serverTimestamp() });
      out.updated += 1;
    } else {
      batch.set(doc(collection(db, "scholarships")), { ...row, createdAt: serverTimestamp() });
      out.added += 1;
    }
  }
  await batch.commit();
  return out;
}

// The list is refreshed even if the import stops halfway.
export const importNotes = (rows) => upsertByTitle("notes", rows).finally(() => markChanged("notes"));

// Full-length tests have fixed ids and no createdAt or category, so the lists of
// ordinary past papers never load them. Everything else is matched by title.
export async function importPapers(rows) {
  const series = rows.filter((r) => r.id);
  const rest = rows.filter((r) => !r.id);
  for (let i = 0; i < series.length; i += 200) {
    const batch = writeBatch(db);
    series.slice(i, i + 200).forEach(({ id, title, description, online }) => batch.set(doc(db, "pastPapers", id), { title, description, online, updatedAt: serverTimestamp() }));
    await batch.commit();
  }
  const out = rest.length ? await upsertByTitle("pastPapers", rest).finally(() => markChanged("papers")) : { added: 0, updated: 0 };
  return { ...out, series: series.length };
}
