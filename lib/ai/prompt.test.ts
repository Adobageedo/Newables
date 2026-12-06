import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "./prompt";

describe("buildSystemPrompt", () => {
  it("states today's date and weekday", () => {
    const prompt = buildSystemPrompt(new Date("2026-12-06T12:00:00Z"));
    expect(prompt).toContain("2026-12-06");
    expect(prompt).toContain("Sunday");
  });
});

describe("buildSystemPrompt window", () => {
  it("states the supported date window", () => {
    const prompt = buildSystemPrompt(new Date("2026-12-06T12:00:00Z"));
    expect(prompt).toContain("1940-01-01");
    expect(prompt).toContain("2026-12-21");
  });
});

describe("buildSystemPrompt scope", () => {
  it("lists the supported variables and how to refuse the rest", () => {
    const prompt = buildSystemPrompt(new Date("2026-12-06T12:00:00Z"));
    expect(prompt).toContain("température, température max");
    expect(prompt).toContain("only answer weather questions");
    expect(prompt).toContain("Mixed request");
  });
});

describe("buildSystemPrompt language and places", () => {
  it("asks for the title in the user's language, places in Latin script, no text before the tool", () => {
    const prompt = buildSystemPrompt(new Date("2026-12-06T12:00:00Z"));
    expect(prompt).toContain(
      "chart title in the language of the user's last message",
    );
    expect(prompt).toContain("Latin script");
    expect(prompt).toContain("write nothing before it");
    expect(prompt).toContain("even on a Sunday");
  });
});
