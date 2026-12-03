/** Canonical public origin, used for metadata, robots.txt and the sitemap. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://trydownbeat.app").replace(/\/$/, "");
