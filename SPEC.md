# Fitness webapp — spec

Personal, single-user Flask app with a SQLite-backed database and trend
charts, built incrementally, one vertical slice at a time.

## Pages

- `/fitness` — conditioning (VO2max, resting HR, HRV), weight (with a
  marker for the creatine start date), sleep
  shortfall (sleep minus sleep need, per night), ACWR status flag.
- `/running` — pace for base-HR runs only, plus
  metres per heartbeat (speed ÷ average HR) for all runs, and weekly
  distance. No aerobic
  decoupling chart: one was built (efficiency, speed ÷ HR, in km 2–3
  vs. km 4–5 of each base-HR run, from a `laps` table) and removed on
  2026-10-26, with the `laps` table and its sync, because it was hard
  to read at a glance. No duration chart: every
  run so far is ~5 km, so duration only repeats pace, and pace stays
  comparable if the distance changes. No average-HR chart: runs are
  paced to keep max HR under 150, so average HR (131–137 so far) is set
  by pacing, warm-up and heat, not fitness — fitness shows up as pace.
- `/strength` — per-exercise trend charts only, one session group per
  page. An earlier first-vs-latest bar chart (heaviest set per key
  exercise, with gain labels) was removed on 2026-10-26: the trend
  charts are what gets watched, and the variants tried — side-by-side,
  stacked, one chart per group, a bar next to or inside each trend —
  either repeated the trends or forced a 0-based axis that flattened
  them.
  Per session group (S1, S2, S3, S4; built S1 first as a
  slice, then the rest): one small chart per exercise in that group, x = session date,
  a line for the average weight across that exercise's sets in the
  session and a shaded band from the lightest to the heaviest set (the
  band's top is the heaviest set). The subtitle gives the PR: the
  heaviest set and how long ago it was first reached (`findRecordPoint`;
  none if no session beat the first one). It replaced (2026-10-29) a
  dashed line across the chart at the last session's heaviest set.
  A PR set in the group's latest session gets a trophy in front, until
  the group's next session: "🏆 PR 97.5 kg · 6 days ago"
  (2026-11-20).
  The line is in the accent colour and the band in the raw-data grey at
  40% opacity (see the colour theme in `charts.js`), the same for every
  group; chosen 2026-11-08 over a light accent-blue band and a light
  orange one (orange is a status colour). The line is drawn like
  VO2max (3 px filled dots on a 1.5 px line, 2026-11-08) instead of
  ECharts' default hollow rings, the last ones in the app; chosen over
  no markers, which hide sessions where the average stays flat. The per-group colours
  (`SESSION_COLORS`) were dropped with the move to ECharts (2026-11-08),
  after comparing group-coloured lines and bands on the real charts. One chart per exercise, not one chart
  per group with a line per exercise: on one kg axis the small lifts
  (kickback 7.5 → 12.5) flatten next to squat (65 → 90), and the
  average shows progress the heaviest set misses (kickback's heaviest
  set sat at 10 kg for four sessions while its average rose 8.8 →
  11.2). Weights are added kg (bodyweight = 0); the band's bottom is
  mostly warm-up sets. Garmin sends bodyweight sets as −1 g (stored as
  −0.0 kg after rounding), counted as 0. The exercises are found
  automatically, not from a list: one chart per distinct Garmin
  exercise `name` in the group, labelled from that name
  (`EZ_BAR_PREACHER_CURL` → "Ez bar preacher curl"), in the order the
  exercises first appear in the group's sessions — no alias map, no
  fallback category, no special cases.

  Exercise names are kept clean **at the source**, not with rules in the
  code: the inconsistencies (37 sets in 7 sessions, 2026-08-07 to
  2026-09-19) were all on sets not linked to a workout step
  (`wktStepIndex` null) — linked sets take the name from the workout —
  and were fixed by editing them in Garmin Connect on 2026-10-24
  (bodyweight variants `PULL_UP` with no name, `SUSPENDED_DIP`, `CRUNCH`
  with no name → their `WEIGHTED_*` names). A weighted exercise can be
  entered without weight, so a bodyweight set is the weighted exercise
  at 0 kg. S3's calf raise was done standing by mistake until 2026-10-09
  and seated from 2026-10-17; the workout step said seated, so the
  standing sessions were renamed `WEIGHTED_STANDING_CALF_RAISE` in Garmin
  (2026-10-29) rather than deleted, and the two show as separate charts.
  Since then each exercise is under one name: S1, S2 and S4 have 6
  exercises, S3 has 7. If a new odd name
  appears (most likely on a set added outside the workout's steps), fix
  it in Garmin; the next sync picks up the edit (see "Activity sync by
  ID" under "Refresh behavior").

  One session group per page, chosen with a row of tabs (links, one per
  group), so the workout you're about to do is found without scrolling
  past the others (25 charts, ~1,400 px per group on a phone). Chosen
  on 2026-11-07 over jump links to anchors on one long page and
  collapsible `<details>` groups with only one open, after trying all
  three in a demo on laptop and phone. With no group chosen, the page
  shows the latest session's group. Chosen 2026-11-07 over guessing the
  next one due from the rotation (sessions mostly follow label order,
  2–4 days apart, but the order has broken before), alone or with the
  latest group on a day a session was done, and over always the first
  group; the tabs reach any other group in one tap.
  A tab links to `/strength?group=<session_label>`,
  the label as-is (`url_for` writes `?group=S2+Chest`); a missing or unknown `group`
  gets the default. Chosen 2026-11-07 over a slug (`?group=s2-chest`,
  which needs a conversion each way for looks only) and a path segment
  (`/strength/<group>`, a second route; no other page has one).
  Each tab shows when its group was last done, on a small grey second
  line under the label ("11 days ago"), so the group due next is seen
  without opening every tab (2026-11-20).

All three pages show full history only — no date range picker.

## Out of scope

- Diet / nutrition — no `estimate_nutrition.py` equivalent, no diet report.
- Weather data — except the per-run weather on `runs` (temperature,
  feels-like, humidity) for the EF tooltip; no daily weather is fetched.
- Non-running / non-strength activities (hiking, swimming, rucking,
  etc.) — never stored.
- Strength activities without a `workoutId` (free sessions Garmin names
  just "Strength", 3 so far, two of them 1–2 accidental sets) — silently
  skipped, not an error.
- Chart zoom/pan — tap/hover tooltips only.
- Database migrations / ORM — `fitness/schema.sql` is a one-time,
  idempotent initializer; schema changes are hand-edited directly in that
  file.

## Tech stack

- Backend: Flask, server-rendered Jinja2 templates, minimal vanilla JS.
- Charts: Apache ECharts 6.0.0 via CDN (`echarts.min.js`, the full
  build), tap/hover tooltips only, no zoom/pan. Date axes use ECharts'
  `time` axis, so sparse series are spaced by real dates, not evenly.
  Moved from Chart.js on 2026-11-08 for its touch behaviour: Chart.js
  opens a tooltip on `touchstart`, so a scroll that starts on a chart
  opened one, and with no `mouseout` on a touch screen it stayed open
  until a tap in an empty spot. ECharts places it better, but with its
  default trigger it too opened a tooltip on a scroll once the charts
  filled a phone's width (see `buildChartOption`'s `triggerOn`). Costs: a bigger download (~1.1 MB
  minified, ~360 KB gzipped, vs ~200 KB for Chart.js) and a rewrite of
  every chart. Tried page by page (strength, running, then fitness one
  chart at a time) with ECharts' defaults first, then adjusting only
  what didn't work.
- Storage: SQLite (`data/fitness.db`, gitignored),
  accessed via raw SQL (stdlib `sqlite3`) — no ORM.
- Calculations: pandas (added 2026-11-13, starting with the weight
  trend), chosen over the standard library alone because more
  time-series work is planned; with numpy it costs ~60–70 MB on the Pi
  image. Fits use `statistics.linear_regression` (reads more simply than
  `np.polyfit`). Queries still return `{x, y}` lists for the templates.
- Styling: bare-bones HTML/CSS, in `fitness/static/style.css`.

## Data source

Garmin Connect, via the `garminconnect` Python library, with its own
authenticated session and token cache (own token path, not
`~/.garminconnect`).

## Refresh behavior

- A Sync button (`Sync`, styled like the nav links but in the accent
  blue; greyed out while syncing; 2026-11-08, replacing an outlined
  `↻ Sync` whose label wrapped onto two lines on a phone and whose size
  didn't match the links; on phones, ≤ 600 px, an inline SVG
  two-arrow icon (Feather `refresh-cw`) instead, spinning while
  syncing; 2026-11-21) at the right end of the nav
  (in `base.html`, so on every page) runs the same `fitness.sync.main()` as the CLI, which still
  works. Added 2026-10-26.
  - It is a `<form method="post">` to `/sync` (POST, not a GET link: a
    sync writes data, and a GET could be prefetched, reopened from
    history or re-run by a reload). A hidden `next` field carries
    `request.path`; after the sync the route redirects there, or to `/`
    if `next` isn't a local path (open-redirect guard,
    `is_local_path` in `app.py`).
  - The request blocks until the sync is done. `static/sync.js`
    (loaded at the end of `base.html`) disables (greys out) the button on
    submit, so a second click can't start a second Garmin
    login and fetch.
  - No message on the page. A successful sync just reloads the page; a
    failed one isn't caught, so Flask shows its 500 page (traceback in
    the terminal), like the CLI raising. Chosen on 2026-10-26 over flash
    messages (a bar, then a toast, were built or mocked up) as not worth
    the code: no `flash`, no `secret_key`. Per-table counts stay in the
    terminal output (`print` in `sync/`).
