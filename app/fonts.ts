import { DM_Sans, JetBrains_Mono, Space_Grotesk } from "next/font/google";

// Newable's three typefaces (DESIGN.md). next/font needs TypeScript, so they
// live here; app/styles/tokens.css builds the font stacks from their CSS
// variables (--typeface-*), and app/globals.css maps those to font-sans /
// font-display / font-mono.
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  axes: ["opsz"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const fontVariables = [dmSans, spaceGrotesk, jetBrainsMono]
  .map((font) => font.variable)
  .join(" ");
