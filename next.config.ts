import { withAui } from "@assistant-ui/next";
import type { NextConfig } from "next";

/**
 * Security headers on every response. The app is never shown in a frame
 * (clickjacking), the browser keeps the declared content types, and other
 * sites only see our origin as referrer. A full script CSP would need a nonce
 * per request (dynamic rendering of every page): not worth it for this app,
 * whose model output is already rendered without HTML (JOURNAL D16).
 */
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withAui(nextConfig);
