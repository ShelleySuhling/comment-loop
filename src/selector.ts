// CSS.escape isn't in every jsdom build; escape what matters for ids/selectors.
const esc = (s: string): string =>
  typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s.replace(/([^\w-])/g, "\\$1");

// Build a reasonably stable CSS selector for an element, used as the DOM
// fallback when React source location isn't available.
export function cssSelector(el: Element): string {
  if (el.id) return `#${esc(el.id)}`;

  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node.nodeType === 1 && node.tagName !== "BODY" && node.tagName !== "HTML") {
    if (node.id) {
      parts.unshift(`#${esc(node.id)}`);
      break; // an id is unique enough to anchor the rest of the path
    }
    let part = node.tagName.toLowerCase();
    const parent: Element | null = node.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter((c) => c.tagName === node!.tagName);
      if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(node) + 1})`;
    }
    parts.unshift(part);
    node = node.parentElement;
  }
  return parts.join(" > ");
}
