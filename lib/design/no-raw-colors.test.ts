import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Design tokens live in one file. This guard fails when a raw colour shows up
// anywhere else, so the design system cannot drift silently (DESIGN.md).
const TOKENS_FILE = join("app", "styles", "tokens.css");
const ROOTS = ["app", "components", "lib"];

const RAW_COLOR = [
  /#[0-9a-f]{3,8}\b/i, // hex
  /\b(oklch|oklab|rgba?|hsla?)\(/, // colour functions
  // Tailwind palette hues (black / white stay allowed for scrims and overlays)
  /\b(bg|text|border|ring|fill|stroke|outline|decoration|from|to|via)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/,
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(tsx?|css)$/.test(file) && !file.endsWith(".test.ts"))
    .map((file) => join(dir, file));
}

describe("design tokens", () => {
  it("keeps raw colours in app/styles/tokens.css only", () => {
    const offenders = ROOTS.flatMap(sourceFiles)
      .filter((file) => file !== TOKENS_FILE)
      .flatMap((file) =>
        readFileSync(file, "utf8")
          .split("\n")
          .map((line, i) => ({ file, line: i + 1, text: line }))
          .filter(({ text }) => RAW_COLOR.some((re) => re.test(text))),
      )
      .map(({ file, line, text }) => `${file}:${line}  ${text.trim()}`);
    expect(offenders).toEqual([]);
  });
});
