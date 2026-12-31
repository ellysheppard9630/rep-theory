# Rep Theory — architecture

## Runtime

```mermaid
flowchart TD
  U[Browser user] --> V[HTML and CSS interface]
  V --> A[App controller: src/app.js]
  A --> M[Pure domain model: src/model.js]
  M --> D[Validation, aggregation, records, synthetic seed]
  A <--> L[(Browser localStorage)]
  A <--> J[JSON export and validated merge import]
  M --> T[Node unit tests]
```

GitHub Pages serves the static assets. There is no server-side application or third-party analytics, SDK, network request, database, authentication or AI provider. Relative asset paths and hash navigation support hosting beneath a repository subpath.

## Responsibilities

- `index.html`: landmarks, navigation, app content region, dialogs and accessible forms.
- `src/styles.css`: theme tokens, responsive layout, data visualization styles, focus states and reduced motion rules.
- `src/model.js`: synthetic fixtures, validation, date filtering, calculations and records. Exports the same functions to Node and the browser.
- `src/app.js`: UI render, events, storage, theme, filters, form handling, JSON import/export.
- `tests/model.test.cjs`: deterministic model regression tests.
- `.github/workflows/test.yml`: CI checks, no deployment.

## Data contract

Each session is a record with a unique ID and local calendar date (YYYY-MM-DD).

| Field | Type | Meaning |
|---|---|---|
| id | string | stable identity, used for edit/delete and imported deduplication |
| date | string | local date |
| type | enum | CrossFit, Weightlifting, Running |
| name | string | workout / movement label, maximum 80 characters |
| duration | number | logged session minutes |
| effort | integer | self-reported 1–10 |
| weight, reps | number, integer | single logged set, pounds and reps; zero otherwise |
| distance | number | running miles; zero otherwise |
| score | string | optional CrossFit m:ss completion time |
| rounds | integer | optional CrossFit completed rounds |
| notes | string | optional, max 600 characters |
| demo | boolean | true for synthetic entries |

Storage keys: `rep-theory.v1.workouts`, `rep-theory.v1.theme`. Export envelope: `{ "schemaVersion": 1, "workouts": [...] }`.

## Metric contracts

- Sessions: count of records in date/source/discipline filter.
- Training time: sum of logged minutes, displayed as hours in KPI.
- Distance: sum of running miles.
- Logged lift volume: sum of weight × reps; not full-session tonnage.
- Weekly chart: rolling seven-day calendar buckets ending today, partitioning the selected date window.
- Mix: count of each discipline divided by count of filtered sessions, rounded for display.
- Personal records (all history): greatest load by movement name (case-insensitive) and rep count; shortest benchmark time or greatest rounds by name; maximum distance or fastest calculated pace by run name. Ties keep the first encountered record.
- Insights: recent-half vs early-half logged time change, highest session share, unique dates and mean effort. A zero comparison denominator yields an unavailable percentage.

## Security and limitations

User-supplied display strings are HTML-escaped; form and import inputs run through validation. Imports are limited to 5 MB and 10,000 records and merge by ID rather than overwriting existing records. Data is local and not encrypted; users control backups. There is no identity, synchronization or server authorization. CrossFit scoring standards are not encoded; only identical workout names and score types are grouped. Date ranges use the local device date. No medical or exercise-prescription logic.

## Future boundaries

Introduce a repository interface before adding sync; add versioned data migration before schema changes. Replace the simple set result model with session / movement / set entities to support multi-set strength workouts. Add provider adapters for permissioned activity imports. Keep any future AI explanation layer separate from numerical calculation and require evidence-grounded output.