- Auto-sync on page load (decided 2026-11-30). The page loads with the
  stored data; if the last sync is over 1 hour old, `sync.js` POSTs to
  `/sync` in the background and reloads the page when it's done. The
  button shows the same syncing state as a manual sync.
  - Last sync time: a one-row `sync_status(last_synced_at)` table,
    written by `main()` in its single commit, so only successful syncs
    (button, auto or CLI) count.
  - On failure: no reload; `sync.js` sets a `localStorage` flag that
    stops auto-sync on that device and marks the Sync button as failed
    (text or icon in the login-error red `#c0392b`, `title` and
    `aria-label` "Auto-sync failed").
    A manual Sync clears the flag (and shows the 500 page if it fails
    again). Avoids repeated failed Garmin logins.
- On failure the last-good data stays: `main()` commits once at the end,
  so a failed sync writes nothing.
- Activity sync by ID (`runs`, `strength_sessions`, `strength_sets`;
  decided 2026-11-17, replacing the date-window refresh). Edits made in
  Garmin Connect after a sync (a set's weight or reps, an activity's
  name) were never picked up: activities were read only from the day of
  the latest stored one, and inserted if not already stored. Garmin has
  no "changed since" query: the activity list is filtered by activity
  date, not edit date, and the only edit timestamp
  (`metadataDTO.lastUpdateDate`) is in the per-activity detail, one
  request per activity. So every sync:
  - Reads the whole activity list from `FIRST_DATA_DATE` (104
    activities in 3.1 s on 2026-11-17), so edits, late uploads (an
    activity dated before the latest stored one) and deletions are seen
    at any age. Chosen over a recent window (e.g. 60 days), which would
    miss edits to older sessions for good.
  - Compares it with the DB by `activity_id`: new → insert; stored but
    any stored field differs → update; identical → nothing; stored but
    not in Garmin's list → delete (sets cascade).
  - Deletion guard: if the list has no activities of that table's type,
    deletions are skipped for that table (an empty read from an API
    glitch would otherwise empty it). Chosen over no guard and over
    skipping when more than a few rows would go: every row is restored
    by the next good sync, so a cut-short list costs little.
  - Strength sets are fetched only for new and changed sessions (any
    stored column, `exercise_summary` included); a changed session's
    sets are deleted and re-inserted. Weather is fetched only for new
    runs.
  - Edit detection for sets: the list's `summarizedExerciseSets` (per
    exercise: `reps`, `sets`, `volume` = Σ weight × reps in g,
    `maxWeight`, …) is stored as JSON text in
    `strength_sessions.exercise_summary` and compared on each sync.
    Tested 2026-11-17 on the 2026-11-16 session: fixing a 453.5 kg bench
    set changed bench `volume` and `maxWeight`, adding a rep changed
    `reps`, `volume` and `totalReps`, each within a minute, always equal
    to the sets endpoint's totals; saving the edit also trimmed
    `startTimeLocal`'s seconds (17:36:24 → 17:36:00), and a rename showed
    in `activityName`. Chosen over two total columns (miss reps moved
    between exercises) and over rebuilding the summary from stored sets
    (no new column; matched Garmin's on all 35 sessions) to compare
    with Garmin's own record rather than a calculation. Missed: an edit
    that leaves every exercise's reps, sets, volume and max weight
    unchanged (e.g. swapping the weights of two sets with equal reps).
- Open decision, deferred until the app is finalized: whether DB setup
  stays a separate `init_db` command or becomes automatic (e.g. a shared
  `ensure_schema()` called by both the sync CLI and the app). Note that
  idempotent `CREATE TABLE IF NOT EXISTS` never alters an existing table
  either way. No table holds hand-entered data (the planned
  `workout_sessions` lookup was dropped, see the strength page), so a
  rebuild of `fitness.db` loses nothing a sync can't restore.
- Open decision, deferred: whether to show "current status" summaries
  (e.g. the latest ACWR status and ratio as a text flag above the chart).
  Tried and removed for now; the data is already in `training_load`.

## Deployment

Set up 2026-10-27: a Docker container on the home
Raspberry Pi 4 (`aarch64`), served at `fitness.oplab.uk` through the
existing remotely managed Cloudflare Tunnel (`cloudflared` as a systemd
service on the host).

- Login: a Flask login page with a session cookie (2026-11-20,
  replacing HTTP basic auth), checked in a `before_request` hook
  against credentials from `.env`. One shared pair, `APP_USER` /
  `APP_PASSWORD` (chosen over a separate guest pair, 2026-10-27); the
  form asks for both.
  Session: permanent, 30-day sliding lifetime (renewed on every
  request), signed with `SECRET_KEY` from `.env`. To revoke a guest,
  change the password and `SECRET_KEY` (logs everyone out).
  Logout: a POST form in the nav after Sync, styled like it, posting to
  `/logout`, which clears the session. The button says "Log out" on
  laptops and is an inline SVG door-arrow icon on phones (≤ 600 px,
  `aria-label` "Log out"; 2026-11-21), so the nav
  fits one row on a 320 px phone.
  CSRF: `SESSION_COOKIE_SAMESITE = "Lax"`, no tokens.
  Not logged in: every request except `/login` and static files
  redirects to `/login`; a successful login redirects to the Fitness
  page, a failed one shows the form again with "Wrong username or
  password" (status 401). `login.html` is standalone (not extending
  `base.html`): shares the `<head>` tags via `head.html`, no nav, no scripts.
  Centred form (max 320 px): blue "Fitness" heading, labels above
  fields, full-width filled accent-blue "Log in" button, error in red
  above it.
  `app.py` refuses to start if `APP_USER`, `APP_PASSWORD` or
  `SECRET_KEY` is unset.
