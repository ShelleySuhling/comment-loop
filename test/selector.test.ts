import { describe, it, expect, beforeEach } from "vitest";
import { cssSelector } from "../src/selector";

describe("cssSelector", () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <main>
        <section id="panel">
          <button class="primary">A</button>
          <button class="primary">B</button>
        </section>
      </main>`;
  });

  it("uses id when present", () => {
    const el = document.getElementById("panel")!;
    expect(cssSelector(el)).toBe("#panel");
  });

  it("disambiguates siblings with nth-of-type and anchors at nearest id", () => {
    const second = document.querySelectorAll("button")[1];
    expect(cssSelector(second)).toBe("#panel > button:nth-of-type(2)");
  });

  it("resolves to the clicked element, not a sibling", () => {
    const first = document.querySelectorAll("button")[0];
    const sel = cssSelector(first);
    expect(document.querySelector(sel)).toBe(first);
  });
});
