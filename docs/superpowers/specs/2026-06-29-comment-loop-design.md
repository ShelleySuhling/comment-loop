# comment-loop — design spec

**Date:** 2026-06-29
**Status:** approved

## What it is

A React dev tool, shipped as the npm package `comment-loop`, that lets you pin
plain-language comments onto live DOM elements while your app runs, saves them to
disk, then runs a Claude Code skill that reads those comments and edits the source
they point at. The loop: **comment → run skill → code fixed → comment marked
resolved.**

## Pieces shipped

One package exporting:

- `<CommentLayer />` — dev-only React overlay (the commenting UI). Renders nothing
  in production.
- `commentLoop()` — Vite plugin. Adds a dev-only `POST /__comments` endpoint that
  appends to a JSON file on disk. `apply: 'serve'` so it never touches prod builds.
- `npx comment-loop init` — copies the skill into `.claude/skills/`, adds
  `commentLoop()` to `vite.config`, creates `.comments/`.
- `skill/SKILL.md` — the `address-comments` skill, installed by `init`.

Target: **Vite + React (18)**. Other bundlers / React 19 source resolution are out
of scope for v1 (see Limitations).

## Consuming project after `init`

```
vite.config.ts            // commentLoop() added to plugins[]
.comments/comments.json   // created empty
.claude/skills/address-comments/SKILL.md
src/main.tsx              // user adds <CommentLayer/> at root — documented, not auto-edited
```

## Data flow

Capture:
1. Toggle comment mode in the overlay → hover highlights the element under the cursor.
2. Click → walk the React fiber from that DOM node to the nearest `_debugSource`
   → `{ file, line, column }`. `@vitejs/plugin-react` populates `_debugSource` in dev.
3. Compute a DOM fallback: CSS selector + tag + trimmed text.
4. Type comment, save → `POST /__comments` → plugin upserts into `.comments/comments.json`.

## Comment schema

```json
{
  "id": "c_abc123",
  "text": "this button should be disabled while loading",
  "status": "open",
  "createdAt": "2026-06-29T12:00:00.000Z",
  "route": "/dashboard",
  "source": { "file": "src/Button.tsx", "line": 42, "column": 6 },
  "dom": { "selector": "button.primary", "tag": "BUTTON", "text": "Submit" },
  "resolution": null
}
```

- `source` is `null` when the fiber carries no debug info → skill falls back to `dom`.
- `status`: `"open"` → `"resolved"`. Resolved comments stay in the file (audit trail);
  `resolution` holds a one-line note.

## The skill (`address-comments`)

When run:
1. Read `.comments/comments.json`; take all `status: "open"`.
2. For each, open `source.file` near `source.line` (or grep `dom.selector` / `dom.text`
   when `source` is null) and make the requested edit.
3. Mark that comment `"resolved"` with a one-line `resolution`. Never re-touch resolved ones.
4. Report per-comment what changed; leave anything it can't action `open` with a reason.

Plain Claude Code skill — reads files, edits source, rewrites the JSON. No runtime.

## Structure

```
comment-loop/
  src/
    CommentLayer.tsx   // overlay UI + capture
    fiber.ts           // walk fiber → _debugSource
    selector.ts        // DOM fallback selector
    plugin.ts          // commentLoop() Vite plugin + POST /__comments
    store.ts           // read/upsert/resolve .comments/comments.json
    types.ts           // Comment type
    index.ts           // browser export (CommentLayer)
  bin/init.ts          // npx comment-loop init
  skill/SKILL.md       // address-comments skill, copied by init
  test/                // selector, fiber, store (vitest + jsdom)
```

`package.json` exports: `.` → CommentLayer (browser), `./plugin` → commentLoop (node).
`bin` → init.

## Testing

Pure logic only for v1 (no browser-driver e2e):
- `selector.ts` — stable selector for a known jsdom tree.
- `fiber.ts` — resolves `_debugSource`, returns `null` when absent.
- `store.ts` — append, upsert-by-id, mark-resolved-not-deleted.

`CommentLayer`'s live overlay and the Vite middleware are verified by hand.

## Limitations (v1, deliberate)

- **Vite only.** Next/Webpack adapters later if asked.
- **React 18 source resolution.** React 19 removed `_debugSource`; there, `source` is
  `null` and the skill uses the DOM fallback. Upgrade path: a babel plugin that injects
  `data-source` attributes.
- **No screenshots** attached to comments.
- **No auth on the endpoint** — dev-server only, `apply: 'serve'`.
