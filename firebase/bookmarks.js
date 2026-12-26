import { db } from "./config";
import * as read from "./read";
import {
  doc, setDoc, deleteDoc, serverTimestamp,
} from "firebase/firestore";

export async function addBookmark(userId, item) {
  const id = `${userId}_${item.id}`;
  await setDoc(doc(db, "bookmarks", id), {
    userId,
    itemId: item.id,
    type: item.type, // "note" | "mcq" | "paper" | "video" | "scholarship"
    title: item.title,
    category: item.category || "",
    createdAt: serverTimestamp(),
  });
}

export async function removeBookmark(userId, itemId) {
  const id = `${userId}_${itemId}`;
  await deleteDoc(doc(db, "bookmarks", id));
}

export async function getUserBookmarks(userId, type = null) {
  let q;
  if (type) {
    q = read.query(
      read.collection(read.rdb, "bookmarks"),
      read.where("userId", "==", userId),
      read.where("type", "==", type)
    );
  } else {
    q = read.query(read.collection(read.rdb, "bookmarks"), read.where("userId", "==", userId));
  }
  const snap = await read.getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function isBookmarked(userId, itemId) {
  const id = `${userId}_${itemId}`;
  const snap = await read.getDoc(read.doc(read.rdb, "bookmarks", id));
  return snap.exists();
}
