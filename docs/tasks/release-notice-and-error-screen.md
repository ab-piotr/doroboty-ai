# Release notice, error screen and post-release checklist

## Intent

The readiness audit of 2026-12-30 (`docs/production-readiness.html`) found three gaps before the public course deployment. The owner approved fixing them.

## Acceptance criteria

- [x] Every screen, public and workspace, says that this is a course prototype with fictional offers and people.
- [x] An unexpected render error shows an explanation, reload and a way to scenario settings instead of a blank page. Saved data stays.
- [x] A short checklist describes what to check after publishing and when to withdraw the version.

## Design

Route family: shell. The notice is a host extension in the quiet utility look: hairline, light surface, 12px text. It is an `aside`, not a `status`, because it is permanent. In the workspace it sits in the content column, because the sidebar is fixed. The error screen reuses `prototype-section` and Button.

## Limits

Errors are not recorded or sent anywhere. Monitoring belongs to the later analytics quest.

## Validation

Ran under Node 24 on 2026-12-30: lint, types, 32 unit tests, design kit check, baseline packet and static build pass. Browser journeys ran with the installed Google Chrome, because the Playwright Chromium is not provisioned: 38 of 40 pass, including the four new ones (notice at 1280/390/320px without overlap or overflow, axe, and the error screen with saved data intact). The two CV PDF journeys fail only on their "no external requests" assertion, as on the unmodified baseline in this browser. The generated `docs/production-readiness.html` is excluded from formatting. Because of the two PDF journeys, `./scripts/verify` has not passed as a whole.

Separate review: checked the rendered home page, candidate list (desktop and mobile) and error screen.
