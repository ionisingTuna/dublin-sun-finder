# SunnySip Dublin

Find Dublin's sunniest terraces and outdoor cafes in real time. SunnySip tracks the sun through the day and shows which outdoor spots are sunny right now, and how long the sun lasts at each one.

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

## Editing and deployment

This project is managed with [Lovable](https://lovable.dev/projects/21c817ce-8f13-4ecc-a019-710da890541d). Changes made in Lovable are committed to this repo automatically, and pushes to this repo are reflected in Lovable.

To publish, open the Lovable project and click Share -> Publish.
