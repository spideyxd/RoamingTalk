import type { SQLiteDatabase } from 'expo-sqlite';

import { siteClient, type HttpClient } from '@/core/api/http-client';
import { logger } from '@/core/logging/logger';
import {
  getPageLastmods,
  replaceSiteCatalog,
  setMeta,
  upsertPage,
} from '../repositories/content-repository';
import { isMarkdownDocument, parseMarkdownPage } from '../utils/parse-markdown-page';
import { pagesNeedingSync, parseSiteIndexRow, parseSitemap, sectionOfPath, siteIndexSchema } from '../utils/site-index';

export interface SyncResult {
  checked: number;
  updated: number;
  /** Pages the site only serves as HTML; they stay at the bundled snapshot until the content API exists. */
  skipped: number;
  failed: number;
  catalogUpdated: boolean;
  finishedAt: string;
}

export const LAST_SYNC_KEY = 'last_sync_at';
const CONCURRENCY = 3;

interface SyncOptions {
  client?: HttpClient;
  /** Upper bound on pages fetched per run, to keep a sync light on mobile data. */
  maxPages?: number;
  signal?: AbortSignal;
}

/**
 * Incremental content sync. Compares the sitemap's lastmod against the local copy, re-downloads
 * changed pages as markdown, and refreshes the destination/device index. Never throws for a
 * single page — the snapshot stays readable whatever fails.
 */
export async function syncContent(db: SQLiteDatabase, options: SyncOptions = {}): Promise<SyncResult> {
  const client = options.client ?? siteClient;
  const maxPages = options.maxPages ?? 120;
  const now = new Date().toISOString();
  const result: SyncResult = { checked: 0, updated: 0, skipped: 0, failed: 0, catalogUpdated: false, finishedAt: now };

  const index = await client.request('/countries.json', { schema: siteIndexSchema, signal: options.signal });
  if (index && index.length > 0) {
    const parsed = index.map(parseSiteIndexRow);
    await replaceSiteCatalog(
      db,
      parsed.map((p) => p.entry),
      parsed.map((p) => p.searchKey),
    );
    result.catalogUpdated = true;
  }

  const xml = await client.request<string>('/sitemap.xml', { responseType: 'text', signal: options.signal });
  const sitemap = parseSitemap(xml ?? '');
  const queue = pagesNeedingSync(sitemap, await getPageLastmods(db)).slice(0, maxPages);
  result.checked = sitemap.length;

  let next = 0;
  const worker = async () => {
    while (next < queue.length && !options.signal?.aborted) {
      const entry = queue[next++];
      try {
        const text = await client.request<string>(entry.path, { responseType: 'text', signal: options.signal });
        if (!text || !isMarkdownDocument(text)) {
          result.skipped++;
          continue;
        }
        const parsed = parseMarkdownPage(text);
        if (!parsed.title) {
          result.skipped++;
          continue;
        }
        await upsertPage(db, {
          path: entry.path,
          section: sectionOfPath(entry.path),
          ...parsed,
          lastmod: entry.lastmod,
          syncedAt: now,
        });
        result.updated++;
      } catch (error) {
        result.failed++;
        logger.warn('Page sync failed', { path: entry.path, error: String(error) });
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  result.finishedAt = new Date().toISOString();
  await setMeta(db, LAST_SYNC_KEY, result.finishedAt);
  logger.info('Content sync finished', { ...result });
  return result;
}
