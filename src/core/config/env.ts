function trimSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

const siteOrigin = trimSlash(process.env.EXPO_PUBLIC_SITE_ORIGIN ?? 'https://esimrules.com');

export const env = {
  /** The website. Serves page markdown, the /pay/* checkout API and countries.json. */
  siteOrigin,
  /** Versioned app API (accounts). See docs/api/auth-api.md — not deployed yet. */
  appApiBaseUrl: trimSlash(process.env.EXPO_PUBLIC_APP_API_URL ?? `${siteOrigin}/api/v1`),
  supportEmail: 'support@esimrules.com',
  requestTimeoutMs: 15_000,
} as const;
