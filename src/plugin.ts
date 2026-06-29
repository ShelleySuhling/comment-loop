import { resolve } from "path";
import type { Plugin } from "vite";
import { readComments, upsertComment } from "./store";
import type { Comment } from "./types";

export interface CommentLoopOptions {
  /** Where comments are written, relative to project root. */
  file?: string;
}

// Dev-only Vite plugin: serves GET/POST /__comments backed by a JSON file.
export function commentLoop(opts: CommentLoopOptions = {}): Plugin {
  let file = opts.file ?? ".comments/comments.json";
  return {
    name: "comment-loop",
    apply: "serve", // never runs in production builds
    configResolved(config) {
      file = resolve(config.root, opts.file ?? ".comments/comments.json");
    },
    configureServer(server) {
      server.middlewares.use("/__comments", (req, res) => {
        res.setHeader("Content-Type", "application/json");
        if (req.method === "GET") {
          res.end(JSON.stringify(readComments(file)));
          return;
        }
        if (req.method === "POST") {
          let body = "";
          req.on("data", (chunk) => (body += chunk));
          req.on("end", () => {
            try {
              const comment = JSON.parse(body) as Comment;
              upsertComment(file, comment);
              res.statusCode = 200;
              res.end(JSON.stringify({ ok: true }));
            } catch (e) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: String(e) }));
            }
          });
          return;
        }
        res.statusCode = 405;
        res.end();
      });
    },
  };
}
