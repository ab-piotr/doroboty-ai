# Fuller CVs for supporting applicants

## Intent

After the first publication (2027-01-01) the owner noticed that most candidates have a one-line CV. The recruiter's first choice relies on the application and CV, so one line gives too little to read. The owner asked for fuller CVs.

## Acceptance criteria

- [x] All 59 supporting applicants have a text CV with dated roles, education and skills.
- [x] CVs agree with each person's headline, summary, application answer and work example.
- [x] CVs do not repeat what the person did or achieved in the work example, because the comparison reveals those answers only after the first choice.
- [x] Names, answers, Match Scores, dates and order are unchanged. Employers are described, not named.
- [x] Anna's and Marek's CVs and PDFs are unchanged.

## Limits

Only `src/features/prototype/data/applicants.json` changes. Applications store a CV snapshot, so a browser that already opened the prototype keeps the short CVs until "Resetuj scenariusz". All content is synthetic.

## Validation

Ran under Node 24 on 2027-01-01: formatting, lint, types, 32 unit tests, design kit check, baseline packet and static build pass. Browser journeys ran with the installed Google Chrome, because the Playwright Chromium is not provisioned: 38 of 40 pass. The two CV PDF journeys fail only on their "no external requests" assertion, as before this change, so `./scripts/verify` has not passed as a whole.

A script compared each CV with the same person's work example for shared three-word phrases and numbers; two generic phrases were reworded. A separate pass over the rendered candidate record and comparison at 1280 and 390px found no horizontal overflow.
