import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import * as read from "../firebase/read";

// A student's own profile picture: a small square JPEG kept in
// users/{uid}/media/photo, which only that student can read (firestore.rules).
// It is drawn again before saving, which also drops the location and other
// details a phone stores inside a photo.
const SIDE = 256;
const MAX_FILE = 15 * 1024 * 1024;
export const MAX_PHOTO_CHARS = 60000; // same limit as firestore.rules

export const canPickPhoto = Platform.OS === "web";
const ref = (uid) => doc(db, "users", uid, "media", "photo");

let current = { uid: null, photo: null, loading: null };
const listeners = new Set();
const publish = (uid, photo) => {
  current = { uid, photo, loading: null };
  listeners.forEach((l) => l());
};

function load(uid) {
  if (current.uid === uid) return;
  current = { uid, photo: null, loading: true };
  read.getDoc(read.doc(read.rdb, "users", uid, "media", "photo"))
    .then((snap) => { if (current.uid === uid && current.loading) publish(uid, snap.exists() ? snap.data().data : null); })
    .catch(() => { if (current.uid === uid && current.loading) current = { uid: null, photo: null, loading: null }; });
}

// The signed-in student's picture, shared by every screen with one database read.
export function useProfilePhoto(uid) {
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!uid) return undefined;
    const l = () => redraw((n) => n + 1);
    listeners.add(l);
    load(uid);
    l();
    return () => { listeners.delete(l); };
  }, [uid]);
  return uid && current.uid === uid ? current.photo : null;
}

export function pickImageFile() {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = () => resolve(input.files?.[0] || null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

const message = (text) => Object.assign(new Error(text), { friendly: true });

async function toSmallSquare(file) {
  if (!file.type.startsWith("image/")) throw message("Please choose a picture, such as a JPG or PNG file.");
  if (file.size > MAX_FILE) throw message("That picture is too large. Choose one under 15 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = new window.Image();
    img.src = url;
    await img.decode().catch(() => { throw message("This picture can't be opened here. Try a JPG or PNG file."); });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (!side) throw message("This picture can't be opened here. Try a JPG or PNG file.");
    const canvas = document.createElement("canvas");
    canvas.width = SIDE;
    canvas.height = SIDE;
    const g = canvas.getContext("2d");
    g.fillStyle = "#FFFFFF"; // transparent pictures
    g.fillRect(0, 0, SIDE, SIDE);
    g.imageSmoothingQuality = "high";
    g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIDE, SIDE);
    for (const quality of [0.85, 0.7, 0.5, 0.3]) {
      const data = canvas.toDataURL("image/jpeg", quality);
      if (data.length <= MAX_PHOTO_CHARS) return data;
    }
    throw message("This picture could not be made small enough. Try another one.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function saveProfilePhoto(uid, file) {
  const data = await toSmallSquare(file);
  await setDoc(ref(uid), { data, updatedAt: serverTimestamp() });
  publish(uid, data);
}

export async function removeProfilePhoto(uid) {
  await deleteDoc(ref(uid));
  publish(uid, null);
}
