import type { SQLiteDatabase } from 'expo-sqlite';

import { logger } from '@/core/logging/logger';
import {
  destinationFactsSchema,
  esimCheckDataSchema,
  homeCalculatorSchema,
  type CatalogEntry,
  type CatalogKind,
  type DestinationFacts,
  type EsimCheckData,
  type HomeCalculatorConfig,
  type Page,
  type PageSearchHit,
  type PageSection,
  type PageSummary,
} from '../types/content';
import { expandSearchQuery, normalizeSearch, toFtsQuery } from '../utils/search';

interface PageRow {
  path: string;
  section: PageSection;
  title: string;
  description: string;
  body: string;
  updated: string | null;
  lastmod: string | null;
  synced_at: string;
}

interface CatalogRow {
  path: string;
  kind: CatalogKind;
  name: string;
  cc: string;
  flag: string;
  hint: string;
  from_cents: number | null;
  badge: string | null;
}

export interface PlanRow {
  package_id: string;
  destination_slug: string;
  country_param: string;
  cc: string;
  title: string;
  price_cents: number;
  days: number;
  clock: 'first-usage' | 'installation';
  group_label: string;
  featured: number;
  sort: number;
}

const toPage = (r: PageRow): Page => ({
  path: r.path,
  section: r.section,
  title: r.title,
  description: r.description,
  body: r.body,
  updated: r.updated,
  lastmod: r.lastmod,
  syncedAt: r.synced_at,
});

const toCatalog = (r: CatalogRow): CatalogEntry => ({
  path: r.path,
  kind: r.kind,
  name: r.name,
  cc: r.cc,
  flag: r.flag,
  hint: r.hint,
  fromCents: r.from_cents,
  badge: r.badge === 'guide' || r.badge === 'rules' ? r.badge : null,
});

export async function getPage(db: SQLiteDatabase, path: string): Promise<Page | null> {
  const row = await db.getFirstAsync<PageRow>('SELECT * FROM pages WHERE path = ?', path);
  return row ? toPage(row) : null;
}

export async function listPages(db: SQLiteDatabase, section: PageSection, pathPrefix?: string): Promise<PageSummary[]> {
  return db.getAllAsync<PageSummary>(
    `SELECT path, section, title, description, updated FROM pages
     WHERE section = ? AND path LIKE ? ORDER BY title COLLATE NOCASE`,
    section,
    `${pathPrefix ?? '/'}%`,
  );
}

export async function getPageLastmods(db: SQLiteDatabase): Promise<Map<string, string | null>> {
  const rows = await db.getAllAsync<{ path: string; lastmod: string | null }>('SELECT path, lastmod FROM pages');
  return new Map(rows.map((r) => [r.path, r.lastmod]));
}

