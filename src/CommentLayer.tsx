import React, { useCallback, useEffect, useRef, useState } from "react";
import { resolveSource } from "./fiber";
import { cssSelector } from "./selector";
import type { Comment, CommentDom, CommentSource } from "./types";

type Mode = "off" | "picking" | "composing";

interface Target {
  rect: DOMRect;
  source: CommentSource | null;
  dom: CommentDom;
}

const OWN = "data-comment-loop"; // marks our own UI so we never comment on ourselves

function captureTarget(el: Element): Target {
  return {
    rect: el.getBoundingClientRect(),
    source: resolveSource(el),
    dom: {
      selector: cssSelector(el),
      tag: el.tagName,
      text: (el.textContent ?? "").trim().slice(0, 80),
    },
  };
}

export interface CommentLayerProps {
  /** Force-enable/disable. Defaults to on outside production builds. */
  enabled?: boolean;
  /** Endpoint the Vite plugin serves. */
  endpoint?: string;
}

export function CommentLayer({ enabled, endpoint = "/__comments" }: CommentLayerProps) {
  const on = enabled ?? process.env.NODE_ENV !== "production";
  const [mode, setMode] = useState<Mode>("off");
  const [hover, setHover] = useState<DOMRect | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const elementAt = (x: number, y: number): Element | null => {
    const el = document.elementFromPoint(x, y);
    if (!el || el.closest(`[${OWN}]`)) return null; // ignore our own UI
    return el;
  };

  useEffect(() => {
    if (mode !== "picking") return;
    const move = (e: MouseEvent) => {
      const el = elementAt(e.clientX, e.clientY);
      setHover(el ? el.getBoundingClientRect() : null);
    };
    const click = (e: MouseEvent) => {
      const el = elementAt(e.clientX, e.clientY);
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      setTarget(captureTarget(el));
      setMode("composing");
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("click", click, true);
    };
  }, [mode]);

  useEffect(() => {
    if (mode === "composing") inputRef.current?.focus();
  }, [mode]);

  const reset = () => {
    setTarget(null);
    setText("");
    setHover(null);
    setMode("off");
  };

  const submit = useCallback(async () => {
    if (!target || !text.trim()) return;
    const comment: Comment = {
      id: "c_" + Math.random().toString(36).slice(2, 10),
      text: text.trim(),
      status: "open",
      createdAt: new Date().toISOString(),
      route: window.location.pathname,
      source: target.source,
      dom: target.dom,
      resolution: null,
    };
    try {
      await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(comment),
      });
    } catch (e) {
      console.error("[comment-loop] failed to save comment", e);
    }
    reset();
  }, [target, text, endpoint]);

  if (!on) return null;

  return (
    <div {...{ [OWN]: "" }}>
      {/* hover highlight */}
      {mode === "picking" && hover && (
        <div
          style={{
            position: "fixed",
            left: hover.left,
            top: hover.top,
            width: hover.width,
            height: hover.height,
            border: "2px solid #6c5ce7",
            background: "rgba(108,92,231,0.12)",
            pointerEvents: "none",
            zIndex: 2147483646,
          }}
        />
      )}

      {/* compose popover, anchored to the picked element */}
      {mode === "composing" && target && (
        <div
          {...{ [OWN]: "" }}
          style={{
            position: "fixed",
            left: Math.min(target.rect.left, window.innerWidth - 320),
            top: Math.min(target.rect.bottom + 6, window.innerHeight - 160),
            width: 300,
            background: "#1e1e2e",
            color: "#eee",
            padding: 10,
            borderRadius: 8,
            boxShadow: "0 6px 24px rgba(0,0,0,0.4)",
            zIndex: 2147483647,
            font: "13px system-ui, sans-serif",
          }}
        >
          <div style={{ opacity: 0.6, marginBottom: 6, fontSize: 11 }}>
            {target.source
              ? `${target.source.file}:${target.source.line}`
              : target.dom.selector}
          </div>
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
              if (e.key === "Escape") reset();
            }}
            placeholder="Describe the change… (⌘/Ctrl+Enter to save)"
            style={{
              width: "100%",
              height: 64,
              resize: "vertical",
              background: "#11111b",
              color: "#eee",
              border: "1px solid #333",
              borderRadius: 6,
              padding: 6,
              boxSizing: "border-box",
            }}
          />
          <div style={{ display: "flex", gap: 8, marginTop: 6, justifyContent: "flex-end" }}>
            <button onClick={reset} style={btn("#333")}>
              Cancel
            </button>
            <button onClick={submit} style={btn("#6c5ce7")}>
              Save
            </button>
          </div>
        </div>
      )}

      {/* toggle button */}
      <button
        {...{ [OWN]: "" }}
        onClick={() => setMode((m) => (m === "off" ? "picking" : "off"))}
        style={{
          position: "fixed",
          right: 16,
          bottom: 16,
          zIndex: 2147483647,
          padding: "10px 14px",
          borderRadius: 999,
          border: "none",
          cursor: "pointer",
          background: mode === "off" ? "#6c5ce7" : "#e74c3c",
          color: "#fff",
          font: "13px system-ui, sans-serif",
          boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
        }}
      >
        {mode === "off" ? "💬 Comment" : "✕ Done"}
      </button>
    </div>
  );
}

function btn(bg: string): React.CSSProperties {
  return {
    background: bg,
    color: "#fff",
    border: "none",
    borderRadius: 6,
    padding: "5px 10px",
    cursor: "pointer",
    font: "13px system-ui, sans-serif",
  };
}
