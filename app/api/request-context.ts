/**
 * Refuses cross-origin browser requests (CSRF) on the routes that write or
 * call the model, so another site cannot use a signed-in visitor's session.
 * Not authentication: every route also checks the Supabase session (401).
 * Requests without these headers (curl, scripts) pass here and stop there.
 */
export function isAllowedRequestContext(req: Request) {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite !== null) {
    return fetchSite === "same-origin" || fetchSite === "none";
  }

  const origin = req.headers.get("origin");
  if (origin === null) return true;

  try {
    return new URL(origin).origin === new URL(req.url).origin;
  } catch {
    return false;
  }
}
