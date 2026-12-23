# Launching the new version

Status, 24 December 2026: prepared and tested on the emulators. **Nothing here has been run on the live project.**

The live site is the 3 December build. It has no exam simulator, and the exam functions are not on Firebase. Do the steps in this order, at a quiet time with no students practising.

## Before you start

- [ ] The Firebase project `futurewithfarhan` is on the Blaze plan, with a budget alert set.
- [ ] You have an API key for the AI Mentor, with a monthly spending limit. Type it only into the prompt in step 2.
- [ ] `support@futurewithfarhan.com` works and someone reads it. The privacy policy tells students to write there.
- [ ] Your account has `isAdmin: true` in the live `users` collection.
- [ ] Your changes are committed, and `git status` shows nothing unexpected.

Use `firebase-tools@15.39.0`, as written below. Version 16 needs Java 25 for the emulators.

## 1. Back up the database

Google Cloud Console → Firestore → Import/Export → Export the entire database. Wait until it says it has finished.

Do not skip this. Step 6 removes the answers from the old `mcqs` documents, and this backup is the way to get them back.

## 2. Sign in and store the AI key

```
npx -y firebase-tools@15.39.0 login
npx -y firebase-tools@15.39.0 functions:secrets:set ANTHROPIC_API_KEY --project futurewithfarhan
```

## 3. Deploy the functions and indexes

The old site keeps working after this step.

```
npx -y firebase-tools@15.39.0 deploy --only functions,firestore:indexes --project futurewithfarhan
```

If it offers to delete functions or indexes that are not in this project, answer **No** and check them first.

In Firebase Console → Firestore → Indexes, wait until every index says **Enabled**.

## 4. Publish the website

`npm run deploy` builds the site and pushes it to the `gh-pages` branch.

```
npm run deploy
```

Make sure `EXPO_PUBLIC_FIREBASE_EMULATORS` is not set in that terminal, or the site will look for a test database.

## 5. Deploy the security rules straight away

First, copy the current live rules from Firebase Console → Firestore → Rules into a file, so you can put them back.

```
npx -y firebase-tools@15.39.0 deploy --only firestore:rules --project futurewithfarhan
```

Until this is done, the new exam screens may be refused. After it, any browser still showing the old site cannot load MCQs until it is refreshed.

## 6. Set up the content, as an admin on the live site

1. Admin → Exam Profiles → Install default profiles.
2. Admin → Exam Question Bank → "Move them into the question bank".
   - Every moved question arrives as a **draft**. MCQ practice stays empty until some are published.
   - A subject expert checks each one, then an admin marks it verified and publishes it. Start with the most popular exam.
   - Questions with an unknown subject carry a note and are filed under General Knowledge. Correct the subject first.
3. Import and review new questions. Do not leave the 64 sample questions published.

## 7. Check the live site

With a normal student account, not an admin:

- [ ] Sign up, log in and reset a password.
- [ ] Take one short test from start to finish. The result and the answer review open.
- [ ] A wrong answer appears in the mistake notebook.
- [ ] AI Mentor answers a chat message, and each task: explain, analyse and plan. These have never run with a real key.
- [ ] MCQ practice loads questions.
- [ ] `/privacy` opens while signed out.
- [ ] Repeat the short test on a phone.

Then merge `feature/exam-simulator` into `main`.

## Going back

- **Website:** the build before this launch is commit `e535520` on `gh-pages`. Republish it from there.
- **Rules:** put back the copy from step 5. The old site needs the old rules.
- **Questions:** if step 6 has run, the old site also needs the `mcqs` answers from the backup.