- Persistent state: `fitness.db` and `.token/` move into a gitignored
  `data/` folder at the project root, on the laptop and in the
  container alike; on the Pi, compose mounts the clone's own `./data`
  (create it as `pi` before the first `up`, or Docker creates it
  root-owned and user 1000 can't write). Chosen on 2026-10-27 over
  mounting the file and token dir at their old paths (a single-file
  SQLite mount leaves the journal outside the mount) and a `DATA_DIR`
  setting (one more knob); `./data` chosen over `/mnt/ssd/fitness`
  (same layout as the laptop, no dependency on the SSD being mounted).
- DB setup: the container's start command runs `python -m
  fitness.init_db` before gunicorn on every start (idempotent), so the
  Pi needs no manual step. Chosen on 2026-10-27 over a manual `init_db`
  on the Pi and an `ensure_schema()` in app/sync code; the laptop
  keeps the manual command, and the open decision in "Refresh
  behavior" stays open for it.
- Server: gunicorn, one process with `--threads 4` (gthread), so pages
  keep loading during a sync and the blocking `/sync` request isn't
  killed by the worker timeout (a sync takes a few seconds). Two
  overlapping syncs can fail with "database is locked"; accepted, as a
  failed sync writes nothing. `--no-control-socket`: gunicorn 26's
  control socket isn't used, and user 1000 has no home dir to put it in. Chosen on 2026-10-27 over one plain
  worker with a long timeout and multiple worker processes.
- Delivery: `~/Fitness-webapp` on the Pi is a clone of the public GitHub repo,
  with `Dockerfile` and `docker-compose.yml` in the repo; deploy with
  `git pull && docker compose up -d --build` (native ARM build on the
  Pi). Chosen on 2026-10-27 over building/pushing an image to a
  registry by hand or from GitHub Actions.
- Schema changes on the Pi: rebuild the DB (`CREATE TABLE IF NOT
  EXISTS` never alters a table). After the `git pull`:
  `docker compose down`, `rm -f data/fitness.db*` (DB and any
  journal), `docker compose up -d --build` (its start command runs
  `init_db`, creating the new schema), then a full sync with
  `docker compose exec fitness python -m fitness.sync` (prints the
  per-table counts; a full sync from `FIRST_DATA_DATE` takes longer
  than a normal one and could outlast Cloudflare's ~100 s response
  limit if run from the Sync button). First used for
  `exercise_summary` (activity sync by ID, 2026-11-17).
- Container: port 5000 published on `127.0.0.1` only (reached via the
  tunnel); `/etc/localtime` mounted read-only, since sync uses
  `date.today()` and the container would otherwise run on UTC.

## Installable app (PWA)

Decided 2026-11-20.

- No service worker: installable only, no offline viewing.
- Manifest `static/manifest.webmanifest`: `name` and `short_name`
  "Fitness", `start_url` `/`, `display` `standalone`, `theme_color` and
  `background_color` `#ffffff`. Served as a static file, so it needs no
  login.
- Icon: a white bold "F" (three rectangles) on the accent blue
  `#0072B2`. PNGs in `static/`: 192, 512 (also listed as the maskable
  icon: the F fits the centre safe zone), 180 `apple-touch-icon`, 32
  favicon. Generated
  once by a throwaway script; only the PNGs are committed.
- `head.html`, included in the `<head>` of `base.html` and `login.html`: charset, viewport, `style.css`, manifest link, favicon (32 and
  192), `apple-touch-icon`, `apple-mobile-web-app-title` "Fitness",
  `apple-mobile-web-app-status-bar-style` `default`, `theme-color`
  `#ffffff`.

## Database schema

11 tables, SQLite, defined in `schema.sql`. Foreign keys are declared and
enforced (`PRAGMA foreign_keys = ON`, which must be re-issued on every
connection — SQLite doesn't persist it in the database file). No indexes
beyond primary keys.

Start date: every table's first sync (empty table) starts at
`FIRST_DATA_DATE` in `config.py`, currently `2026-06-28` — the first day
of real watch data. Garmin also holds one stray day, `2026-05-08` (a
rucking activity plus that day's wellness summary, recorded by the same
watch, most likely with a wrong clock before first sync), which would
otherwise show up as a bogus early point on every chart. Changing the
date only affects empty tables; delete `fitness.db`, re-run `init_db`
and `sync` to apply it to existing data.

`ON DELETE CASCADE` is used on the parent → child relationship
`strength_sets` → `strength_sessions`, where sets are meaningless
without their session.

### Fitness page (7 tables)

Shared refresh policy (all seven daily tables, via `find_daily_start_date` in
`sync/fitness.py`): `start` = the latest `calendar_date` whose value column is
not null, or `FIRST_DATA_DATE` if there is none; `end = today`; rows are
stored keyed on `calendar_date` (existing days overwritten). The start day is re-fetched (inclusive overlap — the
last known day may still be partial).

Why "latest day with a value" rather than `MAX(calendar_date)`: dense
tables store a row for every day, with nulls where Garmin has no data
yet. Using `MAX(calendar_date)`, null rows written before the watch had
synced would push the high-water mark past those days and they'd never
be re-fetched. For sparse tables (value NOT NULL) the two are identical,
so one rule covers both. Cost: trailing null days are re-fetched on
every sync — normally zero or one day.

Value column per table: `vo2max_precise_value`, `resting_hr_bpm`,
`hrv_value`, `weight_kg`, `sleep_duration_minutes` (`sleep_need_minutes`
is always present, so it can't signal missing data), `acwr_status`
(not `acwr_ratio`: Garmin sometimes reports a status without a ratio),
`active_kcal` (`resting_kcal` is NOT NULL, so it can't signal missing
data — same reasoning as `sleep`).

Dense tables: `hrv`'s API omits days without data, so the sync fills them
in itself (`list_days_in_range` in `sync/fitness.py`); `training_load`'s API already
returns every day. Nulls render as gaps in the line charts.

Rolling averages: resting HR, HRV and weight are charted as daily dots
(no connecting line; 6 px, Chart.js's size, rather than ECharts' 10 px
default) plus a 7-day rolling-average line (`buildDailyAverageOption`
in `fitness.js`). The average is computed in Python
(`queries.fitness.calc_7day_rolling_mean`, pandas `rolling("7D")`): for each stored
day, the mean of the non-null values in the 7 calendar days ending on it
(fewer values on sparse stretches, e.g. weight on days without a
weigh-in). 7 days matches Garmin's own 7-day HRV and resting-HR averages
and cuts the day-to-day jump by 70–85% (weight 0.44 → 0.14 kg, resting
HR 1.89 → 0.28 bpm, HRV 5.56 → 0.94 ms).

Weight trend (2026-11-13; `queries.fitness.calc_weight_change_per_month`,
`formatWeightTrend` in `fitness.js`): the weight subtitle
also gives the rate of change in kg/month, the least-squares slope over
the weigh-ins in the 30 calendar days ending on the latest weigh-in, for
judging the calorie balance (the rolling average shows the shape but not
a rate). Over 7 days the slope was too noisy to use (−0.77 ± 0.72
kg/week at 95%, vs. −0.10 ± 0.08 over 30 days). Calendar days rather
than the last 30 weigh-ins (tried first): a count stretches back over
gaps and lags — on 2026-10-15 it still gave −0.85 kg/month from 44 days
reaching into August, while the last 30 days gave the current −0.43 —
whereas a gap only makes the calendar window noisier (16 points,
±0.98 on 2026-09-30), which is visible rather than misleading. Ending on
the latest weigh-in, not today, as the rolling average does; the
subtitle's "N days ago" already shows when it's old. Number only, no
fitted line: on the full-history axis (74.7–81.0 kg) the line was nearly
flat, and a separate zoomed chart of the last month with the line was
tried and rejected as one chart too many. Computed in Python, like the rolling average, and passed
to the chart as a data attribute; the JS only formats it. Subtitle:
`75.3 kg · 6 days ago · −0.4 kg/month` (the rate appended as one more
` · ` part, no "trend" word or window note). One decimal, like the
weight: the 95% range is about ±0.3 kg/month, so a second decimal would
be noise. A month is 30 days (slope per day × 30), in whole days like
the 7-day average; 30.44 changes the shown value only at rounding edges.
Signed both ways (`-0.4` / `+0.4 kg/month`, plain hyphen as elsewhere):
for a rate the direction is the point, so a gain gets an explicit "+".

| Table | Columns | Shape | Fetch |
|---|---|---|---|
| `vo2max` | `calendar_date` (PK), `vo2max_precise_value` (NOT NULL) | Sparse — only days Garmin computed a value | `get_max_metrics_range` (whole range in one request; list of entries, value at `generic.vo2MaxPreciseValue`, entries with null `generic` or value skipped). The API has no rating (Poor…Superior) field (`maxMetCategory` is 0, not a rating), so the page shades the Cooper Institute bands Garmin uses, for men aged 30–39 (`VO2MAX_BANDS` in `fitness.js`: Fair 40.5, Good 44, Excellent 48.3, Superior 54; the same cut-offs as Garmin's manuals); switch to the 40–49 row at age 40. Bands in Garmin's gauge colours (2026-11-08, chosen over the earlier red/orange/yellow/green/blue by comparing both): Poor red, Fair orange, Good green, Excellent blue, Superior purple — as Okabe–Ito shades since the colour theme (see `charts.js`). The green highlight on EXCELLENT points was dropped (2026-11-08) as not needed: the band shows it. Drawn as 3 px filled dots on a 1.5 px line instead of ECharts' default hollow rings on a 2 px line (2026-11-08): the rings looked cartoonish, especially on a phone. Unlike ACWR the dots are kept, because the data is sparse and they show which days have a measurement |
| `resting_hr` | `calendar_date` (PK), `resting_hr_bpm` (NOT NULL) | Sparse — days without a reading are absent | `get_rhr_daily` (list of `{calendarDate, value}`; value is a float, rounded to int). The library documents a ~1-year limit per request, so the range is fetched in ≤365-day windows (`split_date_windows` in `sync/fitness.py`) — one request today; more only once a bootstrap spans over a year |
| `hrv` | `calendar_date` (PK), `hrv_value`, `hrv_status`, `baseline_low_upper`, `baseline_balanced_low`, `baseline_balanced_upper` (all nullable) | Dense — one row per day in range; null if no overnight reading | `get_hrv_data_range` → `hrvSummaries[i].lastNightAvg` (ms); missing days filled with null. The API rejects ranges over 366 days (400 error), so fetched in ≤365-day windows. Same response: `status` → `hrv_status` (`BALANCED`, `UNBALANCED`, `LOW`; Garmin's `NONE` while calibrating, the first 18 days, is stored as null, as for `training_load`), and `baseline.lowUpper` / `balancedLow` / `balancedUpper` → the three `baseline_*` columns (null while calibrating). Status is stored, not computed: the rule it follows (7-day average inside `balancedLow`–`balancedUpper`, edges included = BALANCED; outside = UNBALANCED; below `lowUpper` = LOW) matched all 99 days with a baseline but is inferred, not documented, LOW has never occurred, and recent days sit within 1 ms of the edge, where our own 7-day average (≤ 1.1 ms off Garmin's) could flip it. `weeklyAvg` and `baseline.markerValue` (Garmin's gauge position) are not stored. Page: the HRV chart draws the balanced range (green) and the strip down to `lowUpper` (yellow, dashed LOW limit) behind the dots and 7-day line, as stacked areas (`buildHrvBaselineSeries` in `fitness.js`, from `queries.fitness.load_hrv_baseline` via `data-baseline`; ECharts has no fill between two lines); no legend (ECharts' default); 6 px filled dots on the 7-day line mark days whose Garmin status isn't BALANCED (UNBALANCED orange, LOW red; 3 so far: 2026-10-17, -20, -21; `buildHrvStatusSeries`), so status is read from the line, never from single dots. They replaced 14 px hollow rings (2026-11-08), which on a phone merged into one blob on the consecutive days 10-20 and 10-21; same size as ACWR's HIGH dots, so a coloured dot on a line means a status day on both charts. Compared against smaller rings, rings smaller on phones only, an orange segment of the 7-day line, and no markers; the tooltip names Garmin's status for the day. Since status follows the 7-day average, a single night outside the band (e.g. 93 ms on 2026-09-14, average 82 inside 67–83) is still BALANCED. Added 2026-10-23 (DB rebuilt; strength tables still empty) |
| `weight` | `calendar_date` (PK), `weight_kg` (NOT NULL) | Sparse — weigh-in days only; the chart line connects weigh-ins | `get_weight_snapshot` → `dateWeightList` (whole range in one request, no limit observed). `weight` is in grams → kg (2 dp). `sourceType == "USER_SETTING"` entries (the weight from Garmin profile settings, not a weigh-in) are skipped. Several weigh-ins on one day → latest by `timestampGMT`. Page: dots plus 7-day line, with the creatine marker (`WEIGHT_MARKERS`) as an ECharts `markLine`, its label running along the line inside the plot (`insideEndTop`) and no end symbols; chosen 2026-11-08 over a larger top margin, a horizontal label drawn with `graphic` and no label, since the default label sat on the subtitle |
| `sleep` | `calendar_date` (PK), `sleep_duration_minutes` (nullable), `sleep_need_minutes` (NOT NULL) | Sparse — recorded nights only (a missed night has no entry at all, so there's no need value to store; the chart shows no bar for it). Duration stays nullable in case Garmin sends a night with a need but no duration; none so far | `get_sleep_daily` → `values.totalSleepTimeInSeconds` (→ minutes, rounded) and `values.sleepNeed` (already minutes); entries without `sleepNeed` skipped. The library splits ranges into 28-day requests itself. Charted as one bar per night (`queries.fitness.load_sleep_shortfall`): duration minus need, in minutes, orange below zero (short of need), blue above — the status orange and blue at 50% opacity (`getShortfallColor`), so the 7-day line stands out (2026-11-08, with the colour theme; full-strength orange filled the chart, as most nights are short); one colour for all bars was tried and rejected, as the sign should show in the colour — plus a 7-day rolling-average line on top (`queries.fitness.calc_7day_rolling_mean`, as for resting HR/HRV/weight), in the accent colour. Each point also carries the night's sleep (`slept`, minutes), so the tooltip shows `-51 min (slept 6:59)` (`formatClock` in `charts.js`) and the average (`7-day average: -68 min`). Replaces an earlier two-line chart (sleep, dashed sleep need, in hours): the need is ~470 min almost every night, so the flat need line added little, while the gap to it is what matters (short on 88 of 116 nights, by 63 min on average) |
| `training_load` | `calendar_date` (PK), `acwr_status`, `acute_load`, `chronic_load`, `acwr_ratio` (all nullable) | Dense — the API returns every day; all four columns nulled together when `acwrStatus == "NONE"` (onboarding, 06-28 to 07-03). `acwr_ratio` can also be null on days that do have a status (07-04 to 07-10); stored as Garmin reports it, not recomputed (Garmin's ratio isn't a plain acute/chronic division) | `get_weekly_training_status` → `reportData[<deviceId>][i].acuteTrainingLoadDTO`: `acwrStatus`, `dailyTrainingLoadAcute`, `dailyTrainingLoadChronic`, `dailyAcuteChronicWorkloadRatio`. Whole range in one request, no limit observed. Entries with `primaryTrainingDevice == false` skipped. Page: a line of the ratio (`plotAcwrChart`), with shaded status bands behind it (LOW < 0.8, OPTIMAL 0.8–1.5, HIGH ≥ 1.5; `ACWR_BANDS` in `fitness.js`). The cut-offs are inferred from the data — every stored status matches them — not from Garmin documentation; a VERY HIGH status (sports-science literature uses > 2.0) has never been observed, so it has no band yet. The y-axis reaches at least 1.7 (`getAcwrAxisMax`) so the HIGH band is always visible. Points with a ratio in the HIGH band (≥ 1.5, read from `ACWR_BANDS`) are drawn as 6 px red dots (`buildHighlightedPairs`); kept on 2026-11-08 after comparing with no highlight (unlike VO2max's). The other days have no point and the line is 1.5 px instead of the 2 px default (chosen 2026-11-08): with ~120 daily values, ECharts' default hollow rings overlapped into beads, worst on a phone; compared against small filled dots, smaller rings on phones, smoothed, step and daily dots plus 7-day average. Considered and not built (2026-10-25): a daily training-load bar chart under ACWR (per-activity `activityTrainingLoad`, stacked by type) to explain its peaks and dips — the ACWR chart is enough as it is |
| `calories` | `calendar_date` (PK), `active_kcal` (nullable), `resting_kcal` (NOT NULL) | Sparse — days without data are absent. Daily totals, not per activity (the activity list's `calories` / `bmrCalories` are not stored). Resting is BMR, estimated from the profile, so a null could only be a bug; active stays nullable in case Garmin sends a day with BMR but no movement data (none so far: 131 days from `FIRST_DATA_DATE` with both values, no gaps). The day in progress is partial (resting 1540 on 2026-11-05 vs. ~1830–1934 on full days) and is re-fetched by the shared policy | `get_calories_daily` (same wellness-stats endpoint as `get_rhr_daily`, metric IDs 22 active, 23 BMR; so ≤365-day windows, as for `resting_hr`) → `active`, `resting` (floats, always whole; rounded to int). The library's `total` (its own `active + resting`, with a missing value counted as 0) is not stored; total is derived when needed. Chosen over `get_daily_stats(…, "CALORIES")` (Garmin's own total, range limit untested) and per-day `get_user_summary` (one request per day) for consistency with `resting_hr`. Not charted yet (2026-11-06) |

### Running page (1 table)

Charts: pace (base-HR runs), metres per
heartbeat (all runs). The pace chart is drawn like VO2max: 3 px
filled dots on a 1.5 px line instead of ECharts' default hollow rings
(2026-11-08), since the runs are sparse and the dots show their dates. Metres per heartbeat (`queries.running.load_metres_per_beat`)
= speed in m/min ÷ average HR, one dot per run with HR, x = date; it
replaced a planned pace-vs-HR-by-location scatter, which with HR capped
just repeated the pace chart (base-HR runs all sit at 131–137 bpm in one
location), while metres per heartbeat across all runs shows the trend
for every run type (0.87–0.95 in early July, 0.99–1.07 in Sep–Oct).
Each point also carries start time, name, location, type, pace, HR and
weather for the tooltip; the start time follows the date in 12-hour
format ("Sat, Nov 7, 5:26 PM"), the weather goes on a line below, rounded to whole
°C and %, and is left out for a run without a report.

All runs are one grey line with points (`buildAllRunsSeries`, legend
"All runs"), and three groups are drawn on top as 5 px coloured points in
`SERIES_COLORS` order (`HIGHLIGHTS` in `running.js`, matched on
`run_type`, else `location`): `Base-HR` (12 runs so far), `Threshold-HR`
(3) and `Laganas` (3; all Laganas runs are other types, so no run is in
two groups). Chosen 2026-11-08 over 3 groups (Base-HR, Free run, other
workouts), Base-HR alone, and one line with every point coloured by type
and no legend. It replaced one series per run type (7 colours, 7 legend
entries for 39 runs, 3 types with 1–2 runs) plus shapes for location,
which took 3 legend rows on a phone and needed extra tooltip code, since
an axis tooltip takes the nearest point of every series. Only the grey
line carries the tooltip, so it gives one run per date, as on the pace
chart; the run name still gives the type and location. Tapping the "All
runs" legend entry hides the grey line. Point sizes (2026-11-08): the grey
line is drawn like VO2max (3 px filled dots, 1.5 px line) instead of
ECharts' default hollow rings on a 1 px line, and the coloured points
went from 8 px, too big on a phone, to 5 px; with the hollow rings under
them, smaller coloured points looked faded, which the 3 px grey dots
avoid.

The legend sits below the plot in a compact style (10 px symbols, 11 px
text). ECharts reserves no room for a legend, so the bottom margin is set
by width with ECharts' `media` option: 75 px below 500 px wide (2 legend
rows on a phone), 55 px wider. On phones this chart is 300 px tall
(`.chart-legend`), not 240, to give the plot back the legend's room.
Chosen 2026-11-08 over the legend between subtitle and plot, a one-row
scrolling legend and no legend.

Weekly distance (2026-11-30, `queries.running.load_weekly_distance`):
one grey bar per week (Monday start, all runs) from the first run's week
to the current one, empty weeks included, with the 4-week average
(`calc_4week_rolling_mean`; the first 3 weeks average the weeks so far)
as the accent line, like the sleep chart. Subtitle: this week's km
("0 km this week"). Tooltip: "Week of …", runs and km, the average.

| Table | Columns | Notes |
|---|---|---|
| `runs` | `activity_id` (PK), `start_time_local`, `distance_m`, `duration_s`, `activity_name` (all NOT NULL), `avg_hr`, `location`, `run_type`, `temp_c`, `apparent_temp_c`, `relative_humidity` (nullable) | Every activity with `activityType == "running"` (all run types, not just base-HR). Fetch: `get_activities_by_date(start, end, "running")`, then the type check; `duration_s` = `duration`, `avg_hr` = `averageHR` rounded (nullable: a run recorded without HR is a legitimate state; none so far). `location` and `run_type` are parsed from the name at sync time by `parse_run_name` in `sync/running.py`, so the naming rule lives in one place — strict patterns, no keyword matching: `<Location> - <Type>`, split on the first ` - ` (spaces included), location before, type after, taken as-is; `<Location> Running` (Garmin's automatic name for a run nobody renamed, e.g. `Jeddah Running`) → location, type null (a free run), so forgetting to rename one costs nothing; anything else → both null (a treadmill run might come as `Treadmill Running` and parse as location "Treadmill" — none yet; rename it if it shows up). Hyphens inside the type are kept, so `Base-HR` (custom HR-capped workout) and `Base` (Garmin's suggested workout), and likewise `Threshold-HR` and `Threshold`, are distinct types. Names are fixed at the source, in Garmin Connect, and kept consistent (`Jeddah-Threshold-HR` on 2026-10-10 was renamed to `Jeddah - Threshold-HR`); `Laganas - Base` (2026-09-07, max HR 149) stays `Base` — Garmin's default workout, only under 150 because it was cooler. Base-HR charts select `WHERE run_type = 'Base-HR'`. Pace is derived when charting (`duration_s / distance_m`, shown as `m:ss /km`), not stored. Weather: one `get_activity_weather(activity_id)` call per new run, at sync time. It is the nearest station report to the run's start (≤ 25 min off on all 36 runs; Jeddah airport OEJN, Zakynthos LGZA for Laganas), not a watch sensor — the activity list has no temperature fields. `temp` and `apparentTemp` come in whole °F and are converted to °C with 1 decimal (like grams → kg for weights); `relativeHumidity` is a whole % as given. All three are kept, not just temperature, since they come in the same response (chosen 2026-10-30). All three nullable: a run with no report (e.g. treadmill; none so far) is a legitimate state. Refresh: by `activity_id` over the whole list (see "Activity sync by ID" in "Refresh behavior"); a renamed run gets its `location` and `run_type` re-parsed. Replaced an earlier `base_hr_runs` table that kept base-HR runs only (DB rebuilt on 2026-10-23, before any hand-entered data existed). |

### Strength page (2 tables)

| Table | Columns | Notes |
|---|---|---|
| `strength_sessions` | `activity_id` (PK), `start_time_local`, `workout_id`, `session_label` (all NOT NULL), `exercise_summary` (nullable) | Every activity with `activityType == "strength_training"` **and** a `workoutId` (activities from one of your Garmin Connect workouts); free sessions without one are skipped. Fetch: `get_activities_by_date(start, end)` with no type filter, then the type check — `strength_training` is a sub-type, which the endpoint rejects as a filter (400 "Activity type cannot be an activity sub type"). `session_label` = the activity name as-is (e.g. `S1 Squats`): Garmin names each session after its workout, so the name is the session group, the same idea as `run_type` from run names. Chosen over a hand-entered `workout_sessions` lookup (`workoutId` → label): every workout's 7–8 sessions so far have one `workoutId` and one matching name, and the name needs no table, no seed file and survives rebuilds, while a new workout version (new `workoutId`) with the same name just continues the group. Renaming a workout starts a new group (rename old sessions in Garmin to merge); two different workouts with one name would merge. `exercise_summary` = the list's `summarizedExerciseSets` as JSON text, used only to detect edited sets, not charted. Nullable: what Garmin sends for a workout session with no sets is unknown (all 35 so far have sets and a summary), and such a session is a legitimate state; null vs. null counts as unchanged. Refresh: as for `runs`, by `activity_id` over the whole list (see "Activity sync by ID"). |
| `strength_sets` | `activity_id` (FK → `strength_sessions`, `ON DELETE CASCADE`), `set_index` (0-based, ACTIVE sets only), `category`, `reps` (NOT NULL), `name`, `weight_kg` (nullable); PK `(activity_id, set_index)` | Fetched via `get_activity_exercise_sets` for new and changed sessions (then deleted and re-inserted), filtered to `setType == "ACTIVE"`, taking `exercises[0]` (Garmin's top detected exercise). `weight` is in grams → kg (2 dp). `name` is nullable: Garmin sends only `category` on some sets (25 of 899: 13 pull-up, 12 crunch). `weight_kg` is nullable and stored as given: bodyweight sets come as `0`, `-0` or missing (2 sets). Charts count a missing or `-0` weight as 0 kg added. Names were made consistent at the source (see the strength page in "Pages"). |

## Code structure

Layout: a single `fitness/` package holds all code, `schema.sql`,
`templates/` and `static/`. The project root keeps only docs
(`SPEC.md`, `CLAUDE.md`), `requirements.txt`, the container files
(`Dockerfile`, `.dockerignore`, `docker-compose.yml`, see "Deployment"),
and gitignored local state (`.env`, `data/` holding `fitness.db` and
`.token/`, `.venv/`). No `src/` layout and no
`pyproject.toml` — the app isn't installed or distributed. Modules use
absolute imports (`from fitness.config import DB_PATH`) and are run from
the project root: `python -m fitness.init_db`, `python -m fitness.sync`,
`flask --app fitness.app run`. Split into subpackages only if one side
grows enough to warrant it — so far only `sync/` (see below).

All paths below are inside `fitness/`.

- Naming: functions start with a verb, one meaning each — `fetch_*`
  (Garmin API), `parse_*` (response → rows), `store_*` (DB write),
  `sync_*` (all three), `find_*` (DB lookup during sync), `load_*` (DB
  read for a chart), `calc_*` (a calculation), `build_*` (assemble a
  data structure), `format_*` (to display text); in JS `plot…` (draws a
  chart now), `get…` (a lookup), `build…`, `format…`. Exceptions: Flask route functions
  (`<page>_page`, `index`, `sync`), `main`. The JS follows the same
  style rules as the Python.
- `app.py` — Flask routes only. Flat, no application factory, no
  blueprints (not worth the overhead for 3 pages and no test suite).
  Page route functions are named `<page>_page`
  (`fitness_page`, `running_page`, `strength_page`); that name is also
  the `url_for` endpoint. `sync` (POST `/sync`) runs the sync; see
  "Refresh behavior". `login` and `logout` and the `require_login`
  hook: see "Deployment".
- `db.py` — `open_connection` (shared with `sync/`) and the per-request
  SQLite connection via `flask.g` and
  `app.teardown_appcontext`, following Flask's own documented pattern.
- `queries/` — read-only SQL for the pages, one module per page like
  `sync/`: `fitness.py`, `running.py`, `strength.py`;
  routes import them as `from fitness.queries import fitness, running,
  strength`. One named function per chart (`load_vo2max`, …), returning
  plain Python data ready for `| tojson`. Daily series share
  `load_daily_points(table, value_column)` ({x: date, y: value} points,
  nulls kept); the named wrappers keep table/column names out of the
  routes. No SQL in `app.py`. Split from a single `queries.py` once it
  reached ~340 lines across three pages; `common.py` holds the one
  helper shared across pages, `get_date_part` (timestamp → `YYYY-MM-DD`,
  used 4 times). In `strength.py`, the trend charts read sets via
  `load_strength_sets`; the tabs come from `list_session_labels`
  (each with its last date from `get_latest_dates`, shown as "… ago"
  by `showLastDone` in `strength.js`),
  `choose_group` picks the shown group (`find_latest_label` when none
  or an unknown one is asked for), and `filter_group_rows` →
  `build_exercise_trends` → `group_set_weights` build its charts.
- `init_db.py` — separate setup command that applies `schema.sql`.
  Run once, and again after editing the schema. `sync/` and `db.py`
  open the DB in `mode=rw`, so they fail loudly instead of silently
  creating an empty `fitness.db` if setup hasn't been run.
- `garmin_client.py` — Garmin Connect auth, with its own token cache (not
  `~/.garminconnect`).
- `sync/` — fetch/transform/store logic for every table, one module
  per page:
  - `__init__.py` — `main()`: log in, open the DB, run each page's
    `sync_all` (fitness: `(conn, client)`; running and strength also get
    the activity list, read once by `fetch_all_activities` and shared),
    commit once at the end (any failure rolls back the whole run). `__main__.py` just calls it, so the command is
    still `python -m fitness.sync`.
  - `common.py` — the activity-sync helpers (`fetch_all_activities`, `store_by_id` and the small functions it calls, `format_sync_counts`).
  - `fitness.py` — the seven fitness-page tables, `find_daily_start_date`,
    `split_date_windows`, `list_days_in_range`, and
    the per-endpoint range limits (`RESTING_HR_MAX_DAYS`,
    `HRV_MAX_DAYS`, `CALORIES_MAX_DAYS`).
  - `running.py` — `runs`.
  - `strength.py` — `strength_sessions` and `strength_sets`.

  Fully self-contained: opens its own connection, commits, and closes it
  on every run, independent of Flask's per-request connection in `db.py`.
  `main()` is runnable both as a CLI and importable for the eventual
  `/refresh` route (`from fitness.sync import main`) — the same function serves as both a
  standalone script entry point and a Flask route handler. No CLI
  arguments for now; add an `argv` parameter only if options are needed.
  - Internal organization: one `sync_<table>` function per table with
    its own fetch/parse/store steps. Shared helpers are only introduced
    once duplication is visible across 2–3 real tables, not guessed at
    upfront. Extracted so far: in `fitness.py`, `find_daily_start_date`
    (refresh start for daily tables) and `store_daily(conn, table,
    columns, rows)` (writes daily rows), `split_date_windows`
    (split long ranges for endpoints with a per-request limit) and
    `list_days_in_range` (fill dense tables); in `common.py`, for the activity tables
    `store_by_id(conn, table, columns, rows)` (compares by `activity_id`:
    inserts new, updates changed, deletes missing rows, with the
    empty-list guard; returns the new, changed and deleted ids; runs and
    strength sessions), `insert_rows` / `update_rows` (also used for
    sets and run weather) and `load_stored_rows`. Fetch and parse stay per-table —
    they differ in endpoint and response shape — and so does each
    `sync_<table>`, which shows that table's specifics.
  - Storing: daily rows are written as insert-or-update
    (`INSERT ... ON CONFLICT (calendar_date) DO UPDATE`, a.k.a. "upsert")
    by `store_daily` — new days are added, existing days overwritten.
    Never `INSERT OR REPLACE` (it deletes first, which can fire
    cascades). Activity tables use `store_by_id` (plain `INSERT`,
    `UPDATE ... WHERE activity_id = ?`, `DELETE`); a session's sets are
    deleted and re-inserted (`replace_sets`).
- Templates: `base.html` holds the shared skeleton (doctype, head, the
  stylesheet link, the ECharts CDN script, nav between the pages,
  the Sync button) with a `{% block content %}`; one template per page (`fitness.html`,
  `running.html`, `strength.html`) extends it. Templates contain no
  inline JS or CSS.
- Static files: `static/style.css` holds all styling. Layout: the page
  is capped at 1400 px (was 960, which left a laptop screen mostly
  margin). Fitness and running charts sit in `.chart-grid
  .chart-grid-large` (`auto-fill`, `minmax(min(480px, 100%), 1fr)`): 2
  per row on a laptop, 1 on a phone. Fitness charts are ordered in
  related pairs: sleep shortfall | weight, VO2max | ACWR, resting HR |
  HRV. The strength page's 280 px `.chart-grid` gets 4 columns at full
  width (3 before the cap was raised; wider charts, i.e. 3 per row, were
  compared and not taken, 2026-11-08). Below 600 px wide (phones)
  `.chart` is 240 px tall instead of 320 (was 400, then 280: still too
  tall, then 200, about the Garmin app's phone charts; raised to 240 on
  2026-11-13, once the wider plot left 200 px a flat ~110 px strip,
  chosen over 200, 280 and a smaller title and top margin), and
  the gap below each chart is 16 px instead of 32; the Efficiency Factor
  chart is 300 px (`.chart-legend`, see the running page). Fixed px
  rather than an aspect ratio: legends take a fixed height, so a ratio
  leaves the legend charts the least plot on narrow phones. The strength
  page's `.chart-small` is 220 px, and 240 px on phones too, to match the
  other pages. Its group tabs (`.tabs`, `.tab`) are underlined links,
  the shown group bold in blue (the active tab names the group).
  Nav (2026-11-08): links in grey (`#555`, no underline), the current
  page a filled pill in bold accent blue on a light tint of it,
  marked `aria-current="page"` (set from `request.endpoint` in
  `base.html`). Chosen over an underline bar like the tabs (two
  stacked underlined rows on the strength page looked alike) and over
  colour and weight only (too weak a cue, lighter than the tabs): pill
  for the page, underline for the group, so the two levels differ.
  Blue because the chart accent sets the theme; a grey pill (data
  alone in colour) and other Okabe–Ito colours (sky blue and orange
  about 2:1 on white, vermillion below AA and reads as a warning, the
  rest are status colours) were compared and not taken. On phones
  (≤ 600 px) the links are 0.9em with `6px 8px` padding and Sync and
  Log out are icons with `6px` padding, so the row fits a 320 px phone's 288 px; at full size it
  needs about 328 px and cut Sync off. Chosen over padding cuts alone
  (about 8 px to spare) and letting Sync wrap to a second row. Chart
  titles are drawn by the chart (ECharts `title`, left as ECharts places
  it), not as `<h2>`/`<h3>` headings (2026-10-28), with a subtitle under
  each: the latest value and how long ago it was (`75.3 kg ·
  yesterday`), or for HRV Garmin's latest status, for ACWR the latest
  status band, and for strength the PR (2026-10-29). Units go in the
  title or subtitle; no y-axis titles, to give phones more plot width.
  Subtitle in the axis-label grey `#54555a` (7.4:1 on white), at
  ECharts' 12 px (2026-11-08): its default `#86878c` (3.6:1) was below
  WCAG's 4.5:1 and fainter than the axis labels. Chosen over a bigger
  subtitle (a taller top margin, so less plot on phones), a bold value
  with a lighter age (rich-text markup in `buildDatedSubtitle`) and the
  value as the title with the name under it, compared on the real pages.
  Band labels (VO2max, ACWR) in the same grey at 11 px, without ECharts'
  white halo (2026-11-21); by default they took the band's pale fill.

  One JS file per page (`static/fitness.js`, `static/running.js`,
  `static/strength.js`), loaded at the end of that page's template, plus
  `static/charts.js` with helpers shared by every page, loaded from
  `base.html` after ECharts; and `static/sync.js` for the nav's Sync
  button, loaded at the end of `base.html`. `charts.js` holds:
  - `buildChartOption(element, subtitleText)` — the frame every chart
    starts from: title and subtitle, the axis tooltip, the date axis,
    margins and y-axis; each chart adds its series and changes only what
    differs (pace's `m:ss` y labels, ACWR's 1.7 minimum, the Efficiency
    Factor legend and margins, strength's tooltip). Settings, all chosen
    2026-11-08 from side-by-side comparisons on the real data:
    - Tooltip `trigger: "axis"`: tapping anywhere shows the nearest
      date, and ECharts draws its vertical crosshair, which hides with
      the tooltip. A separate x-axis pointer was tried on the Efficiency
      Factor chart and dropped: on a touch screen nothing hides it, so
      it stayed after a tap. No horizontal crosshair (Chart.js's
      `CROSSHAIR_PLUGIN` option is gone).
    - `triggerOn: "click"` on touch screens (`pointer: coarse`), the
      default `"mousemove|click"` elsewhere (2026-11-13): ECharts reads
      a touch move as a mouse move, so a scroll starting on a chart
      opened the tooltip and dragged it along. Chosen over `"click"`
      everywhere (desktop would lose hover) and side gutters to scroll
      on (undoes the wider charts). A laptop with both touch and a mouse
      reports `fine` and keeps hover.
    - `confine: true`, so a tooltip near a chart's edge stays inside the
      chart instead of running off a phone screen. Strength sets its own
      tooltip without it (its short tooltip hasn't been seen to
      overflow).
    - `grid: { top: 60, bottom: 30 }`: ECharts' default bottom margin
      (60) left an empty strip under each chart and a plot only ~80 px
      tall on a phone.
    - `grid: { left: 0, right: 10 }` (2026-11-13): ECharts 6's defaults
      (`left: '15%'`, `right: '10%'`) left ~80 px of a 328 px phone
      chart empty. With `left: 0`, ECharts' default `outerBounds` widens
      the margin just enough for the y labels. Chosen over halving the
      body padding on phones (16 px gained, nav moved to the edge) and
      over both.
    - y-axis `scale: true` (not forced to start at 0, as before) and
      `splitNumber: 3` (about 3 intervals instead of ECharts' 5), so the
      labels don't crowd. The count still varies (about 3–8 labels)
      because ECharts rounds the step to 1, 2, 3 or 5 × 10ⁿ; accepted.
  - `buildDateAxis()` — the x-axis of every chart: ECharts' `time` axis
    with `minInterval` of 28 days, so it labels months only (its own
    choice mixed day ticks with month labels, which collided, e.g.
    "29" + "Sep"); chosen over hiding overlapping labels. Its
    `axisPointer.label.formatter` sets the tooltip's date header (also
    passed to custom tooltips as `axisValueLabel`), via `formatDate`:
    "Sat, Nov 7", fixed US English, not the phone's language (2026-11-08,
    chosen over "Nov 7, 2026", "Sat, Nov 7, 2026" and "Nov 7
    (yesterday)": the weekday helps with training, and the year adds
    little while the data spans months).
    Its `max` is 5% of the date range past the last date (2026-11-13):
    an axis tooltip only opens on a tap inside the grid and snaps to the
    nearest date, so with the last point on the grid's right edge a
    phone tap had to land within a pixel or two of it. Chosen over
    ECharts' draggable `axisPointer.handle`, which added a control and
    needed a taller bottom margin.
  - `plotChart(element, option)` — creates the chart and keeps it in
    `CHARTS`; one `resize` listener redraws them all, since ECharts
    doesn't follow its container's size by itself.
  - `buildPairs(points, key = "y")` — `{x, y}` points to the `[date,
    value]` pairs ECharts takes.
  - `buildAverageSeries(name, points)` — a rolling-average line in the
    accent colour (fitness 7-day, running 4-week).
  - `DOTTED_LINE_STYLE` — 3 px filled dots on a 1.5 px line (VO2max,
    pace, all runs, strength's average).
  - `formatClock(value)` — `448` → `7:28`, for pace (s/km) and sleep
    (minutes).
  - Colour theme (2026-11-08): the Okabe–Ito colour-blind-safe palette
    throughout, and one rule: raw values are muted grey, the trend
    carries the accent, and status colours mean status only. Chosen
    after comparing the whole fitness page in ECharts' default palette,
    the Chart.js colours, a custom palette and this one, following
    common dataviz guidance (grey for context, colour for emphasis;
    status colours kept out of ordinary series; blue/orange rather than
    red/green).
    - `SERIES_COLORS` — Okabe–Ito blue, orange, green, purple, sky
      blue, vermillion; set as ECharts' `color` in `buildChartOption`,
      so series without their own colour take them in order (the
      Efficiency Factor highlights).
    - `ACCENT_COLOR` (`SERIES_COLORS[0]`, `#0072B2`) — trends: the 7-day
      averages, VO2max, ACWR, pace, strength's average line; also the
      nav accent in `style.css` (`rgb(0, 114, 178)`).
    - `RAW_DATA_COLOR` (`#b0b0b0`) — raw values under a trend: the
      daily dots, the "All runs" line, strength's band (40% opacity).
    - `STATUS_COLORS` / `getStatusColor(name, alpha)` — the status
      colours (green, yellow, orange, red, blue, purple, as Okabe–Ito
      shades) for bands, highlighted points, HRV's baseline and status
      dots, and sleep's bars.
  - `GUIDE_COLOR` (25% black) for background edges (HRV's baseline).
  - Subtitles: `buildSubtitle(element, formatValue)` (latest value),
    `buildDatedSubtitle(point, formatPoint)`, with `findLatestPoint`,
    `countDaysAgo`, `formatDaysAgo`, `parseLocalDate` (a `YYYY-MM-DD`
    as a local date, not UTC midnight).
  - Bands: `isInBand`, `findBand`, `findBandForValue`, for
    `{ from, to, label, color }` bands (`null` = open-ended).

  In `fitness.js`: `buildDailyAverageOption` (dots + 7-day line: resting
  HR, weight, HRV), `buildMarkArea(bands, lowest, highest)` (labelled
  band shading with ECharts' `markArea`, label at the top-left; open
  ends set to a value far outside the data, which doesn't stretch the
  axis: VO2max 0/100, ACWR 0/10) and `buildMarkLine(markers)` (date
  markers). Markers are hand-written constants in the page's JS
  (`WEIGHT_MARKERS`: creatine 5 g/day from 2026-10-07), like
  `ACWR_BANDS`; move them to a table only if they multiply or are
  needed on several charts. Page-specific helpers (`ACWR_BANDS`,
  `VO2MAX_BANDS`) stay in the page's file
  until another page needs them — same "wait for real duplication"
  principle as `sync/`; the helpers above moved to `charts.js` once the
  same code was on all three pages.
- Chart data flow: a route calls `queries/`, which returns a plain
  Python data structure; the route passes it into the template context,
  and the template puts it on the chart's `<div>` (ECharts draws into a
  `<div>`, not a `<canvas>`) as a single-quoted
  `data-points='{{ ... | tojson }}'` attribute (Flask documents `tojson`
  as safe there). The page's JS file reads it with
  `JSON.parse(element.dataset.points)`. No Jinja inside `<script>`, so
  editors and formatters treat templates as plain HTML without breaking
  them. No JSON API endpoint, no client-side `fetch()` — nothing in this
  app needs data without a full page reload.
- Testing: no automated test suite for now — manual verification (run
  the app, check the chart in a browser) is proportionate for a
  personal, single-user tool. Worth revisiting specifically for
  `sync/`'s refresh-window date math (bootstrap/overlap/30-day-floor)
  if that logic becomes a concern again — it's already needed
  correction twice during design, and a bug there wouldn't be visually
  obvious on a chart.

## Build order

- Built as vertical slices, one table at a time: fetch → insert → plot,
  fully working end to end before moving to the next table. Not building
  broadly across all tables or all 3 pages at once.
- First slice: `vo2max` — the simplest table (one API call, one value
  column, a single insert-or-update, a plain line chart), chosen specifically to
  prove the whole pipeline (auth, `db.py`, insert, route, chart) with
  minimal complexity before adding anything else.
- The Sync button was deferred while slices were built (`python -m
  fitness.sync` run from the terminal); added 2026-10-26, see "Refresh
  behavior".
- No ORM, no migration tooling — `schema.sql` is hand-edited directly as
  the schema evolves.
- Status: all six fitness-page slices done (`vo2max`, `resting_hr`,
  `hrv`, `weight`, `sleep`, `training_load`); `calories` sync done
  (2026-11-06), no chart planned for now; sync code
  split into the `sync/` package. Running page done, built in steps:
  1. done — base-HR runs sync + `/running` page with a pace chart;
  2. done, then dropped — duration and average heart-rate charts
     (see "Pages");
  3. done — `runs` table for all runs (replacing `base_hr_runs`), with
     `run_type`/`location` parsed from the name, and the all-runs
     metres-per-heartbeat chart (replacing the planned pace-vs-HR
     scatter);
  4. done, then dropped (2026-10-26) — `laps` sync + aerobic-decoupling
     chart (replaced the first pace-fade chart; see "Pages").

  Strength page: `strength_sessions` + `strength_sets` sync done (DB
  rebuilt on 2026-10-24, and again after the exercise names were fixed
  in Garmin on 2026-10-24 and 2026-10-29); a first-vs-latest bar chart was built and later removed
  (see "Pages"). Per-exercise trend
  charts (`queries.strength.build_exercise_trends()`,
  `plotExerciseTrendChart` in `strength.js`, a `.chart-grid` of
  `.chart-small` charts): done for all groups. The groups come from the
  data (every `session_label` with stored sets, sorted, so S1–S4 in
  order), like the exercises within them — a new workout shows up as a
  new tab by itself. One group per page with tabs and a default group
  (see "Pages"): done 2026-11-07.

  Activity sync by ID (see "Refresh behavior"): done 2026-11-17, with
  `exercise_summary` added to `strength_sessions` (laptop DB rebuilt;
  the Pi needs the rebuild in "Deployment"). A full sync took 34 s, a
  sync with no changes 6 s.

  The nav in
  `base.html` only links pages that exist; it grows as pages are added.
