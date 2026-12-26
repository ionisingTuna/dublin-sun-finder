# SunnySip Dublin

Find Dublin's sunniest terraces and outdoor cafes in real time. SunnySip tracks the sun through the day and shows which outdoor spots are sunny right now, and how long the sun lasts at each one.

![Screenshot](docs/screenshot.png)

## Features

- **Live sun tracker** - the current hour with an estimated sun intensity for Dublin, from a daylight model that peaks at midday. Live mode updates every minute; pause it and drag the time slider (06:00-23:00) to check any hour of the day.
- **Nearby spots** - outdoor spots with a sunny or shaded status, rating, distance and a "sun until" time. Filter the list to all, sunny or shaded spots.
- **Spot details** - tap a spot for its sun schedule, description and actions (directions, favourite, call, report an issue).
- **Add a spot** - submit a new sunny spot for community review.

Spot data is built-in sample data for now, and actions such as directions and call are placeholders - there is no backend yet.

## Tech stack

- Vite 5, React 18 and TypeScript
- Tailwind CSS and shadcn/ui (Radix)
- React Router 6 and TanStack Query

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

## Licence

MIT. See [LICENSE](LICENSE).

## Code architecture

```mermaid
flowchart TD
    Router["React Router in App.tsx"] --> Landing["Landing page at /"]
    Router --> Finder["Finder page at /app"]
    Finder --> Time["SunTracker: live time or manual slider"]
    Finder --> Spots["SpotsList: built-in sample places and status"]
    Spots --> Details["Spot details modal"]
    Finder --> Add["Add spot modal"]
```

There is no backend in this repository. Sun status is an estimate, not a live measurement at each spot.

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
