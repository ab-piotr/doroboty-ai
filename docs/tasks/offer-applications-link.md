# Offer applications link and return to own offers

## Intent

Owner walkthrough of the published prototype as Karolina (2027-01-01): an own offer had no way to its applications, and "Wróć do ofert" on an own offer led to all public offers.

## Acceptance criteria

- [x] The own offer list, offer editor and own public offer link to the applications for that offer, with their count.
- [x] The linked candidate list shows one offer, can be widened to all candidates, and stays narrowed after opening a candidate and returning.
- [x] From an own public offer a recruiter returns to own offers. This depends on the company, so it works for every recruiter.
- [x] Candidates, visitors and recruiters viewing another company's offer still return to the public listing. A foreign offer id in the address reveals nothing.

## Design

Existing BackLink, PageTitle action and outline button; no new styles. The offer is a URL parameter, so browser history and reload work.

## Validation

Ran under Node 24 on 2027-01-01: formatting, lint, types, 32 unit tests, design kit check, baseline packet and static build pass. Browser journeys ran with the installed Google Chrome: 41 of 43 pass, including the three new ones in `tests/e2e/employer-offers.spec.ts` (both recruiters, candidate, foreign offer id, 1280/390/320px overflow and axe on the own public offer). The two CV PDF journeys fail only on their "no external requests" assertion in this browser, as before, so `./scripts/verify` has not passed as a whole.

Separate review: read the diff and checked the rendered offer list, narrowed candidate list and own public offer at 1280 and 390px.
