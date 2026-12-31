# SunnySip API

The app works without a server. With one, it shows an estimated sun or shade
status for each terrace, takes new spots for review and records reports about
the ones already listed. This document covers running it, the endpoints, and
where the estimates are approximate.

## What the backend adds

- **Venues from a database** instead of the list compiled into the page.
- **A sun estimate per terrace**: the sun's height and bearing at the moment you
  look, the direction the terrace faces, and the current cloud cover.
- **Community submissions**: anyone can suggest a spot, and it appears only
  after a moderator approves it.
- **Reports**: "closed", "in shade", "details are wrong" and "other", kept for
  the moderator.

Favourites stay in the browser. There are no accounts, no cookies and no
analytics in the API.

## Run it

The API has no runtime dependencies. It needs Node 22.5 or newer, because it
uses `node:sqlite` from the standard library. Node prints an
`ExperimentalWarning` for SQLite on startup; that is expected.

```sh
cd server
npm start
```

It listens on <http://localhost:8787> and creates `server/data/sunnysip.db` on
first run, seeded with the three venues the app shipped with.

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `8787` | Port to listen on |
| `DATABASE_PATH` | `data/sunnysip.db` | SQLite file |
| `ADMIN_TOKEN` | unset | Enables the moderation endpoints |
| `ALLOWED_ORIGIN` | any origin | Origin allowed to call the API |

Run the tests with `npm test` in `server/`.

## Point the app at it

```sh
VITE_API_URL=http://localhost:8787 npm run dev
```

Without `VITE_API_URL` the app skips every API call and shows the built-in
venue list, so the static site keeps working unchanged.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Service name, version and time |
| GET | `/api/venues` | Published venues with a sun estimate, plus the current weather source. `?sun=sunny` or `?sun=shaded` filters |
| GET | `/api/venues/:id` | One venue with an eight hour sun schedule |
| POST | `/api/venues` | Submit a spot for review (202) |
| POST | `/api/venues/:id/reports` | Report a problem with a venue (201) |
| GET | `/api/submissions?status=pending` | Moderation queue (needs `x-admin-token`) |
| POST | `/api/submissions/:id/approve` | Publish a submission as a venue (needs `x-admin-token`) |
| POST | `/api/submissions/:id/reject` | Reject a submission (needs `x-admin-token`) |
| GET | `/api/reports?status=open` | Open reports (needs `x-admin-token`) |

Errors come back as `{"error": {"code": "...", "message": "..."}}`. Writes are
limited to 20 an hour per client address and reads to 240 a minute; a
submission body is capped at 16 KB.

Moderating a submission:

```sh
curl -s localhost:8787/api/submissions -H "x-admin-token: $ADMIN_TOKEN"
curl -s -X POST localhost:8787/api/submissions/sub_.../approve -H "x-admin-token: $ADMIN_TOKEN"
```

## How the sun estimate works

`server/src/sun.mjs` uses the NOAA solar position algorithm to get the sun's
altitude and bearing for a place and time. That part is accurate to about a
tenth of a degree, and the tests check it against the published sunrise and
sunset times for Dublin at both solstices.

Shade is an estimate on top of that:

1. A terrace facing away from the sun is in shade. Each venue stores the
   direction its seating faces (`N` to `NW`, or `open` for seating that is not
   screened on one side).
2. Sun below about 4 degrees counts as after dark.
3. Cloud cover from [Open-Meteo](https://open-meteo.com/) scales what is left,
   with a ten minute cache. If the forecast is unreachable the estimate assumes
   a clear sky and says so in `source`.
4. A terrace counts as sunny at a score of 0.35 or more, which is roughly
   "facing the sun with less than two thirds cloud".

What it does not model: buildings, awnings, parasols, trees, hills, and the
hour-by-hour cloud forecast. It is a guide for choosing where to walk, not a
measurement at the table. The "sun until" time is the last moment in the next
eight hours at which the terrace would still count as sunny on a clear sky.

## Data

`server/schema.sql` holds the schema and is applied on every start with
`CREATE TABLE IF NOT EXISTS`, so it is safe against an existing database.
Venues, submissions and reports live in three tables. Nothing personal is
stored: no accounts, no IP addresses, and the rate limiter keeps its counters
in memory only.

## Deploying

The API is a plain Node process and needs a host that runs Node, such as a
small VPS, Fly.io, Railway or Render. GitHub Pages only serves static files, so
the API cannot live there: run it somewhere else and set `VITE_API_URL` to its
public address when building the site.

Set `ADMIN_TOKEN` to a long random value on the host, and leave it unset if you
do not want the moderation endpoints reachable at all.
