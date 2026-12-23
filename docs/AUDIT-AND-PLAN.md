# FWF audit and implementation plan

> **Changed on 24 December 2026.** AI Mentor and the AI admission counselor were removed, app and server, because they are not part of the free version. The exam server now also runs on Netlify, so Blaze is not needed to launch. The AI Mentor sections below are history; the code is in git before this change.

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
  - All moved questions arrive as drafts (changed 24 Dec 2026). Ones with an unknown subject also carry a review note.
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

Status, 11 Dec 2026: **done and tested on the emulators.**
- `scripts/security-emulator-test.mjs`: 80 checks, all passing.
- `scripts/exam-emulator-test.mjs`: 45 checks, all passing.
- Functions unit tests: 24, all passing.
- Web export builds.
- In the app, at phone and desktop width:
  - A question went from Under review to Verified (name recorded) to Published.
  - The "only questions with problems" filter showed the blocking duplicate-option question.
  - A NET revision (180 → 170 minutes) went Draft → Under review → Verified (with note) → Published. The student instructions screen showed the new time and revision. The local profile was then reset.
  - After a correct practice answer, Profile showed 1 XP and a 1-day streak.

What changed:
- Questions: Draft → Under review → Verified → Published. Only published questions reach students.
  - Imports, the FWF samples and edited questions arrive as drafts or under review. Editing a published question takes it out until it is verified and published again.
  - Verifying is blocked by problems such as a missing answer key, a key pointing to a missing option, duplicate options, an unclosed formula, a past paper with no year, or a migration review note.
  - Warnings are shown for: no explanation, no source, no specific topic, the same text as another question, published without a recorded verification, and answer statistics that suggest a wrong key.
  - Every step records who and when. There are bulk steps for the questions currently shown.
- Question statistics: `examQuestionStats/{id}` (attempts, correct, picks per option), written by the server after practice answers and submitted exams. Admins only.
- Profiles: edits go into a revision (`examProfileDrafts`) with the same four steps. Students keep the live profile until a verified revision is published.
  - The review shows the exact changes from the live profile and checks the rules against their sources.
  - Verifying needs a note of what was checked. Publishing increases the revision number.
  - The editor now covers the rules shown to students (verified, derived or unverified, with a source) and the official sources (link and checked date).
  - Switching a profile on or off stays immediate.
- Progress counters (S7): `xp`, `streak`, `testsCompleted` and `activity` can no longer be written from the browser.
  - XP is 1 per correct answer, from practice and exams.
  - The streak is calculated from the server-written activity.
  - Opening a note, paper or video is logged by a new `logOpen` function.

Not yet done, or not yet checked:
- Nothing is deployed. Rules, functions and indexes need `firebase deploy` on the Blaze plan.
- Questions already published in the live bank show "published without a recorded verification" until someone verifies them.
- Verification records the admin's name but does not require a second person. The app has one admin role.
- Only the student instructions screen was checked after a profile publish. A full exam was not run on a published revision; the exam suite covers starting exams from profiles in general.
- XP for answers given before this change is not back-filled.

**Phase 4: learning features**

Status, 11 Dec 2026: **done and tested on the emulators and in the app.**
- Functions unit tests: 25, all passing.
- `scripts/security-emulator-test.mjs`: 89 checks, all passing, including 8 for the mistake notebook and topic progress.
- The insights logic (weekly report, weak topics, missions, recommendations, weekly plan, mock trends, scholarship matching, verification) passed a Node test script.
- Web export builds.
- In the app (phone width, with My Progress also at desktop width), with seeded activity for a test student:
  - Home missions and My Progress showed numbers matching the data: weekly totals, change against last week, accuracy, weak and strong topics, mock trend. A topic with fewer than 5 answers was correctly left out.
  - A notebook question was re-tried, checked by the server and cleared. The notebook mission then showed done.
  - The planner plan followed the weak topics and notebook. Adding an exam 9 days away switched it to a mock every other day.
  - Scholarship matching went from "Possible match" to "Not eligible" at 60% and "You match" at 80%, and the profile saved the details. The closed scholarship was hidden by default.
  - A university with a fee range shows the range as text, and the fee calculator explains there is no exact fee instead of crashing.
- Fixed during the check:
  - The weekly plan rotated weak topics by day number, so with mocks on even days the weakest topic was never scheduled. It now rotates over practice days; a regression check was added.
  - Notebook options and the scholarship and admin choice chips had no names for screen readers.

