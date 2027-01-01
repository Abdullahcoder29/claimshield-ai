/**
 * Reject browser mutations originating from another site.
 * Requests without browser Origin metadata remain usable for non-browser clients;
 * authentication is still enforced by middleware.
 */
export function isAllowedMutationOrigin(
  origin: string | null,
  fetchSite: string | null,
  expectedOrigin: string
): boolean {
  if (fetchSite?.toLowerCase() === "cross-site") return false;
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(expectedOrigin).origin;
  } catch {
    return false;
  }
}
