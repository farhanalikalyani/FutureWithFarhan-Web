# University Explorer

Research on Pakistani universities, kept as small records that each carry their own official source. Nothing reaches students until an admin has checked it and published it.

## Reviewing and publishing

Open **Admin > Universities**.

1. Pick a university, or **National records** for entry tests, government scholarships, career guides and job statistics.
2. Open a record. Click its source link and compare every detail with the official page.
3. Press **Verify**. Your account and the date are saved as the person who checked it.
4. Press **Publish**. Students see it at once.

Publish the university's main record first. Its other records stay hidden until that one is live.

**Verify** and **Publish** at the top act on every record in the current filter. Use them only after opening each source.

| Status | Meaning | Students see it |
| --- | --- | --- |
| Pending review | Imported, added or edited, not checked yet | No |
| Verified | Checked against its source | No |
| Published | Live | Yes |
| Needs updating | Marked outdated, with a reason | No |
| Rejected | Wrong or unsupported, with a reason | No |

## Keeping it current

- **Something changed:** press **Edit**, correct it, update the source's "Date you read it", then **Save for review**. The record leaves the student pages until it is verified and published again.
- **Nothing changed:** press **Still correct** after opening the page. Only the check date moves.
- **A cycle has ended or a page has gone:** press **Mark outdated** and say why.
- **New university:** press **Add university**, save, then use **+ Add record** for its campuses, programmes, criteria, fees and scholarships.

A record cannot be verified without a source, or with a deadline that has passed while it is marked open. Merit weights must total 100. An employment figure needs its period, its definition and who reported it.

What needs checking most often: admission dates and scholarships (each month in admission season), fees and criteria (each new cycle), leadership names (twice a year), PEC and HEC lists (once a year).

## Rules for the content

- Use the official page. Never copy from news sites, blogs or student groups.
- Leave out what you cannot confirm. The pages then say "Not confirmed".
- Never enter a salary or placement rate without a named report. The pages then say "Verified graduate employment data not publicly available."
- If two official pages disagree, add both as sources and explain it in the note.
- Lists run A to Z. Do not add an overall winner or an FWF ranking.

## How it is stored

| Place | Holds | Who can read it |
| --- | --- | --- |
| `uniRecords/{id}` | Every record with sources, status and history | Admins |
| `uniPublic/{university}` | Published records of one university | Signed-in users |
| `uniPublic/index` | Short entries for the list and filters | Signed-in users |
| `uniPublic/general` | Published national records | Signed-in users |
| `uniPublic/sec-*` | Published records grouped by topic | Signed-in users |

The public copies are rebuilt each time an admin changes a record. The model, checks and filters are in `utils/uniExplorer.js`; database access is in `firebase/universities.js`.

## Research files

`research/universities/` holds the first round of research (December 2026), separate from the site's code.

```
node scripts/university-data-check.mjs                    # structure, sources, dates, weights
node scripts/university-unit-test.mjs                     # model, search, public copies
node scripts/university-import.mjs --emulator             # local test database
node scripts/university-import.mjs --key <key.json>       # live, dry run
node scripts/university-import.mjs --key <key.json> --write
```

The import adds new records as Pending review and never overwrites an existing one. After the import, the database is the master copy: make changes in the admin page. Keep the key file outside this repository.

`node scripts/university-emulator-test.mjs` checks the access rules and needs the Firebase emulators running.
