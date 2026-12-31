import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");

function colour(name: string): string {
  const value = css.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
  if (!value) throw new Error(`--${name} is not defined`);
  const reference = value.match(/^var\(--([\w-]+)\)$/)?.[1];
  return reference ? colour(reference) : value;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(colour(a)), luminance(colour(b))].sort(
    (x, y) => y - x,
  );
  return (light + 0.05) / (dark + 0.05);
}

describe("theme contrast", () => {
  it.each([
    ["foreground", "background"],
    ["foreground", "muted"],
    ["primary-foreground", "primary"],
    ["secondary-foreground", "secondary"],
    ["accent-foreground", "accent"],
    ["destructive", "background"],
    ["brand-accent-foreground", "brand-accent"],
  ])("%s on %s meets WCAG AA for text", (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });

  // The original site's colours, kept on purpose. They miss AA for small text.
  it("muted text and teal links stay readable at large sizes", () => {
    expect(contrast("muted-foreground", "background")).toBeGreaterThan(3);
    expect(contrast("brand-teal", "primary")).toBeGreaterThanOrEqual(4.5);
  });
});
