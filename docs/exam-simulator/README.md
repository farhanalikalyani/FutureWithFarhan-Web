# FWF Exam Simulator

Exam-style practice for NUST NET, UET ECAT, PMDC MDCAT, NTS NAT, FAST-NU and COMSATS (NTS GAT is included but disabled until its pattern is confirmed). Research notes, sources and the verified/unverified status of every rule: [RESEARCH.md](RESEARCH.md).

## How it fits together

| Part | Where |
|---|---|
| Exam profiles (patterns, timing, marking, navigation) | `constants/examProfiles.js` (defaults) → Firestore `examProfiles` (live, editable in Admin) |
| Paper planning, timing and scoring (pure, unit-tested) | `functions/exam/engine.js` |
| Server API: start, sync, next section, submit | `functions/exam/handlers.js`, exported from `functions/index.js` as `examStart`, `examSync`, `examAdvanceSection`, `examSubmit` |
| Client data layer | `firebase/exam.js` |
| Student pages | `/simulator` (hub), `/exam-start` (instructions), `/exam-room` (the exam), `/exam-result` (results and review) |
| Exam interfaces | `components/exam/CbtLayout.jsx` (NET/ECAT/NTS), `FastLayout.jsx` (FAST sectional), `OmrLayout.jsx` (MDCAT paper + OMR) |
| Admin | `/admin/exam-profiles`, `/admin/exam-questions` (bank, keys, JSON/CSV import, sample loader), `/admin/exam-stats` |

### Security model

- Questions (`examQuestions`) and answer keys (`examAnswerKeys`) are admin-only. Students never download either: the server copies the chosen questions, without answers, into their session.
- Sessions are created only by `examStart`. Students may write only their answers, review marks, visited flags and current position, only for questions in the current section, and only until the section deadline (plus 5 s grace). Firestore rules enforce this.
- Scores are calculated only by `examSubmit` (or automatically by `examSync` after the deadline) in a transaction, so each attempt has exactly one result. Results and the answer review are read-only and visible only to the student and admins.
- Time comes from the server: the client shows a countdown anchored to server time, but the deadline is enforced by the rules and the functions.

## Before going live

1. **Blaze plan**: Cloud Functions need the pay-as-you-go plan.
2. **Anthropic key for the AI Mentor**: `claudeChat` now reads a secret instead of the removed `functions.config()`:
   ```
   npx firebase-tools functions:secrets:set ANTHROPIC_API_KEY
   ```
3. Deploy rules, indexes and functions:
   ```
   npx firebase-tools deploy --only firestore:rules,firestore:indexes,functions
   ```
4. In the app, as an admin: **Admin → Exam Profiles → Install default profiles**, then **Admin → Exam Question Bank → Import** to add questions. "Load FWF sample questions" adds 64 labelled sample questions for testing; replace them with real content before launch.
5. Rebuild and publish the website as usual (`npm run deploy`).

## Adding questions

JSON array or CSV (header shown in the import screen). Each question needs a statement, 2 to 6 options, the correct option letter, subject, topic, difficulty, exam tags (`ALL`, `NET`, `ECAT`, `MDCAT`, `NAT`, `GAT`, `FAST`, `COMSATS`) and a source type: `sample`, `original` or `past-paper`. Past-paper questions must name their source (exam and year). Use `$...$` for maths.

If the bank has fewer questions than a paper needs, the paper is shortened and its time reduced in proportion, and the result says so.

## Testing

- Engine unit tests: `npm --prefix functions test`
- End-to-end against the Firebase Emulator Suite (needs Java 21+):
  ```
  npx firebase-tools emulators:start --project demo-fwf --only auth,firestore,functions
  node scripts/exam-emulator-test.mjs
  ```
  On Windows, if the Firestore emulator exits with "Unable to establish loopback connection", set `JAVA_TOOL_OPTIONS=-Djdk.net.unixdomain.tmpdir=C:\Users\Public` (the default temp path contains a space).
- Run the app against the emulators: start it with `EXPO_PUBLIC_FIREBASE_EMULATORS=1` (see `.claude/launch.json`). Normal builds always use the live project.
