# FWF audit and implementation plan

Audit date: 11 December 2026, branch `feature/exam-simulator`.

## 1. Active routes

| Area | Route | Notes |
|---|---|---|
| Auth | `/(auth)/login`, `register`, `forgot-password` | `firebase/auth.js` creates `users/{uid}` |
| Home | `/(tabs)/index` | Reads `testResults` for stats |
| Practice hub | `/(tabs)/practice` | `HubScreen` linking MCQs, Tests, Simulator |
| MCQ practice | `/(tabs)/mcqs` | Reads `mcqs` with `correctAnswer` and checks answers in the browser |
| Mock tests (old) | `/(tabs)/mocktests` (and `/mock-tests` redirect) | `utils/testExams.js`, questions from `mcqs`, timer in React state, score written by the client to `testResults` |
| Exam Simulator (new) | `/(tabs)/simulator`, `/exam-start`, `/exam-room`, `/exam-result` | `constants/examProfiles.js`, Cloud Functions, `examSessions` / `examResults` |
| Results | `/(tabs)/results` | Reads only `testResults` (old system) |
| Exam info | `/(tabs)/exams`, `/exam-detail` | Static exam descriptions |
| Mentor | `/(tabs)/mentor` | `claudeChat` callable |
| Locker | `/(tabs)/locker` | `locker` collection |
| Community | `/(tabs)/community` | `community` collection, likes by `increment(1)` |
| Others | notes, papers, videos, bookmarks, scholarships, universities, career, planner, merit, opportunities, notifications, profile | Content collections, readable when signed in |
| Admin | `/admin/*` | mcqs, mocktests (edits `mcqs`), notes, papers, videos, scholarships, universities, notifications, users, exam-profiles, exam-questions, exam-stats |

## 2. Duplicated implementations

1. **Two exam systems.**
   - **Old:** `mocktests.jsx` with `utils/testExams.js`.
     - Exams: NET Engineering, NET Biosciences, MDCAT, ECAT, NTS, CSS, PPSC and FAST.
     - Its UI (palette, Mark for Review, Clear, section summary) is good.
     - The paper is built in the browser from `mcqs`, which includes the answers.
     - The score is computed and saved by the browser.
   - **New:** the Exam Simulator.
     - Exams: NET variants, ECAT, MDCAT, NTS NAT and GAT, FAST and COMSATS.
     - The server owns the timing and scoring.
   - CSS and PPSC exist only in the old system.
2. **Two question banks.**
   - `mcqs` (with `correctAnswer`), used by MCQ practice and old mock tests.
   - `examQuestions` and `examAnswerKeys`, used by the simulator.
3. **Two result stores.**
   - `testResults` holds client-written scores.
   - `examResults` holds server-written scores.
   - Results and Home read only `testResults`.
4. **Two admin editors for MCQs:** `admin/mcqs.jsx` and `admin/mocktests.jsx` both edit `mcqs`.

## 3. Security findings (ranked)

| # | Severity | Finding | Fix phase |
|---|---|---|---|
| S1 | Critical | `mcqs` documents include `correctAnswer` and `explanation`, and every signed-in user can read them. The old mock tests are therefore answerable from the browser. | 2 |
| S2 | Critical | `testResults` are created by the browser with any score. Results, Home stats and admin stats trust them. | 2 |
| S3 | High | `claudeChat` accepts a system prompt from the browser and has no usage limit or input size limit, so anyone signed in can use the API key for anything, without limit. | 1 |
| S4 | High | A student can set `isPremium: true` on their own `users` document, both on create and on update. Only `isAdmin` is protected. | 1 |
| S5 | High | Locker `update` does not check the new `userId`, so an owner can reassign a document to someone else. Fields are not validated. | 1 |
| S6 | Medium | On community posts, any user may rewrite `likes` to any number and overwrite the whole `replies` field. The author can change `authorId`. | 1 |
| S7 | Medium | Students can write their own gamification counters (`xp`, `streak`, `testsCompleted`, `activity`) with any value. This is low impact, but stats are not trustworthy. | 3 |
| S8 | Low | Firestore rules and indexes are deployed by `firebase.json` (added with the simulator). Before that commit they were not included. | done |

## 4. Plan (small phases, each tested before the next)

**Phase 1: security fixes that do not change features**
- Rules: protect `isPremium` (S4), validate locker ownership (S5), and restrict community likes to +1 with no reply overwrite (S6).
- Mentor (S3):
  - The prompt is set on the server only.
  - Per-user daily limit.
  - Input size limits.
  - The student's context is read on the server.
- Emulator tests for every rule change.

