// Client side of the learning records (mistake notebook, topic progress).
// Both are written only by Cloud Functions (functions/exam/learning.js).
import { doc as fullDoc, deleteDoc } from "firebase/firestore";
import { db } from "./config";
import { collection, doc, getDoc, getDocs, query, where, limit, rdb } from "./read";
import { serverCall } from "./server";

const fnReview = serverCall("reviewMistake");

const ms = (t) => (t?.toMillis ? t.toMillis() : 0);

export async function getMistakes(uid, { includeResolved = false } = {}) {
  const base = collection(rdb, "users", uid, "mistakes");
  const q = includeResolved ? query(base, limit(500)) : query(base, where("resolved", "==", false), limit(500));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => ms(b.lastWrongAt) - ms(a.lastWrongAt));
}

export async function countUnresolvedMistakes(uid) {
  const snap = await getDocs(query(collection(rdb, "users", uid, "mistakes"), where("resolved", "==", false), limit(500)));
  return snap.size;
}

export async function removeMistake(uid, id) {
  await deleteDoc(fullDoc(db, "users", uid, "mistakes", id));
}

// Returns { correct, correctOption, explanation }.
export async function reviewMistake(id, answer) {
  return (await fnReview({ id, answer })).data;
}

export async function getTopicProgress(uid) {
  const snap = await getDoc(doc(rdb, "users", uid, "progress", "topics"));
  return snap.exists() ? snap.data() : null;
}
