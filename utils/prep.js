import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import * as read from "../firebase/read";
import { useAuth } from "../context/AuthContext";
import { findPrepExam, readPrep } from "../constants/prepExams";

// Which exams the student prepares for. Saved in their profile (users/{uid}.prep)
// and copied to the device, so the study pages open on the right exam without
// reading the profile again. Home refreshes the copy each time it loads.
const empty = { uid: null, prep: null, current: null, ready: false, asked: false, turn: 0 };
let state = empty;
const listeners = new Set();
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };

const key = (uid) => `fwf_prep_${uid}`;
const keep = () => AsyncStorage.setItem(key(state.uid), JSON.stringify({ prep: state.prep, current: state.current, asked: state.asked })).catch(() => {});
const currentOf = (prep, wanted) => (prep && prep.exams.includes(wanted) ? wanted : (prep && prep.exams[0]) || null);

async function start(uid) {
  if (state.uid === uid) return;
  set({ ...empty, uid });
  let kept = null;
  try { kept = JSON.parse(await AsyncStorage.getItem(key(uid))); } catch { /* no copy on this device */ }
  if (state.uid !== uid) return;
  if (state.ready) { // Home read the profile first: keep only what the device alone knows
    set({ asked: state.asked || !!kept?.asked, current: currentOf(state.prep, kept?.current) });
    return;
  }
  if (kept && kept.prep) {
    const prep = readPrep(kept);
    set({ prep, current: currentOf(prep, kept.current), asked: !!kept.asked, ready: true });
    return;
  }
  if (kept) set({ asked: !!kept.asked });
  try {
    const snap = await read.getDoc(read.doc(read.rdb, "users", uid));
    if (state.uid === uid && !state.ready) setPrepFromProfile(uid, snap.exists() ? snap.data() : null);
  } catch {
    if (state.uid === uid) set({ ready: true }); // the pages then show every exam
  }
}

// Called with a profile that was just read.
export function setPrepFromProfile(uid, profile) {
  if (state.uid !== uid) set({ ...empty, uid });
  const prep = readPrep(profile);
  set({ prep, current: currentOf(prep, state.current), ready: true });
  if (prep) keep();
}

// Saves the choice. Throws when it could not be saved.
export async function savePrep(uid, { exams, university = "", field = "" }, educationLevel) {
  const prep = { exams: [...new Set(exams)].filter(findPrepExam), university, field };
  const patch = { prep, updatedAt: new Date().toISOString() };
  if (educationLevel !== undefined) patch.educationLevel = educationLevel;
  await setDoc(doc(db, "users", uid), patch, { merge: true });
  if (state.uid !== uid) set({ ...empty, uid });
  set({ prep, current: currentOf(prep, state.current), asked: true, ready: true, turn: state.turn + 1 });
  keep();
}

// "Skip for now": not asked again on this device, even if saving failed.
export function markAsked(uid) {
  if (state.uid !== uid) set({ ...empty, uid });
  set({ asked: true });
  keep();
}

export async function wasAsked(uid) {
  if (state.uid === uid && state.asked) return true;
  try { return !!JSON.parse(await AsyncStorage.getItem(key(uid)))?.asked; } catch { return false; }
}

// The exam Home shows now. Study pages opened afterwards start on it.
export function chooseExam(id) {
  if (!state.uid) return;
  set({ current: currentOf(state.prep, id), turn: state.turn + 1 });
  keep();
}

export function usePrep() {
  const { user, loading } = useAuth();
  const uid = user?.uid;
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!uid) return undefined;
    const l = () => redraw((n) => n + 1);
    listeners.add(l);
    start(uid);
    l();
    return () => { listeners.delete(l); };
  }, [uid]);
  if (!uid) return { ...empty, ready: !loading };
  return state.uid === uid ? state : { ...empty, uid };
}

// The exam filter of a study page: what the student tapped there, otherwise the
// exam in the address (?exam=NET), otherwise their own exam, otherwise `all`.
// toCategory turns an exam id into that page's own category, or null.
export function useExamFilter(toCategory, all, param) {
  const { current, ready, turn } = usePrep();
  const [picked, setPicked] = useState(null);
  const mine = picked && picked.turn === turn && picked.param === param;
  const fromLink = typeof param === "string" && findPrepExam(param) ? toCategory(param) : null;
  const value = mine ? picked.value : fromLink || (current && toCategory(current)) || all;
  return [value, (v) => setPicked({ value: v, turn, param }), ready || mine || !!fromLink];
}
