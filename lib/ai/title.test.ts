import { describe, expect, it } from "vitest";
import type { MessageRow } from "@/lib/chat/types";
import { cleanTitle, fallbackTitle, firstUserText } from "./title";

const row = (
  id: string,
  parentId: string | null,
  role: MessageRow["role"],
  text: string,
): MessageRow => ({
  threadId: "t1",
  id,
  parentId,
  role,
  format: "ai-sdk/v6",
  content: { role, parts: [{ type: "text", text }] },
  createdAt: "2026-12-06T00:00:00Z",
});

describe("firstUserText", () => {
  it("returns the root user message, not a later one", () => {
    const rows = [
      row("u1", null, "user", "  Météo à   Lyon ? "),
      row("a1", "u1", "assistant", "Il fait beau."),
      row("u2", "a1", "user", "Et à Paris ?"),
    ];
    expect(firstUserText(rows)).toBe("Météo à Lyon ?");
  });

  it("returns null while no user message is saved", () => {
    expect(firstUserText([])).toBeNull();
  });

  it("ignores non-text parts and caps the length", () => {
    const long = row("u1", null, "user", "a".repeat(2000));
    long.content.parts = [
      { type: "file" },
      { type: "text", text: "x".repeat(2000) },
    ];
    expect(firstUserText([long])).toHaveLength(500);
  });
});

describe("cleanTitle", () => {
  it("strips quotes, final punctuation and extra lines", () => {
    expect(cleanTitle('"Températures à Lyon."\nAutre ligne')).toBe(
      "Températures à Lyon",
    );
    expect(cleanTitle("« Pluie à Brest » ")).toBe("Pluie à Brest");
  });

  it("caps the length", () => {
    expect(cleanTitle("x".repeat(200))).toHaveLength(60);
  });
});

describe("fallbackTitle", () => {
  it("keeps short text and cuts long text with an ellipsis", () => {
    expect(fallbackTitle("Météo Lyon")).toBe("Météo Lyon");
    expect(fallbackTitle("a".repeat(50))).toBe(`${"a".repeat(40)}…`);
  });
});
