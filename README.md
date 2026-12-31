# SunnySip Dublin

Find Dublin's sunniest terraces and outdoor cafes in real time. SunnySip tracks the sun through the day and shows which outdoor spots are sunny right now, and how long the sun lasts at each one.

![Screenshot](docs/screenshot.png)

## Features

- **Live sun tracker** - the current hour with an estimated sun intensity for Dublin, from a daylight model that peaks at midday. Live mode updates every minute; pause it and drag the time slider (06:00-23:00) to check any hour of the day.
- **Nearby spots** - outdoor spots with a sunny or shaded status, rating, distance and a "sun until" time. Filter the list to all, sunny or shaded spots.
- **Spot details** - tap a spot for its sun schedule, description and actions (directions, favourite, call, report an issue).
- **Add a spot** - submit a new sunny spot for community review.
- **Live sun status** - when the API in `server/` is running, each terrace shows an estimated sunny or shaded state, the cloud cover behind it and how long the sun lasts.

Without the API the app uses a built-in sample list and a daylight estimate only. See [docs/backend.md](docs/backend.md).

## Tech stack

- Vite, React 18 and TypeScript
- Tailwind CSS and shadcn/ui (Radix)
- React Router and TanStack Query
- Optional API in `server/`: Node 22 with `node:sqlite`, no dependencies

## Run it locally

Requires Node.js and npm.

```sh
npm i
npm run dev
```

The dev server runs on port 8080.

Other scripts:

```sh
npm run build      # production build to dist/
npm run build:dev  # development-mode build
npm run lint       # ESLint
npm run preview    # preview the production build
```

To run the app against the API:

```sh
cd server && npm start          # http://localhost:8787
VITE_API_URL=http://localhost:8787 npm run dev
```

API tests run with `npm test` inside `server/`.

## Licence

MIT. See [LICENSE](LICENSE).

## Code architecture

```mermaid
flowchart TD
    Router["React Router in App.tsx"] --> Landing["Landing page at /"]
    Router --> Finder["Finder page at /app"]
    Finder --> Time["SunTracker: live time or manual slider"]
    Finder --> Spots["Venue list: built-in sample places, or the API when VITE_API_URL is set"]
    Finder --> Add["Add spot dialog"]
    Spots --> Report["Report a problem dialog"]
    Spots -.->|VITE_API_URL| API["server/: venues, submissions, reports"]
    API --> Weather["Open-Meteo cloud cover"]
```

Sun status is an estimate, not a live measurement at each spot. Buildings,
awnings and trees are not modelled, so check with the venue before heading out.

## Local setup

```mermaid
flowchart TD
    Repo["Clone; install Node.js and npm"] --> Install["npm install"]
    Install --> Dev["npm run dev"]
    Dev --> App["Open localhost:8080, then go to the app"]
    Install --> Build["Optional: npm run build"]
    Build --> Dist["Static output in dist"]
```

## Optional error monitoring

Monitoring is off by default and runs only on HTTPS production builds.
For a deployment where crash reporting is authorized, set
`VITE_DUBLIN_SUN_FINDER_SENTRY_ENABLED=true` and `VITE_DUBLIN_SUN_FINDER_SENTRY_DSN` to this app's
Sentry project DSN before building. Optionally set
`VITE_DUBLIN_SUN_FINDER_SENTRY_ENVIRONMENT` to a deployment label such as `staging`.
Leave the flag unset for local or unapproved deployments.

The SDK sends standard exception types and first-party bundle positions only.
It does not send raw error messages, URLs with query strings, user information,
requests, breadcrumbs, logs, performance traces, or recordings.

Run the payload checks with `node --test src/sentry-monitoring.test.mjs`.
