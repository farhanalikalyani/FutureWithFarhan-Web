// Community posts and their replies.
// A reply and the post's reply count are always saved together: the database
// rules refuse one without the other (firestore.rules, "community").
import { addDoc, collection, doc, increment, serverTimestamp, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "./config";
import * as read from "./read";

const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
export const MAX_REPLY = 2000;

export async function getPosts() {
  return rows(await read.getDocs(read.query(read.collection(read.rdb, "community"), read.orderBy("createdAt", "desc"), read.limit(100))));
}

export async function getPost(id) {
  const snap = await read.getDoc(read.doc(read.rdb, "community", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function addPost(form, user) {
  await addDoc(collection(db, "community"), {
    ...form, authorName: user.displayName || "Anonymous", authorId: user.uid,
    createdAt: serverTimestamp(), likes: 0, replies: 0,
  });
}

export async function likePost(id) {
  await updateDoc(doc(db, "community", id), { likes: increment(1) });
}

// The first 100 replies, oldest first, so a discussion reads from top to bottom.
export async function getReplies(postId) {
  return rows(await read.getDocs(read.query(read.collection(read.rdb, "community", postId, "replies"), read.orderBy("createdAt"), read.limit(100))));
}

export async function addReply(postId, content, user) {
  const ref = doc(collection(db, "community", postId, "replies"));
  const data = { content, authorName: user.displayName || "Anonymous", authorId: user.uid };
  const batch = writeBatch(db);
  batch.set(ref, { ...data, createdAt: serverTimestamp() });
  batch.update(doc(db, "community", postId), { replies: increment(1), lastReplyId: ref.id });
  await batch.commit();
  return { id: ref.id, ...data };
}

export async function deleteReply(postId, replyId) {
  const batch = writeBatch(db);
  batch.delete(doc(db, "community", postId, "replies", replyId));
  batch.update(doc(db, "community", postId), { replies: increment(-1), lastReplyId: "-" + replyId });
  await batch.commit();
}
