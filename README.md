# comment-loop

Pin plain-language comments onto live DOM elements while your React app runs, save
them to disk, then run a Claude Code skill that edits the source each comment points
at. **Comment → run skill → code fixed.**

Vite + React (18) for v1.

## Install

> Not published to npm yet — install from a local tarball.

In the comment-loop folder, build and pack it:

```bash
npm run build
npm pack          # produces comment-loop-0.1.0.tgz
```

Then in the project you want to use it in:

```bash
npm install -D /absolute/path/to/comment-loop/comment-loop-0.1.0.tgz
npx comment-loop init
```

Once it's on npm this becomes `npm install -D comment-loop`.

`init` creates `.comments/comments.json`, installs the `address-comments` skill into
`.claude/skills/`, and adds `commentLoop()` to your `vite.config`.

Then add the overlay at your app root (dev only — it renders nothing in production):

```tsx
import { CommentLayer } from "comment-loop";

createRoot(document.getElementById("root")!).render(
  <>
    <App />
    <CommentLayer />
  </>,
);
```

## Use

1. Run your dev server.
2. Click **💬 Comment**, hover to highlight an element, click it, type the change you
   want, save. It's written to `.comments/comments.json`.
3. In Claude Code, run the **address-comments** skill (e.g. "address my comments"). It
   edits the source each open comment points at and marks it resolved.

## How anchoring works

On click, comment-loop walks the React fiber to find the JSX source location
(`file:line`, populated by `@vitejs/plugin-react` in dev). If that's unavailable it
falls back to a CSS selector + element text, and the skill greps for the source.

## API

- `<CommentLayer enabled? endpoint? />` — the overlay. `enabled` defaults to
  `NODE_ENV !== "production"`; `endpoint` defaults to `/__comments`.
- `commentLoop({ file? })` (from `comment-loop/plugin`) — Vite plugin; `file` defaults
  to `.comments/comments.json`.

## Limitations (v1)

- Vite only.
- React 18 for source resolution — on React 19 (`_debugSource` removed) comments fall
  back to the DOM selector.
- No screenshots; dev-server endpoint has no auth (`apply: 'serve'` only).
