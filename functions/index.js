// Firebase Cloud Functions host (needs the Blaze plan). The calls are in api.js.
const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore} = require("firebase-admin/firestore");
const {ROUTES, run} = require("./api");

initializeApp();
const db = getFirestore();

for (const name of Object.keys(ROUTES)) {
  exports[name] = onCall({enforceAppCheck: false}, async (request) => {
    try {
      return await run(db, name, request.auth && request.auth.uid, request.data);
    } catch (e) {
      throw new HttpsError(e.code, e.message, e.details);
    }
  });
}
