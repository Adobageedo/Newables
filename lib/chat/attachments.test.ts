import { describe, expect, it } from "vitest";
import { unsupportedAttachments, withoutFiles } from "./attachments";

describe("unsupportedAttachments", () => {
  it("flags markdown and keeps images and PDF", () => {
    const message = {
      id: "m1",
      role: "user" as const,
      parts: [
        { type: "text" as const, text: "see files" },
        { type: "file" as const, mediaType: "image/png", url: "data:," },
        { type: "file" as const, mediaType: "application/pdf", url: "data:," },
        { type: "file" as const, mediaType: "text/markdown", url: "data:," },
      ],
    };
    expect(unsupportedAttachments(message)).toEqual(["text/markdown"]);
  });
});

describe("withoutFiles", () => {
  it("replaces each file with its name and keeps the text", () => {
    const stored = withoutFiles({
      id: "m1",
      role: "user",
      parts: [
        { type: "text", text: "what is this chart?" },
        {
          type: "file",
          mediaType: "image/png",
          filename: "graph.png",
          url: "data:image/png;base64,AAAA",
        },
      ],
    });
    expect(stored.parts).toEqual([
      { type: "text", text: "what is this chart?" },
      { type: "text", text: "[Pièce jointe non conservée : graph.png]" },
    ]);
    expect(JSON.stringify(stored)).not.toContain("base64");
  });
});
