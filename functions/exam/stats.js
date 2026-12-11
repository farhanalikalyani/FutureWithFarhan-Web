// Per-question answer statistics for the admin quality review.
//
// examQuestionStats/{questionId}: {attempts, correct, picks: {A: n, ...}}
// Only answered questions count. Admins read it; nothing else writes it.
// A key that most students "get wrong" the same way is usually a wrong key.

const {FieldValue} = require("firebase-admin/firestore");

const LETTERS = ["A", "B", "C", "D", "E", "F"];

// rows: [{id, selected, correct}] where selected/correct are option letters.
function statsUpdates(rows) {
  const out = {};
  rows.forEach((r) => {
    if (!r || !r.id || !LETTERS.includes(r.selected)) return;
    const u = out[r.id] || (out[r.id] = {attempts: 0, correct: 0, picks: {}});
    u.attempts += 1;
    if (r.selected === r.correct) u.correct += 1;
    u.picks[r.selected] = (u.picks[r.selected] || 0) + 1;
  });
  return out;
}

// Best effort: a failure here must never fail a submission or an answer check.
async function recordStats(db, rows, source) {
  const updates = statsUpdates(rows);
  const ids = Object.keys(updates);
  try {
    for (let i = 0; i < ids.length; i += 400) {
      const batch = db.batch();
      ids.slice(i, i + 400).forEach((id) => {
        const u = updates[id];
        const picks = {};
        Object.entries(u.picks).forEach(([k, n]) => {
          picks[k] = FieldValue.increment(n);
        });
        batch.set(db.collection("examQuestionStats").doc(id), {
          attempts: FieldValue.increment(u.attempts),
          correct: FieldValue.increment(u.correct),
          [source === "exam" ? "examAttempts" : "practiceAttempts"]: FieldValue.increment(u.attempts),
          picks,
          updatedAt: FieldValue.serverTimestamp(),
        }, {merge: true});
      });
      await batch.commit();
    }
  } catch (e) {
    console.warn("Question stats not saved", e.message);
  }
}

module.exports = {statsUpdates, recordStats};
