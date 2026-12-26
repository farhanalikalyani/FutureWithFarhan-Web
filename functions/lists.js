// Ready-made lists. Free Firestore allows 50,000 reads a day, and the MCQ page
// alone cost about 1,500 of them every time a server started or its memory ran
// out. So each list is also kept as one compressed document, serverLists/{key}, and
// costs two reads: the list and the "last changed" marker of its group.
//
// listChanges/{group} is the marker (groups: notes, papers, questions). Whoever
// changes that content must write the marker in the same batch, or afterwards:
// the admin screens do (firebase/listChanges.js). A script or a change made in
// the Firebase console must do it too, or students see the old list until the
// list is a day old (questions: a week).
//
// Lists hold only what every student may see: no answers, note text or links.
const {gzipSync, gunzipSync} = require("node:zlib");
const {FieldValue} = require("firebase-admin/firestore");
const {cached, isCacheOn} = require("./exam/cache");

const VERSION = 1; // raise it when the fields of a list change
const DAY = 24 * 3600 * 1000;
const MAX_AGE = {notes: DAY, papers: DAY, questions: 7 * DAY};
const MAX_BYTES = 900 * 1024; // a document holds 1 MB at most
const loading = new Map();

const markerRef = (db, group) => db.collection("listChanges").doc(group);
const markChanged = (db, group) => markerRef(db, group).set({at: FieldValue.serverTimestamp()});

async function fromStore(db, group, key, load, now) {
  const ref = db.collection("serverLists").doc(encodeURIComponent(key));
  const [saved, marker] = await db.getAll(ref, markerRef(db, group));
  // The marker is read before the content. If the content changes while the list
  // is being built, the marker is newer than the stamp and the list is rebuilt.
  const stamp = VERSION + "|" + (marker.exists ? marker.updateTime.valueOf() : "none");
  if (saved.exists && saved.get("stamp") === stamp && now - saved.get("builtAt") < MAX_AGE[group]) {
    return JSON.parse(gunzipSync(saved.get("zip")).toString("utf8"));
  }
  const value = await load();
  const zip = gzipSync(JSON.stringify(value));
  // Empty lists are not kept, so nobody can fill the database with made-up filters.
  if (value.length && zip.length <= MAX_BYTES) {
    await ref.set({zip, stamp, builtAt: now}).catch((e) => console.error("List not kept:", key, e.message));
  }
  return value;
}

// Memory first, then the ready-made list, then the content itself. Without
// FWF_CACHE_SECONDS (local testing) it always reads the content.
function list(db, group, key, load, now = Date.now()) {
  if (!isCacheOn()) return load();
  return cached(key, () => {
    // Students who arrive together wait for the same load.
    if (!loading.has(key)) loading.set(key, fromStore(db, group, key, load, now).finally(() => loading.delete(key)));
    return loading.get(key);
  }, now);
}

module.exports = {list, markChanged, MAX_AGE};
