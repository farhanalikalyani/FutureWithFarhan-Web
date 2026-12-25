// Notes that are read on the site and papers that are taken on the site.
import { addDoc, collection, doc, getDoc, getDocs, serverTimestamp, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "./config";

async function getOne(col, id) {
  const snap = id ? await getDoc(doc(db, col, id)) : null;
  return snap && snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export const getNote = (id) => getOne("notes", id);
export const getPaper = (id) => getOne("pastPapers", id);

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

export const importNotes = (rows) => upsertByTitle("notes", rows);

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
  const out = rest.length ? await upsertByTitle("pastPapers", rest) : { added: 0, updated: 0 };
  return { ...out, series: series.length };
}
