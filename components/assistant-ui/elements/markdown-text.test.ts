import { TextMessagePartProvider } from "@assistant-ui/react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MarkdownText } from "./markdown-text";

// The real component the thread uses, fed with a finished text part.
const render = (text: string) =>
  renderToStaticMarkup(
    createElement(
      TextMessagePartProvider,
      { text },
      createElement(MarkdownText),
    ),
  );

describe("MarkdownText (untrusted model output)", () => {
  it("renders ordinary markdown", () => {
    expect(render("**Lyon** : 6 °C")).toMatch(/<strong[^>]*>Lyon<\/strong>/);
  });

  it("drops raw HTML", () => {
    const html = render(
      '<script>alert(1)</script>\n\nTexte <img src="x" onerror="alert(1)"> ok',
    );
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("onerror");
    expect(html).toContain("ok");
  });

  it("never loads an image chosen by the model", () => {
    const html = render("Voici ![](https://evil.example/x.png?q=secret)");
    expect(html).toContain("Voici");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("evil.example");
  });

  it("removes javascript: links and opens others safely", () => {
    const bad = render("[cliquer](javascript:alert(1))");
    expect(bad).toContain("cliquer");
    expect(bad).not.toContain("javascript:");
    const link = render("[Open-Meteo](https://open-meteo.com)");
    expect(link).toContain('href="https://open-meteo.com"');
    expect(link).toContain('rel="noopener noreferrer nofollow"');
    expect(link).toContain('target="_blank"');
  });
});
