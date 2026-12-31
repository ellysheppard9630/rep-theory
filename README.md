# rep.theory — Your training, decoded.

[![Rep Theory CI](https://github.com/ellysheppard9630/rep-theory/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ellysheppard9630/rep-theory/actions/workflows/ci.yml)

**Lift heavy. Run far. Nerd out.**

Rep Theory is a personal fitness analytics project for hybrid athletes who train across CrossFit, weightlifting and running. Built as a portfolio project for Elly Sheppard, it explores how a unified training log and transparent analytics can make otherwise fragmented activity data easier to understand.

> **Demo notice:** All preloaded workouts are synthetic. They are not Elly's or any real person's training history. This is a local-first prototype, not a medical device, coaching service or production fitness platform.

**[Launch Rep Theory →](https://ellysheppard9630.github.io/rep-theory/)** — no account or installation required.

## Screenshots

Screenshots from the deployed application using fictional demo workouts. They do not represent anyone's actual training history.

### Training overview

![Rep Theory dashboard with workout count, duration, running distance, logged lifting volume and training charts](docs/screenshots/overview.jpg)

*See training activity across CrossFit, weightlifting and running, with interactive filters and discipline-specific metrics.*

### Personal records

![Rep Theory personal record cards for strength lifts, CrossFit benchmarks and running performance](docs/screenshots/records.jpg)

*Compare recorded bests by discipline, movement and compatible score type.*

### Dark mode

![Rep Theory overview showing the midnight navy dark theme and colored training charts](docs/screenshots/dark-mode.jpg)

*Switch between light and dark themes without losing your workout data or filter context.*

## Try it

Open `index.html` in a modern browser, or serve this folder:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000. No npm installation, build, account, API key or backend required. HTTPS hosting or localhost is recommended because file-URL browser storage behavior varies.

## What works

- **Overview:** Filter by discipline, source and time window; compare training time and session mix with responsive charts.
- **Training log:** Add, edit, delete and search sessions. Track date, name, duration, effort, optional notes and discipline-specific results.
- **Records:** Compare heaviest sets at matching rep counts; CrossFit benchmark time or rounds; and running pace or distance, by workout name.
- **Insights:** Deterministic comparisons of logged minutes, session distribution and consistency. No AI-generated claims.
- **Local data:** Explicit demo/personal labels, remove/restore demo, merge JSON backups, reset data.
- **Interface:** Performance-club identity with midnight navy, racing orange, electric blue and teal; responsive layout, persistent light/dark theme, keyboard focus styling and text alternatives for charts.

## Design decisions

| Decision | Why |
|---|---|
| Static HTML, CSS and JavaScript | Fast, portable GitHub Pages deployment; no runtime dependencies |
| Local storage | Easy to try with no account or external data transfer |
| Synthetic data | Safe public portfolio demo; clearly distinguish fictional records from personal entries |
| Transparent calculation logic | Auditable insights with known formulas and testable boundaries |
| Discipline-specific fields | Preserve useful differences rather than flattening every sport to one metric |

See [architecture](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md), and [product brief](docs/PRODUCT.md).

## Data and privacy

Workouts and theme are stored in the browser's localStorage for this origin. Data is not synced, transmitted, encrypted or backed up automatically. Clearing browser data may erase it. Export a JSON backup before switching devices or deleting data. Imported workouts merge by ID; existing IDs are retained. Demo workouts are generated relative to the date of initial use or restoration.

Logged lift volume is weight × reps for the single logged set, not a full-session tonnage estimate. Running pace is duration divided by miles. Benchmark results are only comparable when the workout versions and conditions match; this application does not validate movement standards. The demo is a product prototype, not personalized training advice.

## Run tests

Node.js 18+:

```bash
node --test tests/model.test.cjs
```

Tests cover synthetic data, date filters, aggregate calculations, weekly buckets, records and validation. See [manual QA checklist](docs/QA.md) for browser and deployment checks.

## Publish to GitHub Pages

1. Create a new repository named `rep-theory` on your GitHub account.
2. Extract the ZIP. Upload the **contents** of the `rep-theory` folder (not its parent) so that `index.html`, `src/` and `README.md` appear in the repository root. Commit to `main`.
3. In the repository settings, open **Pages** and select *Deploy from a branch*, branch `main`, folder `/ (root)`. Save when you're ready to publish publicly.
4. Once Pages finishes building, open the URL shown in Settings. The expected URL for Elly's account is `https://ellysheppard9630.github.io/rep-theory/`.
5. Add the live URL to the repository's About section, then pin the repository on the profile if desired.

Publishing is intentionally manual. The included workflow runs tests only; it does not deploy or publish anything.

## Author

Elly Sheppard · [GitHub](https://github.com/ellysheppard9630)

A personal portfolio project combining product thinking, data analytics and frontend engineering.
