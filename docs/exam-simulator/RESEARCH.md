# Exam Simulator: research notes (checked December 2026)

This file records what each FWF exam profile is based on. Every profile in
`constants/examProfiles.js` marks each rule as **verified** (stated on an official
page) or **unverified** (FWF default, configurable by an admin). Re-check these
pages before every admission cycle; the rules change from year to year (ECAT
dropped negative marking between 2025 and 2026, for example).

Legend: ✅ verified on an official source · ⚠️ unverified / FWF default · ➗ derived by arithmetic from a verified figure

## NUST NET

| Rule | Value | Status | Source |
|---|---|---|---|
| Questions | 200 MCQs, 4 options each | ✅ | [NUST FAQ](https://nust.edu.pk/faqs/), [NET format FAQ](https://nust.edu.pk/faqs/what-is-the-syllabus-of-entry-test-subjects-and-format-of-questions/) |
| Duration | 180 minutes | ✅ | NUST FAQ |
| Negative marking | None | ✅ | NUST FAQ |
| Format | Computer-based (Islamabad, Quetta); paper-based (Karachi, Gilgit), same pattern | ✅ | [Salient features](https://nust.edu.pk/admissions/undergraduates/salient-features/) |
| NET-Engineering (Engg & Computing) | Math 50%, Physics 30%, English 20% | ✅ | [Subjects with weightings](https://nust.edu.pk/admissions/undergraduates/subjects-included-in-net-with-weightings/) |
| NET-Applied Sciences | Biology 50%, Chemistry 30%, English 20% | ✅ | same |
| NET-Business & Social Sciences | Quantitative Math 50%, English 50% | ✅ | same |
| NET-Natural Sciences | Math 50%, English 50% | ✅ | same |
| NET-Architecture | Design Aptitude 50%, Math 30%, English 20% | ✅ | same (Design Aptitude may include non-MCQ work; FWF practises only the MCQ part) |
| Question counts per subject | 100/60/40 etc. | ➗ | percentage × 200 |
| Marks per question | 1 | ⚠️ | not published |
| Interface (palette, review, navigation) | Free navigation, mark for review | ⚠️ | NUST hosts a sample CBNET behind a login; layout not documented publicly |

Note: NUST's 2025 prospectus PDF listed different weights (with Chemistry and Intelligence). The current weightings page is used.

## ECAT (UET Lahore)

| Rule | Value | Status | Source |
|---|---|---|---|
| Duration | 100 minutes | ✅ | [About ECAT](https://ecat.uet.edu.pk/General/Ecat) |
| Structure | 10 English + 90 split equally over 3 subjects (30 each) | ✅ / ➗ | About ECAT |
| Marks | +4 per correct answer (400 total) | ✅ | About ECAT |
| Negative marking | None (2026 cycle) | ✅ | About ECAT; [Fall 2026 notice](https://www.uet.edu.pk/newsannouncement/Event/ECAT-Fall-2026-Registration-Open-2026.02.25/?instancedate=1772000593000). The [2025 advert](https://admission.uet.edu.pk/Downloads/Advertisements/BSC/ecat2025First.pdf) had −1 per wrong answer; admins can switch it back |
| Variants | Math-Physics-Chemistry; Math-Physics-CS; Math-Statistics-CS; Biology-Physics-Chemistry; Math-Statistics-Physics (all + English) | ✅ | About ECAT |
| Format | "Fully automated" | ⚠️ | CBT vs paper not stated |
| Options per question, navigation, review | 4 options, free navigation | ⚠️ | not published |

## MDCAT (PMDC 2025)

| Rule | Value | Status | Source |
|---|---|---|---|
| Questions | 180 MCQs | ✅ | [PMDC Uniform Curriculum MDCAT-2025](https://pmdc.pk/Documents/Syllabus/Uniform%20Curriculum%20MDCAT-2025%20%20Final%20(26-05-2025).pdf) |
| Duration | 3 hours | ✅ | same |
| Format | **Paper-based** | ✅ | same |
| Negative marking | None | ✅ | same |
| Distribution | Biology 81, Chemistry 45, Physics 36, English 9, Logical Reasoning 9 | ✅ | same |
| Difficulty mix | 15% easy, 70% moderate, 15% difficult | ✅ | same |
| Marks per question | 1 | ⚠️ | not stated |

Because MDCAT is paper-based, FWF simulates it as a question booklet with an OMR-style answer sheet and labels it a practice simulation.

## NTS NAT (Category One, 12 years of education)

| Rule | Value | Status | Source |
|---|---|---|---|
| Questions / time | 90 MCQs in 120 minutes | ✅ | NTS "NAT Paper Pattern and Questions Distribution" (copy hosted by [a university](https://www.unique.edu.pk/Content/pdf/BordNotification/NTS%20NAT%20Paper%20Pattern%20and%20Questions%20Distribution.pdf); undated) |
| Common part | English 20, Analytical 20, Quantitative 20 | ✅ | same |
| NAT-IE subject part | Physics 10, Chemistry 10, Math 10 | ✅ | same |
| NAT-IM | Physics 8, Chemistry 8, Biology 14 | ✅ | same |
| NAT-ICS | Physics 10, Computer 10, Math 10 | ✅ | same |
| NAT-IGS | Math 10, Statistics 10, Economics 10 | ✅ | same |
| NAT-ICOM | Accounting 10, Commerce 10, Economics 10 | ✅ | same |
| NAT-IA | Islamiyat/Ethics, Pakistan Studies, General Knowledge (10 each) | ✅ | same |
| Marks, negative marking, interface | 1 mark, no negative | ⚠️ | not in the document; confirm on nts.org.pk |

NTS GAT (General) is included as a **disabled** profile: third-party sources disagree on its section counts (40/30/30 vs 30/40/30). An admin can set the counts and enable it once verified.

## FAST-NUCES Admission Test

| Rule | Value | Status | Source |
|---|---|---|---|
| Section weights, BS (CS/Engg.) | Adv. Math 50%, Basic Math 20%, Analytical & IQ 20%, English 10% | ✅ | [FAST Test Pattern](https://nu.edu.pk/Admissions/TestPattern) |
| Section weights, BBA & BS (AF/BA/FinTech) | Basic Math 50%, Analytical & IQ 25%, English 10%, Essay 15% | ✅ | same (essay is not an MCQ; FWF leaves it out and says so) |
| Negative marking | Yes; amount not published | ✅ / ⚠️ | same. FWF default −0.25 × question weight, editable |
| Calculators | Not allowed | ✅ | same |
| Sections | Each section separately timed; cannot return to a previous section; "Next Section" with confirmation; "View Unanswered Questions"; Reset button clears an answer; Skip Back/Forward within a section; "Log Off" on the last question ends the test with confirmation; mouse only | ✅ | [FAST Admission Test Guide](https://www.nu.edu.pk/public/Downloads/TestGuide.pdf) (official, older document) |
| Duration | "approximately two hours" | ✅ | Test Guide |
| Options | "usually 5" | ✅ | Test Guide |
| Question counts and per-section times | 100 questions split by weight; time split by weight | ⚠️ | not published |
| End screen | Attempted / unattempted / correct / incorrect summary | ✅ | Test Guide |

## COMSATS (CUI)

COMSATS undergraduate admission uses the **NTS NAT** (category by intermediate group:
Pre-Medical → NAT-IM, Pre-Engineering → NAT-IE, ICS → NAT-ICS, General Science → NAT-IGS,
Arts → NAT-IA, Commerce → NAT-ICOM). ✅ [CUI Lahore admissions test page](https://lahore.comsats.edu.pk/admissions/admissions-test.aspx),
[CUI UG Guide 2025-26](https://ww2.comsats.edu.pk/ro/Prospectus/UG_Prospectus/Undergraduate%20Guide%202025-26.pdf).
The COMSATS profile therefore uses the NAT patterns above, with COMSATS-specific labelling.

## What FWF does not copy

No official logos, names of proprietary software, or screenshots are used. Layouts are
modelled on the written descriptions above (FAST) or on general computer-based-test
conventions (NET, ECAT, NAT), and every exam screen says it is an FWF practice simulation.
