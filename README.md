# GymLog

[![CI](https://github.com/cho3sang/gymlog/actions/workflows/ci.yml/badge.svg)](https://github.com/cho3sang/gymlog/actions/workflows/ci.yml)

A workout tracker built for the gym floor: log a set in a couple of taps, see what you lifted last time while you do it, and watch your strength trend.

**[Live demo](https://gymlog-seven.vercel.app)**: press **Try the demo** to open an account with six weeks of sample workouts. No sign-up needed.

<p align="center">
  <img src="./public/screenshots/home.png" alt="Home screen with weekly stats and a workouts-per-week chart" width="190" />
  <img src="./public/screenshots/log.png" alt="Logging a set, with last time's numbers and a PR badge" width="190" />
  <img src="./public/screenshots/progress.png" alt="Estimated one-rep max charted over time" width="190" />
  <img src="./public/screenshots/history.png" alt="List of completed workouts" width="190" />
</p>

<p align="center">
  <img src="./public/screenshots/desktop.png" alt="Progress page on desktop, with a sidebar, strength chart, and recent sets" width="780" />
</p>

## Features

- **Last time, next to this time.** Each exercise shows the sets from your previous workout. Leave the fields blank to repeat them.
- **PR detection.** A set that beats your best estimated one-rep max is flagged as you log it.
- **Progress charts.** Estimated 1RM per workout, or reps for bodyweight movements.
- **Phone and desktop.** A tab bar and single column on phones, a sidebar and multi-column layout on larger screens. It can be added to a home screen.
- **Plans.** Push, pull, legs, upper, and lower are built in, and you can build your own.
- **Guest mode.** Use everything without an account, then convert the session into one and keep the data.

## Stack

Next.js 15 (App Router, server actions), React 19, TypeScript in strict mode, PostgreSQL with Prisma, Auth.js, Tailwind CSS. Tested with Vitest and Playwright.

## Engineering notes

**Time zones.** The server runs in UTC, so formatting dates there showed a 7 PM Toronto workout as 11 PM, and Saturday evening workouts counted toward the next week. The browser now sends its zone in a cookie, and dates and week boundaries are computed in that zone, including across daylight saving changes. See [`time.ts`](src/lib/time.ts).

**Unreliable gym Wi-Fi.** Deleting a set updates the screen immediately and puts the set back if the request fails. Failed saves say so and can be retried. A browser test covers this by going offline mid-workout.

**No silent merges.** Starting a plan with a workout already open asks whether to return to it, add to it, or replace it.

**Previous performance in two queries.** Finding the last workout for every exercise on screen would be one query each. [`getPreviousPerformance`](src/lib/queries.ts) uses Postgres `DISTINCT ON` with a window function, so the count stays at two however long the workout is.

**Layouts that are checked.** Browser tests open every screen at phone, tablet, and desktop sizes and fail if anything scrolls sideways.

**Authorization.** Server actions are public endpoints, so each one checks that the record belongs to the signed-in user. Read-only queries live in a `server-only` module and are not exposed as actions.

## Project layout

```text
src/app          Routes and the components specific to them
src/actions      Server actions (everything that writes)
src/lib          Queries and pure logic: time, strength, demo data
src/components   Shared UI
prisma           Schema, migrations, and seed
tests            Unit tests and browser tests
```

## Run it locally

You need Node.js 20 or newer and PostgreSQL.

```bash
createdb gymlog
cp .env.example .env    # then fill in both values
npm install
npx prisma migrate deploy
npm run dev
```

Generate `AUTH_SECRET` with `openssl rand -base64 32`. The app is at [localhost:3000](http://localhost:3000). To use it from a phone on the same network, run `npm run dev -- --hostname 0.0.0.0` and open your computer's IP address.

## Tests

```bash
npm run lint
npm run typecheck
npm test                          # unit tests

npx playwright install chromium   # first time only
npm run build && npm run test:e2e # browser tests, need DATABASE_URL
```

CI runs all of these on every pull request. The browser tests run against a real PostgreSQL database.

## Known limits

- Weights are in kilograms only.
- There is no password reset or sign-in with Google or GitHub.
- Guest sessions that are never signed out are not cleaned up automatically.
- Logging needs a connection. There is no offline queue yet.
