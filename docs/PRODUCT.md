# Product brief

## Problem
Hybrid athletes may log training in separate notebooks, trackers or running apps. The useful questions are often about the distribution of activities, consistency and comparable personal bests, not just an isolated workout.

## User
Recreational athletes combining CrossFit, strength training and running who want a low-friction way to explore their own logged activity, without assuming a particular training goal.

## Job to be done
When I finish a session, help me record the relevant result quickly and later understand what I have logged across disciplines.

## Scope
The prototype supports logging and editing individual results; a separate record for every multi-set or multi-movement result is not an official session model. It offers descriptive analysis and explicitly differentiated synthetic data. It does not prescribe workouts, estimate medical outcomes, provide coaching or create personalized recovery guidance.

## Acceptance criteria
1. User can log each discipline using relevant fields, then edit and delete entries.
2. Data source and date filters consistently update overview metrics and charts.
3. All-time records compare compatible result types at a minimum; workout names and rep counts differentiate records.
4. Demo and personal entries are marked, filterable and separately removable.
5. Refresh preserves workouts and theme when browser storage is available.
6. Export and import allow backup with validated records and ID deduplication.
7. User can navigate locally without a backend and deploy from a GitHub Pages repository root.
