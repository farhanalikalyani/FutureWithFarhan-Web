import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as read from "../firebase/read";

// FWF announcements, shared by Home, the menu and the Notifications page, so
// moving between them costs one small read every five minutes. Which ones a
// student has read, and whether badges show, is kept on their own device.
const SHOWN = 20;
const FRESH_MS = 5 * 60 * 1000;
const KEEP_IDS = 200;

const empty = { uid: null, items: [], error: null, loaded: false, readIds: [], badges: true };
let state = empty;
let loadedAt = 0;
let loading = null;
const listeners = new Set();
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };

const key = (uid) => `fwf_announcements_${uid}`;
const save = () => AsyncStorage.setItem(key(state.uid), JSON.stringify({ readIds: state.readIds, badges: state.badges })).catch(() => {});

function start(uid) {
  if (state.uid === uid) return;
  loadedAt = 0;
  loading = null;
  set({ ...empty, uid });
  AsyncStorage.getItem(key(uid)).then((raw) => {
    if (!raw || state.uid !== uid) return;
    const kept = JSON.parse(raw);
    set({ readIds: [...new Set([...state.readIds, ...(kept.readIds || [])])], badges: kept.badges !== false });
  }).catch(() => {});
}

// force: read again even when the list is recent (pull to refresh, admin changes)
export function refreshAnnouncements(uid, force = false) {
  if (!uid) return Promise.resolve();
  start(uid);
  if (loading) return loading;
  if (!force && Date.now() - loadedAt < FRESH_MS) return Promise.resolve();
  const mine = read.getDocs(read.query(read.collection(read.rdb, "notifications"), read.orderBy("createdAt", "desc"), read.limit(SHOWN)))
    .then((snap) => {
      if (state.uid !== uid) return;
      loadedAt = Date.now();
      set({ items: snap.docs.map((d) => ({ id: d.id, ...d.data() })), error: null, loaded: true });
    })
    .catch((error) => { if (state.uid === uid) set({ error, loaded: true }); })
    .finally(() => { if (loading === mine) loading = null; });
  loading = mine;
  return mine;
}

export function markAnnouncementsRead(ids) {
  const fresh = ids.filter((id) => !state.readIds.includes(id));
  if (!state.uid || fresh.length === 0) return;
  set({ readIds: [...fresh, ...state.readIds].slice(0, KEEP_IDS) });
  save();
}

export function setAnnouncementBadges(on) {
  if (!state.uid) return;
  set({ badges: on });
  save();
}

export function useAnnouncements(uid) {
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!uid) return undefined;
    const l = () => redraw((n) => n + 1);
    listeners.add(l);
    refreshAnnouncements(uid);
    l();
    return () => { listeners.delete(l); };
  }, [uid]);
  const s = uid && state.uid === uid ? state : empty;
  const unread = s.items.filter((n) => !s.readIds.includes(n.id)).length;
  return { ...s, unread, badge: s.badges ? unread : 0 };
}

// A link must be a secure web address or a page of this site, such as /papers.
export function linkProblem(link) {
  if (!link) return null;
  if (/^\/(?!\/)[\w\-/?=&.%]*$/.test(link)) return null;
  try { if (new URL(link).protocol === "https:") return null; } catch { /* not an address */ }
  return "Use a full https:// link, or a page of this site such as /papers.";
}
