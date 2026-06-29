import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { dirname } from "path";
import type { Comment } from "./types";

export function readComments(file: string): Comment[] {
  if (!existsSync(file)) return [];
  const raw = readFileSync(file, "utf8").trim();
  return raw ? JSON.parse(raw) : [];
}

function write(file: string, comments: Comment[]): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(comments, null, 2) + "\n");
}

// Upsert by id so re-posting the same comment (retries) doesn't duplicate it.
export function upsertComment(file: string, c: Comment): Comment[] {
  const all = readComments(file);
  const i = all.findIndex((x) => x.id === c.id);
  if (i >= 0) all[i] = c;
  else all.push(c);
  write(file, all);
  return all;
}

export function markResolved(file: string, id: string, resolution: string): Comment[] {
  const all = readComments(file);
  const c = all.find((x) => x.id === id);
  if (c) {
    c.status = "resolved";
    c.resolution = resolution;
    write(file, all);
  }
  return all;
}
