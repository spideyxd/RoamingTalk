import { z } from 'zod';

import type { CatalogEntry } from '../types/content';
import { normalizeSearch } from './search';

/** /countries.json rows: [name, countryCode, path, flag, hint]. */
export const siteIndexSchema = z.array(z.tuple([z.string(), z.string(), z.string(), z.string(), z.string()]));

export interface IndexedEntry {
  entry: CatalogEntry;
  searchKey: string;
}

export function parseSiteIndexRow([name, cc, path, flag, hint]: [string, string, string, string, string]): IndexedEntry {
  const parts = hint.split(' · ');
  const isDevice = path.startsWith('/devices/');
  const from = parts.find((p) => p.startsWith('from $'));
  const fromCents = from ? Math.round(Number(from.replace(/[^\d.]/g, '')) * 100) : null;
  const badgePart = isDevice ? undefined : parts.find((p) => p === 'guide' || p === 'rules');
  const slug = path.split('/').filter(Boolean).pop() ?? '';
  return {
    entry: {
      path,
      kind: isDevice ? 'device' : parts[0] === 'city' ? 'city' : 'country',
      name,
      cc,
      flag,
      hint,
      fromCents: Number.isFinite(fromCents) ? fromCents : null,
      badge: badgePart === 'guide' || badgePart === 'rules' ? badgePart : null,
    },
    searchKey: normalizeSearch(`${name} ${cc} ${slug}`),
  };
}

export interface SitemapEntry {
  path: string;
  lastmod: string | null;
}

export function parseSitemap(xml: string): SitemapEntry[] {
  const out: SitemapEntry[] = [];
  for (const match of xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)) {
    try {
      const path = new URL(match[1]).pathname;
      if (/^\/(de|nl)\//.test(path)) continue;
      out.push({ path, lastmod: match[2] ?? null });
    } catch {
      // Skip malformed <loc> values.
    }
  }
  return out;
}

export function sectionOfPath(path: string) {
  const seg = path.split('/').filter(Boolean);
  if (seg.length === 0) return 'home' as const;
  const first = seg[0];
  switch (first) {
    case 'destinations':
    case 'rules':
    case 'guides':
    case 'devices':
    case 'reviews':
    case 'tools':
      return seg.length === 1 ? (`${first}-index` as const) : first;
    default:
      return 'static' as const;
  }
}

/** Pages whose sitemap lastmod differs from the stored one, plus pages missing locally. */
export function pagesNeedingSync(sitemap: SitemapEntry[], local: Map<string, string | null>): SitemapEntry[] {
  return sitemap.filter((e) => {
    if (!local.has(e.path)) return true;
    const stored = local.get(e.path);
    return e.lastmod !== null && stored !== e.lastmod;
  });
}
