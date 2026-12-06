import { describe, expect, it } from "vitest";
import type { MessageRow } from "@/lib/chat/types";
import { buildTranscript, parseSuggestions } from "./suggestions";

const row = (
  id: string,
  role: MessageRow["role"],
  parts: unknown[],
): MessageRow => ({
  threadId: "t1",
  id,
  parentId: null,
  role,
  format: "ai-sdk/v6",
  content: { role, parts },
  createdAt: "2026-12-06T00:00:00Z",
});

const text = (value: string) => ({ type: "text", text: value });

describe("buildTranscript", () => {
  it("keeps the text of the last messages, with their role", () => {
    const branch = [
      row("u1", "user", [text("Météo à Lyon ?")]),
      row("a1", "assistant", [{ type: "data-chart" }, text("Il fera 12 °C.")]),
    ];
    expect(buildTranscript(branch)).toBe(
      "user: Météo à Lyon ?\nassistant: Il fera 12 °C.",
    );
  });

  it("skips messages without text and keeps only the last six", () => {
    const branch = Array.from({ length: 8 }, (_, i) =>
      row(`m${i}`, "user", [text(`q${i}`)]),
    );
    branch.push(row("a", "assistant", [{ type: "file" }]));
    expect(buildTranscript(branch).split("\n")).toEqual([
      "user: q3",
      "user: q4",
      "user: q5",
      "user: q6",
      "user: q7",
    ]);
  });
});

describe("parseSuggestions", () => {
  it("returns no suggestion when the model says NONE or nothing", () => {
    expect(parseSuggestions("NONE")).toEqual([]);
    expect(parseSuggestions("  \n")).toEqual([]);
  });

  it("returns one or several suggestions, cleaned", () => {
    expect(parseSuggestions("Et à Paris ?")).toEqual(["Et à Paris ?"]);
    expect(
      parseSuggestions('1. "Et à Paris ?"\n- Et le vent ?\n\n• Sur 30 jours ?'),
    ).toEqual(["Et à Paris ?", "Et le vent ?", "Sur 30 jours ?"]);
  });

  it("drops duplicates and too long lines, and keeps three at most", () => {
    const raw = ["A ?", "a ?", "x".repeat(200), "B ?", "C ?", "D ?"].join("\n");
    expect(parseSuggestions(raw)).toEqual(["A ?", "B ?", "C ?"]);
  });
});
