# Study Tracker

Local, single-user progress tracker for reading/practice items across categories (learning resources, system design, coding practice, leadership narratives). Each item can have sub-items (chapters/parts) with per-sub-item URLs — use these to link out to notes (e.g. a page on narin.me) for future reference.

## Run

```bash
npm install
npm start
```

Open http://localhost:3000

## Data

State is a single JSON blob stored in `data.json` at the repo root (git-ignored). Seeded with defaults on first run. The frontend always fetches the full blob on load and PUTs the full blob back on every change — no partial updates, no database.

- `GET /api/data` — returns the current blob
- `PUT /api/data` — overwrites `data.json` with the request body
# study-tracker
