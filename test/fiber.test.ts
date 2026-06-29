import { describe, it, expect } from "vitest";
import { resolveSource } from "../src/fiber";

// Fake a DOM node carrying a React fiber, like React attaches in dev.
function withFiber(fiber: any): Element {
  const el = document.createElement("div");
  (el as any).__reactFiber$abc = fiber;
  return el;
}

describe("resolveSource", () => {
  it("reads _debugSource on the node's own fiber", () => {
    const el = withFiber({
      _debugSource: { fileName: "/repo/src/Button.tsx", lineNumber: 42, columnNumber: 6 },
    });
    expect(resolveSource(el)).toEqual({ file: "src/Button.tsx", line: 42, column: 6 });
  });

  it("walks up via return until it finds a source", () => {
    const parent = { _debugSource: { fileName: "/x/src/App.tsx", lineNumber: 3, columnNumber: 1 } };
    const el = withFiber({ _debugSource: null, return: parent });
    expect(resolveSource(el)).toEqual({ file: "src/App.tsx", line: 3, column: 1 });
  });

  it("returns null when no fiber has debug info", () => {
    const el = withFiber({ _debugSource: null, return: null });
    expect(resolveSource(el)).toBeNull();
  });

  it("returns null when there is no fiber at all", () => {
    expect(resolveSource(document.createElement("div"))).toBeNull();
  });
});