export async function upsertPage(db: SQLiteDatabase, page: Page): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO pages (path, section, title, description, body, updated, lastmod, synced_at)
       VALUES (?,?,?,?,?,?,?,?)
       ON CONFLICT(path) DO UPDATE SET section=excluded.section, title=excluded.title,
         description=excluded.description, body=excluded.body, updated=excluded.updated,
         lastmod=excluded.lastmod, synced_at=excluded.synced_at`,
      page.path,
      page.section,
      page.title,
      page.description,
      page.body,
      page.updated,
      page.lastmod,
      page.syncedAt,
    );
    await db.runAsync('DELETE FROM pages_fts WHERE path = ?', page.path);
    await db.runAsync(
      'INSERT INTO pages_fts (path, title, description, body) VALUES (?,?,?,?)',
      page.path,
      page.title,
      page.description,
      page.body,
    );
  });
}

export async function searchPages(db: SQLiteDatabase, query: string, limit = 30): Promise<PageSearchHit[]> {
  const match = toFtsQuery(query);
  if (!match) return [];
  try {
    return await db.getAllAsync<PageSearchHit>(
      `SELECT f.path AS path, p.title AS title, p.section AS section,
              snippet(pages_fts, 3, '', '', '…', 14) AS snippet
       FROM pages_fts f JOIN pages p ON p.path = f.path
       WHERE pages_fts MATCH ? ORDER BY bm25(pages_fts, 0, 8, 3, 1) LIMIT ?`,
      match,
      limit,
    );
  } catch (error) {
    logger.warn('Full-text search failed', { error: String(error) });
    return [];
  }
}

export async function listCatalog(db: SQLiteDatabase, kinds: CatalogKind[]): Promise<CatalogEntry[]> {
  const placeholders = kinds.map(() => '?').join(',');
  const rows = await db.getAllAsync<CatalogRow>(
    `SELECT * FROM catalog WHERE kind IN (${placeholders}) ORDER BY name COLLATE NOCASE`,
    ...kinds,
  );
  return rows.map(toCatalog);
}

export async function searchCatalog(
  db: SQLiteDatabase,
  query: string,
  kinds: CatalogKind[],
  limit = 40,
): Promise<CatalogEntry[]> {
  const terms = expandSearchQuery(query);
  if (terms.length === 0) return [];
  const placeholders = kinds.map(() => '?').join(',');
  const conditions = terms.map(() => `REPLACE(search_key, ' ', '') LIKE ?`).join(' OR ');
  const rows = await db.getAllAsync<CatalogRow>(
    `SELECT * FROM catalog WHERE kind IN (${placeholders}) AND (${conditions})
     ORDER BY CASE WHEN search_key LIKE ? THEN 0 ELSE 1 END, kind = 'city', name COLLATE NOCASE LIMIT ?`,
    ...kinds,
    ...terms.map((t) => `%${t.replace(/\s/g, '')}%`),
    `${normalizeSearch(query)}%`,
    limit,
  );
  return rows.map(toCatalog);
}

export async function replaceSiteCatalog(db: SQLiteDatabase, entries: CatalogEntry[], searchKeys: string[]): Promise<void> {
  await db.withTransactionAsync(async () => {
    // Regions are not in the site index; they come from the snapshot and stay.
    await db.runAsync(`DELETE FROM catalog WHERE kind != 'region'`);
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      await db.runAsync(
        `INSERT OR REPLACE INTO catalog (path, kind, name, cc, flag, hint, from_cents, badge, search_key)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        e.path,
        e.kind,
        e.name,
        e.cc,
        e.flag,
        e.hint,
        e.fromCents,
        e.badge,
        searchKeys[i],
      );
    }
  });
}

export async function getPlans(db: SQLiteDatabase, destinationSlug: string): Promise<PlanRow[]> {
  return db.getAllAsync<PlanRow>('SELECT * FROM plans WHERE destination_slug = ? ORDER BY sort', destinationSlug);
}

export async function getPlan(db: SQLiteDatabase, destinationSlug: string, packageId: string): Promise<PlanRow | null> {
  return db.getFirstAsync<PlanRow>(
    'SELECT * FROM plans WHERE destination_slug = ? AND package_id = ?',
    destinationSlug,
    packageId,
  );
}

export async function getDestinationFacts(db: SQLiteDatabase, slug: string): Promise<DestinationFacts | null> {
  const row = await db.getFirstAsync<{ json: string }>('SELECT json FROM destination_facts WHERE slug = ?', slug);
  if (!row) return null;
  const parsed = destinationFactsSchema.safeParse(JSON.parse(row.json));
  if (!parsed.success) {
    logger.warn('Invalid destination facts', { slug });
    return null;
  }
  return parsed.data;
}

export async function getCatalogEntry(db: SQLiteDatabase, path: string): Promise<CatalogEntry | null> {
  const row = await db.getFirstAsync<CatalogRow>('SELECT * FROM catalog WHERE path = ?', path);
  return row ? toCatalog(row) : null;
}

export async function getEsimCheckData(db: SQLiteDatabase): Promise<EsimCheckData> {
  const row = await db.getFirstAsync<{ json: string }>(`SELECT json FROM kv_json WHERE key = 'esim-check'`);
  if (!row) throw new Error('eSIM check data missing from content database');
  return esimCheckDataSchema.parse(JSON.parse(row.json));
}

/** `null` when the snapshot predates the calculator or the data is invalid (the card is then hidden). */
export async function getHomeCalculatorConfig(db: SQLiteDatabase): Promise<HomeCalculatorConfig | null> {
  const row = await db.getFirstAsync<{ json: string }>(`SELECT json FROM kv_json WHERE key = 'home-calculator'`);
  if (!row) return null;
  const parsed = homeCalculatorSchema.safeParse(JSON.parse(row.json));
  if (!parsed.success) {
    logger.warn('Invalid home calculator config');
    return null;
  }
  return parsed.data;
}

export async function getMeta(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setMeta(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', key, value);
}
