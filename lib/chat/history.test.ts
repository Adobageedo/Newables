import { describe, expect, it } from "vitest";
import { branchUpTo, rowToUIMessage, uiMessageToRow } from "./history";
import type { MessageRow } from "./types";

const row = (id: string, parentId: string | null): MessageRow => ({
  threadId: "t1",
  id,
  parentId,
  role: "user",
  format: "ai-sdk/v6",
  content: { role: "user", parts: [{ type: "text", text: id }] },
  createdAt: "2026-12-06T00:00:00Z",
});

describe("branchUpTo", () => {
  // u1 -> a1 -> u2 -> a2, and an edit of u2 creates u2b -> a2b
  const rows = [
    row("u1", null),
    row("a1", "u1"),
    row("u2", "a1"),
    row("a2", "u2"),
    row("u2b", "a1"),
    row("a2b", "u2b"),
  ];

  it("returns the chain from the root to the leaf", () => {
    expect(branchUpTo(rows, "a2").map((r) => r.id)).toEqual([
      "u1",
      "a1",
      "u2",
      "a2",
    ]);
  });

  it("follows only the requested branch", () => {
    expect(branchUpTo(rows, "u2b").map((r) => r.id)).toEqual([
      "u1",
      "a1",
      "u2b",
    ]);
  });

  it("returns nothing for an unknown leaf", () => {
    expect(branchUpTo(rows, "nope")).toEqual([]);
  });

  it("stops on a cycle instead of looping", () => {
    const cyclic = [row("x", "y"), row("y", "x")];
    expect(branchUpTo(cyclic, "x").map((r) => r.id)).toEqual(["y", "x"]);
  });
});

describe("message <-> row", () => {
  it("round-trips a UIMessage without storing its id in content", () => {
    const message = {
      id: "m1",
      role: "user" as const,
      parts: [{ type: "text" as const, text: "hello" }],
    };
    const stored = uiMessageToRow("t1", message, null);
    expect(stored.content).not.toHaveProperty("id");
    expect(stored.format).toBe("ai-sdk/v6");
    expect(rowToUIMessage({ ...stored, createdAt: "" })).toEqual(message);
  });
});
