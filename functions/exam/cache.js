// Short-lived memory cache. Free Firestore allows 50,000 reads a day, and every
// trip to it adds about a quarter of a second, so lists and documents that are
// the same for everyone are kept for a few minutes. Nothing that belongs to one
// student, and no answer key, may be put in here.
// FWF_CACHE_SECONDS sets how long they are kept; unset or 0 means no cache.
const store = new Map();
const docStore = new Map();
const MAX_ENTRIES = 100;
const MAX_DOCS = 6000;

const ttlMs = () => (Number(process.env.FWF_CACHE_SECONDS) || 0) * 1000;

async function cached(key, load, now = Date.now()) {
  const ttl = ttlMs();
  if (!ttl) return load();
  const hit = store.get(key);
  if (hit && now < hit.until) return hit.value;
  const value = await load();
  if (store.size >= MAX_ENTRIES) store.clear();
  // An empty list is not kept, so newly published questions show at once.
  if (value.length) store.set(key, {value, until: now + ttl});
  else store.delete(key);
  return value;
}

// Document snapshots in the order of ids. Only the ones not kept are read.
async function cachedDocs(db, collection, ids, now = Date.now()) {
  if (!ids.length) return [];
  const ref = (id) => db.collection(collection).doc(id);
  const ttl = ttlMs();
  if (!ttl) return db.getAll(...ids.map(ref));
  const key = (id) => collection + "/" + id;
  const found = new Map();
  ids.forEach((id) => {
    const hit = docStore.get(key(id));
    if (hit && now < hit.until) found.set(id, hit.snap);
  });
  const missing = ids.filter((id) => !found.has(id));
  if (missing.length) {
    const snaps = await db.getAll(...missing.map(ref));
    if (docStore.size + snaps.length > MAX_DOCS) docStore.clear();
    snaps.forEach((snap, i) => {
      found.set(missing[i], snap);
      if (snap.exists) docStore.set(key(missing[i]), {snap, until: now + ttl});
    });
  }
  return ids.map((id) => found.get(id));
}

const isCacheOn = () => ttlMs() > 0;

module.exports = {cached, cachedDocs, isCacheOn, clearCache: () => {
  store.clear();
  docStore.clear();
}};
