# Automated browser regression tests

## Scope

The browser suite uses Playwright Chromium and Node's built-in test runner.
It serves the static application locally under /rep-theory/ to emulate the GitHub Pages repository subpath. Every test uses a fresh browser context. Test inputs are synthetic; no accounts, credentials, real athlete data or external APIs are needed.

| Scenario | Coverage |
| --- | --- |
| Default demo | Loads the dashboard, checks four metrics, verifies demo labeling and personal-data empty state |
| Analytics | Discipline, date and data-source filters; expected sessions, mileage and lift-volume totals |
| Workout CRUD | Add all three disciplines, edit, search, reload, inspect records, cancel and confirm deletion |
| Theme and mobile | Dark/light persistence, 390px navigation, source labels and editing demo records without relabeling |

## Run locally (Node.js 24)

From the repository root:

```sh
npm install --no-save --package-lock=false --ignore-scripts playwright@1.62.1
npx --no-install playwright install chromium
node --test tests/model.test.cjs
node --test tests/browser.test.cjs
```

On Linux, if browser system libraries are missing, use
`npx --no-install playwright install --with-deps chromium`.
The install is only a development/test dependency, not a runtime requirement for the static app.
Do not commit node_modules.

## CI quality gate

The existing Rep Theory CI job, **Fitness Analytics Tests**, runs both Node model tests and Chromium browser tests. The job name and ID are preserved so the existing required branch check need not be renamed. A failing step fails the job; GitHub branch rules enforce this only when configured and active.

## Validation and limitations

The test suite is not a complete accessibility, cross-browser, security, or visual regression audit. Continue using the checklist in QA.md for manual checks, JSON import/export, accessibility and deployment review. Browser execution must be confirmed by a successful GitHub Actions run or a local run with installed Chromium before closing the regression-testing issue.
