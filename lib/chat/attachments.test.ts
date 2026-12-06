import { describe, expect, it } from "vitest";
import { unsupportedAttachments } from "./attachments";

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
