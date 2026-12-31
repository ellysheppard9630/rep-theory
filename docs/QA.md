# QA checklist

## Automated
Run `node --test tests/model.test.cjs`. Verify syntax with `node --check src/app.js` and `node --check src/model.js`.

## Browser acceptance (manual)
- Load index.html via localhost; verify four metrics and charts, no console errors.
- Filter each discipline, range and source. Select Personal with no personal data: zeros and empty states.
- Add each discipline, edit a result, search the training log, delete after confirming.
- Verify records change and demo markers remain intact.
- Refresh: verify workouts/theme persist.
- Toggle light and dark; check contrast, keyboard navigation, dialog focus, screen-reader chart descriptions.
- Export JSON, import it (duplicate IDs skipped); import invalid data (rejected); remove/restore demo; clear all.
- At 390px mobile, 768px tablet and desktop widths, check dashboard panels, navigation, table scrolling and forms.
- Deploy to a repository subpath, check all assets resolve and hash-link navigation works.
- Verify no user data is transmitted outside the browser.

Browser automation could not be executed in the creation environment because the installed Chromium launcher points to an unavailable binary. These browser checks remain to be completed; the domain tests and syntax checks were run separately.
