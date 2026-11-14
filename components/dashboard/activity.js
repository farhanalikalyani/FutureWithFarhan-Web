import AsyncStorage from "@react-native-async-storage/async-storage";

const key = (uid) => "fwf_activity_" + uid;
const MAX = 20;

// Remembers which learning screens a student opened, newest first.
// Stored on this device only.
export async function recordVisit(uid, route) {
  if (!uid || !route) return;
  try {
    const raw = await AsyncStorage.getItem(key(uid));
    const list = raw ? JSON.parse(raw) : [];
    const next = [{ route, at: Date.now() }].concat(list.filter((x) => x.route !== route)).slice(0, MAX);
    await AsyncStorage.setItem(key(uid), JSON.stringify(next));
  } catch (e) {
    // history is optional; ignore storage problems
  }
}

export async function getVisits(uid) {
  if (!uid) return [];
  try {
    const raw = await AsyncStorage.getItem(key(uid));
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}