Status, 11 Dec 2026: **done and tested on the emulators.**
- `scripts/security-emulator-test.mjs`: 41 checks, all passing.
- `functions/mentor.test.js`: 7 unit tests.
- The exam simulator suite still passes (41 checks).
- Locker save, community post and like, and the Mentor error path all work in the app.

What changed:
- `firestore.rules`: users, community and locker rules, plus a new read-only `aiUsage` collection.
- `functions/mentor.js` (new): the server owns the prompt, the model and the limit of 30 messages a day (200 for admins). The student's recent verified results are added as context. A failed call is not counted.
- `functions/index.js`: calls the API through the official Anthropic SDK.
- `app/(tabs)/mentor.jsx`: no longer sends a prompt, and shows the messages left today.
- New index: `examResults (userId, submittedAt desc)`.

Not yet done:
- A real Mentor answer has not been tested, because the emulator uses a placeholder key. That needs the deployed secret.
- The model is unchanged (`claude-haiku-4-5`) and is set in `functions/mentor.js`.

**Phase 2: one exam system**
- Turn the old mock tests into the front door of the simulator: one exam list, built from `examProfiles`.
- Add CSS and PPSC as practice profiles, clearly labelled as unofficial formats.
- Keep the old UI pieces (palette, Mark, Clear, section summary) inside the simulator layouts.
- Move the `mcqs` answers into a protected collection and check MCQ practice answers through a Cloud Function (S1).
- Results and Home read `examResults`. Old `testResults` stay visible, labelled as unverified, and new client writes are blocked (S2).
- Merge the two admin MCQ editors.

Status, 11 Dec 2026: **done and tested on the emulators.**
- `scripts/security-emulator-test.mjs`: 60 checks, all passing.
- `scripts/exam-emulator-test.mjs`: 43 checks, all passing.
- Functions unit tests: 22, all passing.
- Web export builds.
- In the app, at phone and desktop width:
  - The admin moved 3 old-format MCQs, one of them as a draft for review.
  - MCQ practice checks answers on the server and shows the explanation.
  - The Tests tab opens the simulator, and a CSS practice set ran from start to finish.
  - Results and Home show the result and today's activity.

What changed:
- One question bank: `examQuestions`, with answers in `examAnswerKeys`.
  - MCQ practice reads it through `practiceList` and checks answers with `practiceCheck`, so answers never reach the browser before the student answers.
  - A question can be marked "exams only", which keeps its answer out of practice.
- Old MCQs (`mcqs`):
  - The admin Question Bank page shows a "Move them" panel while any old MCQ still holds its answer.
  - The move keeps each question's id, so bookmarks keep working, and removes the answer from the old copy.
  - Questions with an unknown subject arrive as drafts marked "Needs review".
  - Students can no longer read `mcqs`.
- The Tests tab is the Exam Simulator. `utils/testExams.js` is removed.
  - CSS and PPSC are practice profiles labelled "FWF practice format", with scoring marked unverified.
- Results and Home read `examResults` (scored on the server).
  - Older `testResults` still show, labelled "scored on the device (not verified)", and are left out of the averages.
  - Students can no longer create `testResults`.
  - Where the official marking is not verified, the score shown is the share of all questions answered correctly.
- Daily activity (questions, correct, tests, subjects) is now written by the server, for practice answers and for submitted exams.
- The old admin MCQ and mock-test editors redirect to the Question Bank.
- New index: `examQuestions (status, exams contains)`.

Not yet done, or not yet checked:
- The move has not been run on the real `mcqs` data. Run it from the admin Question Bank after deploying, then review the drafts.
- The new index and rules are not deployed. Indexes are not enforced on the emulator, so the practice query has only run there.
- The old "half / quick" NET test sizes were not copied over. Subject and topic tests cover short practice.

**Phase 3: admin content workflow**
- Draft, then Under Review, then Verified, then Published, for questions and profiles.
- Profile manager additions: source references, rule verification, and question quality review.
- Move counters (`xp`, `streak`, `testsCompleted`) to the server (S7).

**Phase 4: learning features (built on `examResults` detail and `activity`)**
- Incorrect MCQ notebook
- Weak-topic detection
- Recommendations
- Weekly report
- Streaks and daily missions
- Adaptive planner (extends `planner`)
- Mock test analytics
- Scholarship matching (extends `scholarships`)
- Verified admission info (extends `universities`, with source and checked-on date)

**Phase 5: AI Mentor features**
- Explain a question after the exam is submitted
- Analyse a mock test from the server-side result
- Study plan from weak topics

Each phase ends with the following checks:
- web export build
- unit tests
- emulator tests
- desktop and mobile check of the changed screens
- check that existing screens still load
