# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repo state

This repo currently contains only:
- `transition-tracker.html` — a complete, working single-file frontend (vanilla HTML/CSS/JS, no build step, no dependencies). It was originally a Claude.ai artifact using the browser-only `window.storage` API for persistence.
- `claude-code-backend-prompt.md` — a spec describing the local backend that has **not been built yet**. If asked to "build the backend" or continue this project, treat this file as the authoritative requirements doc.

There is no `package.json`, no `server.js`, and no build/lint/test tooling yet — none of that exists until the backend described in the spec is implemented.

## What the backend spec requires (from `claude-code-backend-prompt.md`)

1. Minimal Node.js + Express server, single-user, localhost only, no auth, no DB server (flat JSON file on disk, e.g. via a simple file store or `lowdb`).
2. Two endpoints:
   - `GET /api/data` — returns the JSON blob, seeding `DEFAULT_DATA` (copied from the frontend's hardcoded constant) on first run.
   - `PUT /api/data` — overwrites the stored file with the full JSON blob from the request body (frontend always re-saves the entire blob, no granular endpoints needed).
3. `transition-tracker.html` must be updated to replace `window.storage.get/set` calls in `loadData()`/`saveData()` with `fetch('/api/data')` (GET) and `fetch('/api/data', {method: 'PUT', ...})` — all rendering/UI logic must stay untouched. Keep a visible error banner if the fetch fails; drop the client-side `DEFAULT_DATA` fallback once the backend seeds it.
4. Express `static` middleware serves the frontend from the same server (single `npm start` → `http://localhost:3000`).
5. `package.json` with a `start` script, a short `README.md` (install/run/port/data file location), and a `.gitignore` for `node_modules` and the data file.

Verify end-to-end after building: start server, load page, add an item, refresh, restart server, confirm the item persisted in the data file on disk.

## Frontend architecture (`transition-tracker.html`)

Single-file app, no framework, re-renders the whole DOM tree on every state change (`render()` → `renderCluster()` + `renderContinue()` + `renderPanel()` per category, then `attachHandlers()` rewires all event listeners each pass). There is no diffing — every mutation function (`addItem`, `deleteItem`, `cycleStatus`, `toggleSubDone`, etc.) follows the same pattern: mutate `data` in place → `saveData()` → `render()`.

Data model — a single JSON blob keyed by `STORAGE_KEY = 'transition-tracker-data'`:

```json
{
  "learning": [
    {
      "id": "l1",
      "title": "...",
      "url": "",
      "status": "not_started | in_progress | done",
      "subItems": [
        { "id": "sub_123", "title": "...", "url": "", "done": false }
      ]
    }
  ],
  "systemDesign": [ /* same item shape */ ],
  "coding": [ /* same item shape */ ],
  "leadership": [ /* same item shape */ ]
}
```

Key invariant: `status` on an item is only meaningful when `subItems` is empty. Once an item has sub-items, its effective status is always derived via `computedStatus()` (not_started if 0 done, done if all done, in_progress otherwise) — the stored `status` field becomes stale/ignored. Any backend or migration code touching items must preserve this derivation rather than trusting the raw `status` field.

The four top-level category keys (`learning`, `systemDesign`, `coding`, `leadership`) are fixed and defined in `CATEGORY_META`, which also carries each category's display label and accent color — adding a category means updating `CATEGORY_META` and `DEFAULT_DATA` together.

"Continue where you left off" (`renderContinue()`) is computed, not stored: it scans every item with sub-items across all categories and surfaces the first not-done sub-item (`nextSubItem()`) as a resume point.
