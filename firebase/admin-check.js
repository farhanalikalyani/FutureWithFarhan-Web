import { doc, getDoc } from "firebase/firestore";
import { db } from "./config";

export async function isUserAdmin(uid) {
  try {
    const docRef = doc(db, "users", uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data().isAdmin === true;
    }
    return false;
  } catch (e) {
    return false;
  }
}
