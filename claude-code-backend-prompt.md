# Prompt for Claude Code: Build a local backend for the Transition Control Panel

Copy everything below into Claude Code (terminal, VS Code, or JetBrains extension) in a new project folder that also contains `transition-tracker.html`.

---

## Context

I have a single-file HTML/JS tracker (`transition-tracker.html`) that I built as a Claude.ai artifact. It uses a browser-only API called `window.storage` (`get`, `set`, `delete`, `list`) to persist data. That API **does not exist outside Claude.ai** — it was specific to the artifact sandbox. I've downloaded the file and want to run it as a normal local web app, so I need a real backend to replace it.

## Data model currently used by the frontend

A single JSON blob is stored under the key `transition-tracker-data`, shaped like this:

```json
{
  "learning": [
    {
      "id": "l1",
      "title": "Designing Data-Intensive Applications — Martin Kleppmann",
      "url": "",
      "status": "not_started",
      "subItems": [
        { "id": "sub_123", "title": "Chapter 1: Reliable, Scalable, Maintainable Applications", "url": "", "done": false }
      ]
    }
  ],
  "systemDesign": [ /* same item shape */ ],
  "coding": [ /* same item shape */ ],
  "leadership": [ /* same item shape */ ]
}
```

- Top-level keys are fixed categories: `learning`, `systemDesign`, `coding`, `leadership`.
- Each item has: `id`, `title`, `url` (optional), `status` (`not_started` | `in_progress` | `done` — only meaningful when `subItems` is empty, since it's auto-derived otherwise), `subItems` (array).
- Each sub-item has: `id`, `title`, `url` (optional), `done` (boolean).

## What to build

1. **A minimal local backend** (Node.js + Express) that persists this JSON blob to a file on disk (e.g. `data.json` via a simple file-based store, or `lowdb` — pick whichever is simplest and has the fewest dependencies). No database server, no auth, no cloud — this is a single-user local tool.

2. **Two REST endpoints** that mirror the shape the frontend already expects:
   - `GET /api/data` → returns the full JSON blob (if none exists yet, initialize with the default seed data currently hardcoded in `transition-tracker.html`'s `DEFAULT_DATA` constant, and copy that default into the backend too).
   - `PUT /api/data` → accepts the full JSON blob in the request body and overwrites the stored file. (The frontend already re-saves the *entire* blob on every change, so a full-overwrite endpoint is sufficient — no need for granular per-item endpoints.)

3. **Modify `transition-tracker.html`** so it talks to this backend instead of `window.storage`:
   - Replace the `loadData()` function's `window.storage.get(...)` call with a `fetch('/api/data')` call.
   - Replace the `saveData()` function's `window.storage.set(...)` call with a `fetch('/api/data', { method: 'PUT', body: JSON.stringify(data), headers: {'Content-Type': 'application/json'} })` call.
   - Keep everything else in the file — all the rendering logic, styling, sub-item/bulk-add/continue-strip behavior — exactly as is. Do not redesign the UI.
   - Remove the `try/catch` fallback that seeds `DEFAULT_DATA` client-side if the backend already handles seeding on first run — but keep a client-side error message (e.g. a small banner) if the fetch fails, so it's clear if the backend isn't running.

4. **Serve the frontend from the same backend** (Express `static` middleware) so I can run one command and open `http://localhost:3000` to get the whole app — no separate frontend server needed.

5. **Project setup:**
   - `package.json` with a `start` script (`node server.js` or similar).
   - Clear, short `README.md`: how to install (`npm install`), how to run (`npm start`), what port it runs on, and where the data file lives on disk.
   - `.gitignore` for `node_modules` and the data file if I don't want to commit my actual progress data.

## Constraints

- Keep dependencies minimal — Express plus at most one small JSON-storage helper. No ORMs, no build step, no TypeScript compilation — plain Node.js is fine.
- Single user, localhost only — no auth, no multi-user concerns, no HTTPS setup needed.
- Don't change the visual design, the category structure, or any UI behavior in `transition-tracker.html` beyond swapping the storage calls.
- After building, verify end-to-end: start the server, load the page, add an item, refresh the page, and confirm the item persisted (i.e. it survived a server restart by checking the data file on disk).

## Deliverable

A working local app I can run with `npm install && npm start`, with my existing tracker UI unchanged and a real file-backed persistence layer behind it.
