import { doc, getDoc, rdb } from "./read";

export async function isUserAdmin(uid) {
  try {
    const docRef = doc(rdb, "users", uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data().isAdmin === true;
    }
    return false;
  } catch (e) {
    return false;
  }
}
