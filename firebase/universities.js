// University Explorer data. Students read uniPublic (published records only).
// Admins work on uniRecords; firestore.rules enforces the review steps.
import {
  collection, doc, getDoc, getDocs, query, where, limit, setDoc, updateDoc, deleteDoc,
  writeBatch, serverTimestamp, deleteField, arrayUnion,
} from "firebase/firestore";
import { db, auth } from "./config";
import * as read from "./read";
import { GENERAL_ID, INDEX_ID, SECTIONS, buildSnapshot, buildIndexEntry, buildSection, recordTitle } from "../utils/uniExplorer";

// ── students ──

// Kept for the visit, so moving between pages does not read again.
const cache = {};
async function readPublic(id) {
  if (!cache[id]) {
    cache[id] = read.getDoc(read.doc(read.rdb, "uniPublic", id)).then((s) => (s.exists() ? s.data() : null)).catch((e) => { delete cache[id]; throw e; });
  }
  return cache[id];
}
export function clearExplorerCache() { Object.keys(cache).forEach((k) => delete cache[k]); }

export async function getUniversityIndex() {
  const d = await readPublic(INDEX_ID);
  return Object.values(d?.unis || {}).sort((a, b) => a.name.localeCompare(b.name));
}
export const getUniversity = (uniId) => readPublic(uniId);
export const getGeneral = () => readPublic(GENERAL_ID);
// Published records of one topic for every university: [{ uniId, records }].
export async function getSection(id) {
  const d = await readPublic(id);
  return Object.entries(d?.unis || {}).map(([uniId, records]) => ({ uniId, records }));
}

// Next published closing dates, soonest first, for Home.
export async function getAdmissionDeadlines(today, max = 6) {
  const unis = await getUniversityIndex();
  return unis.flatMap((u) => (u.windows || []).filter((w) => w.end >= today).map((w) => ({ uniId: u.uniId, name: u.short || u.name, label: w.label, end: w.end, tentative: !!w.tentative })))
    .sort((a, b) => a.end.localeCompare(b.end)).slice(0, max);
}

// ── admin ──

function historyEntry(action, status, note) {
  const u = auth.currentUser;
  return { action, status, by: u ? u.uid : "", byName: (u && (u.displayName || u.email)) || "admin", at: new Date().toISOString(), ...(note ? { note: String(note).slice(0, 300) } : {}) };
}
const rec = (s) => ({ id: s.id, ...s.data() });

// Main records only: the list of universities on the admin screen.
export async function listUniversityRecords() {
  const s = await getDocs(query(collection(db, "uniRecords"), where("type", "==", "university")));
  return s.docs.map(rec).sort((a, b) => (a.data.name || "").localeCompare(b.data.name || ""));
}
export async function listRecords(uniId) {
  const s = await getDocs(query(collection(db, "uniRecords"), where("uniId", "==", uniId)));
  return s.docs.map(rec).sort((a, b) => a.type.localeCompare(b.type) || recordTitle(a).localeCompare(recordTitle(b)));
}

function statusPatch(status, note) {
  const patch = { status, updatedAt: serverTimestamp(), history: arrayUnion(historyEntry("status", status, note)) };
  if (status === "verified") {
    patch.verifiedAt = serverTimestamp();
    patch.verifiedBy = auth.currentUser.uid;
  }
  if (status === "review" || status === "rejected") {
    patch.verifiedAt = deleteField();
    patch.verifiedBy = deleteField();
  }
  return patch;
}

// Moves records one step. The public copy is rebuilt when it could have changed.
export async function setRecordsStatus(records, status, note) {
  for (let i = 0; i < records.length; i += 400) {
    const batch = writeBatch(db);
    records.slice(i, i + 400).forEach((r) => batch.update(doc(db, "uniRecords", r.id), statusPatch(status, note)));
    await batch.commit();
  }
  if (status === "published" || records.some((r) => r.status === "published")) {
    for (const id of new Set(records.map((r) => r.uniId))) await rebuildPublic(id);
  }
}

// "I checked the official page again today and nothing changed."
export async function confirmStillCorrect(record) {
  await updateDoc(doc(db, "uniRecords", record.id), {
    verifiedAt: serverTimestamp(), verifiedBy: auth.currentUser.uid, updatedAt: serverTimestamp(),
    history: arrayUnion(historyEntry("rechecked", record.status)),
  });
  if (record.status === "published") await rebuildPublic(record.uniId);
}

// Saving always returns a record to "Pending review": an earlier check was of
// the old content. A published record leaves the public pages until it is
// verified and published again.
export async function saveRecord(record, previous) {
  const { id, uniId, type, title = "", data, sources, note = "" } = record;
  const ref = doc(db, "uniRecords", id);
  const base = { uniId, type, title, data, sources, note, status: "review", updatedAt: serverTimestamp() };
  if (previous) {
    await updateDoc(ref, { ...base, verifiedAt: deleteField(), verifiedBy: deleteField(), history: arrayUnion(historyEntry("edited", "review")) });
    if (previous.status === "published") await rebuildPublic(uniId);
  } else {
    if ((await getDoc(ref)).exists()) throw new Error("A record with this name already exists for this university.");
    await setDoc(ref, { ...base, createdAt: serverTimestamp(), history: [historyEntry("created", "review")] });
  }
}

export async function deleteRecord(record) {
  await deleteDoc(doc(db, "uniRecords", record.id));
  if (record.status === "published") await rebuildPublic(record.uniId);
}

// Builds what students see from the published records of one university.
export async function rebuildPublic(uniId) {
  const s = await getDocs(query(collection(db, "uniRecords"), where("uniId", "==", uniId), where("status", "==", "published")));
  const snap = buildSnapshot(uniId, s.docs.map(rec));
  const entry = uniId === GENERAL_ID ? null : buildIndexEntry(snap);
  const batch = writeBatch(db);
  const ref = doc(db, "uniPublic", uniId);
  // A university is public only while its main record is published.
  const isPublic = !!entry || (uniId === GENERAL_ID && snap.count > 0);
  if (isPublic) batch.set(ref, { ...snap, updatedAt: serverTimestamp() });
  else batch.delete(ref);
  if (uniId !== GENERAL_ID) {
    batch.set(doc(db, "uniPublic", INDEX_ID), { unis: { [uniId]: entry || deleteField() }, updatedAt: serverTimestamp() }, { merge: true });
  }
  Object.keys(SECTIONS).forEach((sec) => {
    const list = isPublic ? buildSection(snap, sec) : [];
    batch.set(doc(db, "uniPublic", sec), { unis: { [uniId]: list.length ? list : deleteField() } }, { merge: true });
  });
  await batch.commit();
  clearExplorerCache();
}

export async function hasAnyRecords() {
  return !(await getDocs(query(collection(db, "uniRecords"), limit(1)))).empty;
}
