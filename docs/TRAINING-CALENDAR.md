# Interactive training calendar and heatmap

## Product behavior

- Navigate months using Previous / Next or Today. Weeks start Monday.
- Calendar dots indicate all logged disciplines on a date, and the count includes multiple sessions on the same day.
- Select a calendar day or heatmap cell to inspect its workouts, results, minutes, effort, notes and source labels. A heatmap selection jumps the calendar to the selected month. Log directly on the selected date, edit or delete existing entries using the shared dialog.
- Discipline and source filters consistently affect the month, heatmap, daily detail and consistency metrics. Source labels distinguish synthetic demo workouts from personal entries.
- The heatmap shows the current calendar week and previous 11 weeks, through the user's local date. Future cells are omitted; days with no logged minutes are neutral. Select any visible day to inspect its entries.
- Color bands use total logged minutes: 0, positive but less than 30, 30 to under 60, 60 to under 90, and 90 or more. These are visualization bins, not exercise intensity, safety ratings or targets.
- Current streak counts consecutive unique logged dates ending today or yesterday; longest streak is all-time through today. This week counts unique logged dates Monday–today out of 7. Future-dated entries can appear in the monthly calendar but do not contribute to the heatmap or consistency metrics. Month sessions include all entries dated within the displayed month.
- Streaks and summaries describe the selected local logs, not fitness or recovery. Missing logs do not imply rest, and there is no recommendation to train every day.

## Architecture

The existing browser-local workout store remains the single source of truth. Pure functions in `src/model.js` group workouts by local date, calculate calendar cells, aggregate heatmap minutes, and calculate streaks. The calendar view in `src/app.js` renders those results and reuses the existing validated workout form and persistence path. No schema changes, dependencies or API calls are required. Styles use the existing light/dark palette.

## Validation

Run `node --test tests/model.test.cjs` for model tests; also run in a daylight-saving timezone such as America/Chicago to exercise local date arithmetic. The existing GitHub Actions workflow runs the model suite and `node --test tests/browser.test.cjs` with Playwright and Chromium.

Manual checks: select Calendar, inspect multiple disciplines and personal/demo filters, navigate across month/year boundaries, select a heatmap day, add/edit/delete an entry and verify counts and duration color change without a reload. Reload to confirm saved data. Try an empty log, a narrow viewport and dark mode. Confirm that existing overview, log, records and insights still work.