What changed:
- Mistake notebook (`users/{uid}/mistakes/{questionId}`), written only by the server.
  - A wrong answer in practice or a submitted exam is saved with the right answer and explanation.
  - A later right answer clears it.
  - Re-trying goes through the `reviewMistake` function, checked against the answer key. Re-tries count as `reviews` in the day's activity, not as XP.
  - Students can read and delete their own entries only.
- Topic progress (`users/{uid}/progress/topics`), written only by the server: attempts and correct answers per subject and topic, from practice and exams.
- My Progress screen (`/progress`), built only from the student's own records:
  - weekly report against the previous week, with the best and weakest subject
  - weak topics (under 60% with at least 5 answers) and strong topics (80% or more)
  - recommendations, each with its reason
  - mock-test trends per paper: latest, best, average, change, completion and time per question
- Daily missions on Home and on My Progress, measured from today's server-written activity. They cover the daily goal, notebook re-tries, the weakest topic, and a mock if none was taken in 7 days.
- Planner:
  - The made-up streak, sample tasks, past sample exam dates and sample timetable are gone.
  - Tasks, exam dates and the timetable start empty and are saved on the device for each student.
  - The streak is the real one.
  - A new Plan tab builds 7 days from the student's exam date (`examPlan` on the profile), daily goal, weak topics, notebook and last mock.
- MCQ practice opens filtered to a subject with `?subject=`.
- Scholarships:
  - Admins can enter criteria for matching: levels, minimum marks, provinces, fields, need-based. They can also add an official source, a checked-on date and a verified flag. Deadlines are now YYYY-MM-DD so they close automatically.
  - Students enter their eligibility (saved as `eligibility` on their profile). They see "You match", "Possible match" or "Not eligible" with the reasons, and can filter to matches. Closed scholarships are hidden unless asked for.
- Universities:
  - The built-in sample list was removed. It had invented merit, fees, deadlines and reviews. Only admin-added universities are shown, with empty and error states.
  - Header counts are computed from the data.
  - Each university shows whether it was checked against an official source, and when. Admins enter the source, checked-on date and verified flag.
  - The fee tools handle fees entered as text ranges.
  - The admission counselor called the AI API from the browser with a placeholder key. It now uses the server-side Mentor.

**Phase 5: AI Mentor features**

Status, 11 Dec 2026: **done and tested on the emulators, with a stand-in for the model.**
- `scripts/mentor-tasks-emulator-test.mjs`: 12 checks, all passing.
  - Explain from the notebook and from a submitted test, with the key's correct answer.
  - Analyse uses only the result's numbers; plan uses the exam date, goal, weak topics and notebook.
  - Another student is refused for each task. Unknown tasks and bad ids are refused. The browser cannot change the system prompt. Each task uses one message of the allowance. Signed-out requests are refused.
- In the app, "Explain with AI Mentor" opened the Mentor and sent the task. The emulator's placeholder key was rejected by the AI service, and the screen showed the "temporarily unavailable" message, as designed.

What changed:
- `claudeChat` accepts `mode`: `explain`, `analyse` or `plan`. The browser sends only an id. The server reads the student's own record, checks it belongs to them, and writes the request.
  - Explain works for a question in the student's notebook, or in one of their submitted tests (with `resultId`). It uses the answer key's correct option.
  - Analyse uses the stored result's real numbers only: marks, sections, time and weak topics.
  - Plan uses the exam date, daily goal, the last 14 days of activity, weak topics and the notebook size.
  - Each task uses one message of the daily allowance.
  - The request text is returned as `prompt`, so follow-up questions keep the context. It stays under the per-message limit.
- Entry points:
  - "Explain with AI Mentor" in the notebook and in the exam answer review
  - "Ask the AI Mentor to analyse this result" on the result screen
  - "Talk this plan through" in the planner

Not yet done, or not yet checked (Phases 4 and 5):
- Real Mentor answers were not tried: the emulator uses a placeholder key. Check one of each task after deploying with the real key.
- Only My Progress was checked at desktop width; the other new screens were checked at phone width.
- Nothing is deployed.
- Topic progress and the notebook start from the first answer after deploying. Earlier answers are not back-filled.
- Planner tasks, exam dates and timetable are stored on the device, not synced between devices.

Each phase ends with the following checks:
- web export build
- unit tests
- emulator tests
- desktop and mobile check of the changed screens
- check that existing screens still load
