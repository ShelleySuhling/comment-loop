import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { readComments, upsertComment, markResolved } from "../src/store";
import type { Comment } from "../src/types";

function mkComment(id: string, over: Partial<Comment> = {}): Comment {
  return {
    id,
    text: "do a thing",
    status: "open",
    createdAt: "2026-06-29T00:00:00.000Z",
    route: "/",
    source: null,
    dom: { selector: "button", tag: "BUTTON", text: "x" },
    resolution: null,
    ...over,
  };
}

let dir: string;
let file: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "cl-"));
  file = join(dir, "comments.json");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("store", () => {
  it("returns [] when file is missing", () => {
    expect(readComments(file)).toEqual([]);
  });

  it("appends new comments", () => {
    upsertComment(file, mkComment("a"));
    upsertComment(file, mkComment("b"));
    expect(readComments(file).map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("upserts by id instead of duplicating", () => {
    upsertComment(file, mkComment("a", { text: "first" }));
    upsertComment(file, mkComment("a", { text: "second" }));
    const all = readComments(file);
    expect(all).toHaveLength(1);
    expect(all[0].text).toBe("second");
  });

  it("marks resolved without deleting", () => {
    upsertComment(file, mkComment("a"));
    markResolved(file, "a", "done it");
    const [c] = readComments(file);
    expect(c.status).toBe("resolved");
    expect(c.resolution).toBe("done it");
  });
});
