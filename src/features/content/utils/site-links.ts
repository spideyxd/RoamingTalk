import type { Href } from 'expo-router';

import { env } from '@/core/config/env';

export type ResolvedLink =
  | { type: 'internal'; href: Href; path: string }
  | { type: 'external'; url: string }
  | { type: 'mail'; url: string }
  | { type: 'none' };

const TOOL_ROUTES = {
  'esim-check': '/tools/esim-check',
  'data-calculator': '/tools/data-calculator',
  'imei-fee-calculator': '/tools/imei-fee-calculator',
} as const;

/** Normalizes a site path to the `/a/b/` form used as the content key. */
export function normalizeSitePath(path: string): string {
  const clean = path.split(/[?#]/)[0] ?? '/';
  const segments = clean.split('/').filter(Boolean);
  return segments.length ? `/${segments.join('/')}/` : '/';
}

export function pageHref(sitePath: string): Href {
  const segments = normalizeSitePath(sitePath).split('/').filter(Boolean);
  return { pathname: '/page/[...path]', params: { path: segments } };
}

/** Maps a site path (e.g. "/destinations/turkey/") to the native screen that shows it. */
export function hrefForSitePath(sitePath: string): Href {
  const path = normalizeSitePath(sitePath);
  const [first, second, third] = path.split('/').filter(Boolean);

  if (!first) return '/';
  if (first === 'destinations' && !second) return '/destinations';
  if (first === 'destinations' && second && !third) return { pathname: '/destination/[slug]', params: { slug: second } };
  if (first === 'tools' && second && second in TOOL_ROUTES) return TOOL_ROUTES[second as keyof typeof TOOL_ROUTES];
  if (first === 'devices' && !second) return '/devices';
  if (first === 'order' && second === 'recover') return '/order/recover';
  if (first === 'promo-codes' && !second) return '/promo-codes';
  if (first === 'rules' && !second) return '/learn';
  if (first === 'guides' && !second) return '/learn';
  return pageHref(path);
}

export function resolveSiteLink(raw: string): ResolvedLink {
  const href = raw.trim();
  if (!href || href.startsWith('#')) return { type: 'none' };
  if (href.startsWith('mailto:')) return { type: 'mail', url: href };

  let url: URL;
  try {
    url = new URL(href, env.siteOrigin);
  } catch {
    return { type: 'none' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { type: 'none' };

  const isSite = url.origin === new URL(env.siteOrigin).origin;
  // Checkout and order pages are web-only (Stripe and the emailed order link).
  if (!isSite || /^\/(pay|order)\/(?!recover)/.test(url.pathname) || /^\/(de|nl)\//.test(url.pathname)) {
    return { type: 'external', url: url.toString() };
  }
  const path = normalizeSitePath(url.pathname);
  return { type: 'internal', href: hrefForSitePath(path), path };
}
