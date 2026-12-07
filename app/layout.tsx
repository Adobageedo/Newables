import type { Metadata } from "next";
import { TooltipProvider } from "@/components/ui/tooltip";
import { fontVariables } from "./fonts";
import "./globals.css";

const title = "Newable · Assistant météo";
const description =
  "Posez une question sur la météo d'un lieu et d'une période, recevez la réponse en graphique.";

// Social previews need absolute URLs. Vercel sets this variable on every
// deployment (domain without protocol); locally we fall back to the dev server.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

// Icons and the share image come from file conventions in app/
// (favicon.ico, icon.png, apple-icon.png, opengraph-image.png).
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: "%s · Newable" },
  description,
  applicationName: "Newable",
  openGraph: {
    type: "website",
    siteName: "Newable",
    locale: "fr_FR",
    title,
    description,
    url: "/",
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Font variables on <html>: app/styles/tokens.css reads them in :root.
    <html lang="fr" className={fontVariables}>
      <body>
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
