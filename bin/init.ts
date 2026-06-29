#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, mkdirSync, cpSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const root = process.cwd();
const pkgDir = dirname(dirname(fileURLToPath(import.meta.url))); // package root

function log(s: string) {
  console.log(`[comment-loop] ${s}`);
}

// 1. .comments/comments.json
const commentsDir = resolve(root, ".comments");
const commentsFile = resolve(commentsDir, "comments.json");
if (!existsSync(commentsFile)) {
  mkdirSync(commentsDir, { recursive: true });
  writeFileSync(commentsFile, "[]\n");
  log("created .comments/comments.json");
} else {
  log(".comments/comments.json already exists");
}

// 2. copy skill
const skillDest = resolve(root, ".claude/skills/address-comments");
if (!existsSync(skillDest)) {
  mkdirSync(skillDest, { recursive: true });
  cpSync(resolve(pkgDir, "skill/SKILL.md"), resolve(skillDest, "SKILL.md"));
  log("installed skill → .claude/skills/address-comments/SKILL.md");
} else {
  log("skill already installed");
}

// 3. patch vite config (best-effort; just add import + plugin if missing)
const viteConfig = ["vite.config.ts", "vite.config.js", "vite.config.mjs"]
  .map((f) => resolve(root, f))
  .find(existsSync);

if (!viteConfig) {
  log("no vite.config found — add commentLoop() to your plugins manually");
} else {
  let src = readFileSync(viteConfig, "utf8");
  if (src.includes("comment-loop/plugin")) {
    log("vite config already wired");
  } else {
    src = `import { commentLoop } from "comment-loop/plugin";\n` + src;
    // insert into the first plugins: [ ... ] array
    const m = src.match(/plugins\s*:\s*\[/);
    if (m) {
      const at = m.index! + m[0].length;
      src = src.slice(0, at) + "commentLoop(), " + src.slice(at);
      writeFileSync(viteConfig, src);
      log(`wired commentLoop() into ${viteConfig.replace(root + "/", "")}`);
    } else {
      log("couldn't find plugins[] — add commentLoop() manually");
    }
  }
}

log("done. Add <CommentLayer /> to your app root, then run your dev server.");
