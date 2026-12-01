import { describe, expect, it } from "vitest";
import { transformLegacyCss } from "./legacy-css-colors";

describe("Windows 7 Chrome 109 legacy CSS color transform", () => {
  it("converts oklch tokens to sRGB rgba and emits -rgb/-alpha channel variables", () => {
    const input = `:root { --ink: oklch(0.11 0.025 258); --primary: oklch(0.84 0.16 80); }`;
    const out = transformLegacyCss(input);
    expect(out).not.toContain("oklch(");
    expect(out).toContain("--ink-rgb:");
    expect(out).toContain("--primary-rgb:");
    expect(out).toContain("--primary-alpha: 1");
  });

  it("unwraps Tailwind v4 @supports color-mix blocks into sRGB rgba(var(--*-rgb), ...)", () => {
    const input = `.border-accent\\/40 {
      border-color: var(--accent);
      @supports (color: color-mix(in lab, red, red)) {
        border-color: color-mix(in oklab, var(--accent) 40%, transparent);
      }
    }`;
    const out = transformLegacyCss(input);
    expect(out).not.toContain("@supports");
    expect(out).not.toContain("color-mix(");
    expect(out).toContain("rgba(var(--accent-rgb), calc(var(--accent-alpha, 1) * 0.4))");
  });

  it("strips gradient oklab hints and replaces calc(infinity * 1px) for Chrome 109", () => {
    const input = `.pill { border-radius: calc(infinity * 1px); background: linear-gradient(to top in oklab, var(--background), transparent); }`;
    const out = transformLegacyCss(input);
    expect(out).toContain("border-radius: 9999px");
    expect(out).not.toContain("in oklab");
  });

  it("safely ignores non-color CSS functions like cubic-bezier without crashing", () => {
    const input = `:root { --ease-out: cubic-bezier(0, 0, 0.2, 1); --primary: oklch(0.84 0.16 80); }`;
    const out = transformLegacyCss(input);
    expect(out).toContain("--ease-out: cubic-bezier(0, 0, 0.2, 1)");
    expect(out).toContain("--primary-rgb:");
  });
});