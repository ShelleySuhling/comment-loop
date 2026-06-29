import type { CommentSource } from "./types";

// React stashes its fiber on the DOM node under a randomized key.
function getFiber(node: Element): any {
  const key = Object.keys(node).find(
    (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$"),
  );
  return key ? (node as any)[key] : null;
}

function relativize(file: string): string {
  // Vite/babel give absolute paths; trim the project root so the skill gets a
  // repo-relative path. We don't know the root here, so strip up to /src/.
  const idx = file.lastIndexOf("/src/");
  return idx >= 0 ? file.slice(idx + 1) : file;
}

// Walk the fiber tree from the clicked node up to the nearest JSX source.
// _debugSource is populated by @vitejs/plugin-react in dev on React 18.
// ponytail: React 19 removed _debugSource — returns null there, skill uses DOM
// fallback. Upgrade path: babel plugin injecting data-source attributes.
export function resolveSource(node: Element): CommentSource | null {
  let fiber = getFiber(node);
  while (fiber) {
    const src = fiber._debugSource;
    if (src && src.fileName) {
      return {
        file: relativize(src.fileName),
        line: src.lineNumber,
        column: src.columnNumber ?? null,
      };
    }
    fiber = fiber._debugOwner ?? fiber.return;
  }
  return null;
}
