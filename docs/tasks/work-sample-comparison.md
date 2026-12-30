# Work sample questions and recruiter comparison

## Intent

Course quest Q3.3. A recruiter receives many similar applications and does not know who to start with; the Match Score does not show what a candidate personally did. In the application form, a candidate answers the same three questions about one own work example. The recruiter first picks up to five people from applications alone, then sees the answers side by side and picks again.

## Acceptance criteria

- [x] The application form shows three independently optional questions; all, some or none can be answered. Drafts keep them. Sent answers are readable and immutable.
- [x] The employer record shows the application and the three answers together.
- [x] For one own offer the recruiter picks one to five people, without seeing the answers in the comparison.
- [x] After saving, answers appear side by side in submission order, including explicit missing answers; the recruiter can open the application and CV in place, picks again and may note a reason per person.
- [x] The result shows who stayed, joined and left, with the noted reasons. The recruiter can start over after confirmation.
- [x] Another company cannot read or change the comparison. Existing version-1 saves still load.
- [x] Keyboard, 1280/390/320px, accessibility and existing journeys pass.

## Design

Route families: C01 page heading, cards/panels, form fields, buttons, record sheet and BackLink, all through existing host components. No new color, font or card family. The comparison is a page-specific grid: person, three answers, choice; stacked on narrow screens. Choice uses the existing Checkbox and stays outside the kit.

## Simulated

Fifty-nine supporting applicants and their answers, plus Marek's, are prepared fixtures. They are hidden from the person picker. No AI evaluates or orders answers.

## Validation

Ran under Node 24: formatting, lint, types, 32 unit tests, design kit check, baseline packet and static build pass. Browser journeys ran with the installed Google Chrome, because the Playwright Chromium is not provisioned: 34 of 36 pass, including both new ones (keyboard choice, focus after saving, axe and overflow at 1280/1100/768/390/320px). The two existing CV PDF journeys fail only on their "no external requests" assertion, because Chrome's PDF viewer loads chrome-extension:// files. The same assertion fails on the unmodified baseline in this browser. `./scripts/verify` has therefore not passed as a whole; the PDF journeys still need a run with Playwright Chromium.

Separate review: checked the rendered comparison at desktop and mobile widths. Fixed a duplicate status announcement and kept answers in columns at medium widths. No recruiter has tried this flow yet, so it does not show whether the examples help.

Layout revision (2026-12-27): the comparison follows the reading rules of the owner's "quiet utility" direction: answers are the largest text in a row, each question is a column label shown once, a missing answer is a dash with hidden text, and rows are divided by thin lines. Colours, type and controls remain Poster People. Match Score, sorting and invite/reject icons were left out of the second choice on purpose, so that the order stays neutral. The example applicants were also rewritten to cover different cases.

Owner walkthrough revision (2026-12-28): the owner walked the path once and reported that a fixed five forced weak choices, that no reason was saved, that the questions belong in the form, and that the record hid the answers. The separate post-submission page was removed. The questions stay optional because their effect on completing the form is unknown. Existing journeys were adapted to the three new fields in the keyboard order.

Second owner revision (2026-12-28): both choices stay. The second one is grouped by with/without answers and shows tags, the Match Score and filters. The owner asked for the score there, which reverses the earlier choice to hide it; a real before/after test should hide it, or the reason for a changed choice stays unclear. The look remains Poster People, as the quest asks.

Third owner revision (2026-12-28): the owner never required all three answers, so each question is optional on its own. One tag ("komplet odpowiedzi", "odpowiedzi: 2 z 3", "bez odpowiedzi") replaces the "z przykładem" and "3/3" tags, which repeated each other. Julia now answers two questions to show the partial case.

Applicant volume revision (2026-12-30): the offer now starts with 60 applications and reaches 61 once Anna applies. 61 is the median per posting in the course case (June 2026), with 36 scored 75 or more and 8 scored 90 or more. Applications arrive over nine calendar days from the offer's publication date, close to the case's median span of eight days. The share of applicants who answer (34 of 60) is an assumption, not case data. The filter's empty state is no longer reachable with the prepared data, so the browser journey no longer covers it.

Look revision (2026-12-30): the whole app uses the owner's "quiet utility" look from `src/app/quiet-utility.css`, because two looks side by side were confusing. It started with the candidate list, candidate record and comparison and now covers the menu, dialogs, employer pages, candidate area and public pages. Public pages keep their composition and larger headings; the illustration is shown in greys. The candidate list became rows with columns; data, order, filters, choices and decisions are unchanged. Look-pinning expectations in `tests/e2e/prototype.spec.ts` were updated; behavior checks were not changed. This replaces the earlier note that the look remains Poster People.

Sorting revision (2026-12-30): after walking the path on the case-sized list the owner missed sorting. Both choices now have "Sortuj" (submission date, Match Score); the second also sorts by the number of answers, inside each group. Submission date stays the default and returns after the first choice is saved. Sorting never changes a choice and does not assess the content of answers.
