// Study notes and past papers for students. Firestore rules let only admins read
// the "notes" and "pastPapers" collections, so everything a student sees comes
// from here: lists carry no note text and no file links, and one note is handed
// over at a time after an access check.
//
// Access: a note or paper may have access "premium" (default: free) and
// batches ["id", ...]. Premium items open for users with isPremium, for students
// in one of the item's batches, and for admins. Only admins can set those
// fields on a user (firestore.rules).
const {cachedDocs} = require("./exam/cache");
const {list} = require("./lists");
const {FieldValue} = require("firebase-admin/firestore");
const {dayKey, cleanSubject} = require("./activity");

const NOTES_PER_DAY = 150;

function fail(code, message, details) {
  return Object.assign(new Error(message), {code, details});
}

const premiumOnly = () => fail("permission-denied",
    "This is premium content. Upgrade your account to open it.", {premium: true});
const isLocked = (item) => item.access === "premium";

function mayOpen(user, item) {
  if (!isLocked(item)) return true;
  if (!user) return false;
  return user.isPremium === true || user.isAdmin === true ||
    (item.batches || []).some((b) => (user.batches || []).includes(b));
}

// Throws unless the student may open the item. Reads the profile only for premium items.
async function requireAccess(db, uid, item) {
  if (!isLocked(item)) return;
  checkAccess(await db.collection("users").doc(uid).get(), item);
}

// The same check for a profile that has been read already.
function checkAccess(snap, item) {
  if (!mayOpen(snap.exists ? snap.data() : null, item)) throw premiumOnly();
}

const millis = (t) => (t && t.toMillis ? t.toMillis() : 0);

async function notesList(db) {
  const notes = await list(db, "notes", "notes", async () => (await db.collection("notes").orderBy("createdAt", "desc")
      .select("title", "subject", "category", "exams", "description", "pages", "access", "createdAt").get()).docs
      .map((d) => {
        const n = d.data();
        return {
          id: d.id, title: n.title || "", subject: n.subject || "", category: n.category || "", exams: n.exams || [],
          description: n.description || "", pages: n.pages || "", premium: isLocked(n), createdAt: millis(n.createdAt),
        };
      }));
  return {notes};
}

// The text of one note. Counted in today's activity in the same write, and that
// count is also the daily limit, so it holds however many servers are running.
async function noteOpen(db, uid, data, now = Date.now()) {
  const id = data && typeof data.id === "string" && /^[\w-]{1,80}$/.test(data.id) ? data.id : null;
  if (!id) throw fail("invalid-argument", "Choose a note.");
  const userRef = db.collection("users").doc(uid);
  const [[snap], userSnap] = await Promise.all([cachedDocs(db, "notes", [id]), userRef.get()]);
  if (!snap.exists) throw fail("not-found", "This note is not available.");
  const note = snap.data();
  const user = userSnap.exists ? userSnap.data() : {};
  if (!mayOpen(user, note)) throw premiumOnly();
  const day = dayKey(now);
  const opened = Number(user.activity && user.activity[day] && user.activity[day].opens) || 0;
  if (opened >= NOTES_PER_DAY && !user.isAdmin) {
    throw fail("resource-exhausted", "You have opened a lot of notes today. Please come back tomorrow.");
  }
  await userRef.set({
    lastResource: {
      route: "notes", title: String(note.title || "Untitled").slice(0, 120), subject: cleanSubject(note.subject), url: "", at: now,
    },
    activity: {[day]: {opens: FieldValue.increment(1)}},
  }, {merge: true});
  return {note: {
    id, title: note.title || "", subject: note.subject || "", exams: note.exams || [],
    content: note.content || "", premium: isLocked(note),
  }};
}

// Ordinary past papers. The full-length test series have no createdAt, so the
// query leaves them out; the app knows them from constants/testSeries.js.
async function papersList(db) {
  const papers = await list(db, "papers", "papers", async () => (await db.collection("pastPapers").orderBy("createdAt", "desc").get()).docs
      .map((d) => {
        const p = d.data();
        return {
          id: d.id, title: p.title || "", category: p.category || "", year: p.year || "", description: p.description || "",
          online: !!p.online, premium: isLocked(p), createdAt: millis(p.createdAt),
        };
      }));
  return {papers};
}

module.exports = {notesList, noteOpen, papersList, requireAccess, checkAccess, mayOpen, NOTES_PER_DAY};
