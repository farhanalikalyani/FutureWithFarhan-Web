# Launching the new version, without the Blaze plan

Status, 24 December 2026: prepared and tested on this computer. **Nothing here has been run on the live project.**

| Part | Where it runs | Cost |
|---|---|---|
| Website | GitHub Pages | Free |
| Login and database | Firebase, Spark plan | Free |
| Exam server (`functions/`) | Netlify, Free plan | Free. It pauses at the monthly limit instead of charging |

The live site is the 3 December build and has no exam simulator. Do the steps in this order, at a quiet time with no students practising.

## Before you start

- [ ] A Netlify account on the Free plan.
- [ ] Someone reads the official mailbox in `constants/contact.js`. The privacy policy tells students to write there.
- [ ] Your account has `isAdmin: true` in the live `users` collection.
- [ ] Your changes are committed, and `git status` shows nothing unexpected.

## 1. Get the service account file

Firebase Console → Project settings → Service accounts → **Generate new private key**.

This file gives full control of the database. Save it **outside** the project folder, for example `C:\Users\Farhan Ali\FWF-private\service-account.json`. Never send it to anyone, paste it in a chat or put it on GitHub. If it leaks, delete the key in Google Cloud Console → IAM → Service accounts, and make a new one.

## 2. Back up the database

Firebase's own export needs Blaze, so use this free tool. Run it in the project folder:

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS = "C:\Users\Farhan Ali\FWF-private\service-account.json"
node scripts/firestore-backup.mjs backup "C:\Users\Farhan Ali\FWF-private\backup-before-launch.json"
```

Compare the counts it prints with the Firebase Console. Do not skip this. Step 7 removes the answers from the old `mcqs` documents, and this backup is the way to get them back. Every document costs one read of the free 50,000 a day.

## 3. Put the exam server on Netlify

```powershell
npx -y netlify-cli login
cd functions
npx netlify-cli sites:create
```

Save the two settings, still in the `functions` folder. The key goes straight from the file to Netlify and is not shown on screen:

```powershell
$k = Get-Content "C:\Users\Farhan Ali\FWF-private\service-account.json" -Raw | ConvertFrom-Json
$v = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($k | Select-Object project_id, client_email, private_key | ConvertTo-Json -Compress)))
npx netlify-cli env:set FIREBASE_SERVICE_ACCOUNT $v --context production --secret --force
Remove-Variable k, v
npx netlify-cli env:set FWF_CACHE_SECONDS 300
```

Lists of notes, papers and questions are also kept ready-made in the database (`functions/lists.js`), so they cost 2 reads instead of up to 1,500. The admin screens refresh them. After changing that content with a script or in the Firebase console, set `at` in `listChanges/notes`, `listChanges/papers` or `listChanges/questions` to the current time, or students see the old list for up to a day (questions: a week). Publish `firestore.rules` before the website, because the admin screens write those markers.

Then publish the server. Do this again after every change to a setting, because a running server keeps the old value:

```powershell
npx netlify-cli deploy --prod
```

## 4. Tell the website where the server is

Put the Netlify address in `LIVE_SERVER` in `firebase/server.js`, for example `https://NAME.netlify.app`, and commit it.

## 5. Publish the website

No index has to be created first. The queries that combine fields were run against the live database without one; the rest use the indexes Firestore makes by itself.

```powershell
npm run deploy
```

Make sure `EXPO_PUBLIC_FIREBASE_EMULATORS` and `EXPO_PUBLIC_FWF_SERVER` are not set in that terminal.

## 6. Publish the security rules straight away

First, copy the current live rules from Firebase Console → Firestore → Rules into a file, so you can put them back.

Then paste the whole of `firestore.rules` over them and click **Publish**. No sign-in on the computer is needed.

Until this is done, the new exam screens may be refused. After it, any browser still showing the old site cannot load MCQs until it is refreshed.

## 7. Set up the content, as an admin on the live site

1. Admin → Exam Profiles → Install default profiles.
2. Admin → Exam Question Bank → "Move them into the question bank".
   - Every moved question arrives as a **draft**. MCQ practice stays empty until some are published.
   - A subject expert checks each one, then an admin marks it verified and publishes it. Start with the most popular exam.
   - Questions with an unknown subject carry a note and are filed under General Knowledge. Correct the subject first.
3. Import and review new questions. Do not leave the 64 sample questions published.

A published question can take up to 5 minutes to appear, because the server remembers question lists to save database reads.

## 8. Check the live site

With a normal student account, not an admin:

- [ ] Sign up, log in and reset a password.
- [ ] Take one short test from start to finish. The result and the answer review open.
- [ ] A wrong answer appears in the mistake notebook.
- [ ] MCQ practice loads questions.
- [ ] `/privacy` opens while signed out.
- [ ] Repeat the short test on a phone.

Then merge `feature/exam-simulator` into `main`.

## Free limits to watch

- **Firebase, per day:** 50,000 reads, 20,000 writes and 20,000 deletes. When a limit is reached, the app stops saving until the next day. A full 200-question exam can use about 500 writes, so plan for roughly 40 of those a day. Short tests use far less.
- **Netlify, per month:** 300 credits. A new server release costs 15. When they run out, exams stop until the next month.

Check Firebase Console → Usage every few days. If you get near a limit, move to Blaze: set `LIVE_SERVER` back to `""` and deploy the same code with `firebase-tools deploy --only functions`.

## Going back

- **Website:** the build before this launch is commit `e535520` on `gh-pages`. Republish it from there.
- **Rules:** put back the copy from step 6. The old site needs the old rules.
- **Questions:** if step 7 has run, the old site also needs the old answers: `node scripts/firestore-backup.mjs restore <backup file> mcqs`.
