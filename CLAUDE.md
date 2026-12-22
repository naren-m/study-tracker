# CLAUDE.md

Single-user study tracker: `transition-tracker.html` (vanilla JS, no build) served by a small Express app in
`server.js`. State is one JSON blob in `$DATA_DIR/data.json`. There are no tests or lint tooling yet.

`claude-code-backend-prompt.md` is the original spec for the backend. The backend is built now, so treat the spec
as history, not requirements.

## Invariants

- An item's stored `status` only counts when it has no `subItems`. With sub-items, `computedStatus()` derives it
  from the sub-items and the stored field goes stale. Any code that reads or migrates items must use the derivation.
- The four categories (`learning`, `systemDesign`, `coding`, `leadership`) are listed in three places:
  `CATEGORY_META` in the HTML, plus `CATEGORIES` and `DEFAULT_DATA` in `server.js`. Change them together.
  `PUT /api/data` rejects a blob missing any listed category, so the server and the page must agree.
- The page always PUTs the whole blob, and the server overwrites the file. Keep writes atomic (tmp file, `.bak`,
  `rename`) so a crash never leaves a truncated `data.json`.
- URLs reach `href` only through `safeUrl()`. `escapeHtml` does not stop a `javascript:` scheme in an attribute.

## Verify a change

`npm start`, open `http://localhost:3000`, add an item, reload, restart the server, and confirm the item is still
in `data.json`.
