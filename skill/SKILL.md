---
name: address-comments
description: Use when the user wants to apply or address UI comments left with comment-loop — reads .comments/comments.json, edits the source each open comment points at, and marks it resolved. Triggers include "address the comments", "apply my comments", "run comment-loop", "fix the pinned comments".
---

# Address comments

Apply every open comment from comment-loop to the source code, then mark it resolved.

## Steps

1. Read `.comments/comments.json` from the project root. If it doesn't exist or has no
   `status: "open"` entries, tell the user there's nothing to address and stop.

2. For each open comment, in order:
   - **Locate the code.** If `source` is non-null, open `source.file` around `source.line`
     — that's the JSX that rendered the element. If `source` is null, find the element
     using `dom.selector`, `dom.tag`, and `dom.text` (grep the codebase for the text or a
     matching element).
   - **Make the change** the comment's `text` asks for. Use normal editing tools. The
     comment is plain language describing a desired change to that element — implement it
     faithfully. If it's ambiguous, make the most reasonable interpretation and note it in
     the resolution.
   - **If you genuinely can't action it** (location not found, request unclear or unsafe),
     leave it `open` and record why for the final report — do not mark it resolved.

3. After editing for a comment, update its entry in `.comments/comments.json`:
   - set `"status": "resolved"`
   - set `"resolution"` to a one-line summary of what you changed (e.g. `"added disabled
     state while loading in Button.tsx"`).
   Never delete comments and never re-touch ones already `resolved`.

4. Write the updated JSON back (preserve the array, 2-space indent).

5. Report a short summary: each comment id, what you changed, and list any you left open
   with the reason.

## Notes

- Edit source files, not the rendered DOM — `source` / `dom` only point you at the code.
- Resolved comments stay in the file as an audit trail. Re-running this skill only picks
  up comments still marked `open`.
