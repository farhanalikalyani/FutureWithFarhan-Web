// Short-lived memory cache for question lists. Free Firestore allows 50,000
// reads a day, and reading a whole subject for every exam would use that up.
// FWF_CACHE_SECONDS sets how long a list is kept; unset or 0 means no cache.
const store = new Map();
const MAX_ENTRIES = 100;

async function cached(key, load, now = Date.now()) {
  const ttl = (Number(process.env.FWF_CACHE_SECONDS) || 0) * 1000;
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

module.exports = {cached, clearCache: () => store.clear()};
