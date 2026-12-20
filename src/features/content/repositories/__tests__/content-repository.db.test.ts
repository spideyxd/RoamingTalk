/// <reference types="node" />
/**
 * Runs the repository's SQL against the bundled snapshot (assets/content/content.db)
 * through a node:sqlite adapter, so schema/query drift is caught without a device.
 */
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { SQLiteDatabase } from 'expo-sqlite';

import * as repo from '../content-repository';

type Params = (string | number | null)[];

interface NodeStatement {
  all(...params: Params): unknown[];
  get(...params: Params): unknown;
  run(...params: Params): unknown;
}
interface NodeDatabase {
  prepare(sql: string): NodeStatement;
  exec(sql: string): void;
  close(): void;
}

function loadNodeSqlite(): (new (path: string) => NodeDatabase) | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('node:sqlite') as { DatabaseSync: new (path: string) => NodeDatabase }).DatabaseSync;
  } catch {
    return null;
  }
}

const flat = (params: unknown[]): Params => (params.length === 1 && Array.isArray(params[0]) ? params[0] : params) as Params;

/** The subset of the expo-sqlite API the repository uses. */
function adapt(db: NodeDatabase): SQLiteDatabase {
  const plain = <T>(row: unknown) => (row ? ({ ...(row as object) } as T) : null);
  const adapter = {
    getAllAsync: async <T>(sql: string, ...params: unknown[]) =>
      db.prepare(sql).all(...flat(params)).map((r) => plain<T>(r) as T),
    getFirstAsync: async <T>(sql: string, ...params: unknown[]) => plain<T>(db.prepare(sql).get(...flat(params))),
    runAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).run(...flat(params)),
    withTransactionAsync: async (fn: () => Promise<void>) => {
      db.exec('BEGIN');
      try {
        await fn();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
  // Test double: only the methods above are implemented.
  return adapter as unknown as SQLiteDatabase;
}

const DatabaseSync = loadNodeSqlite();
const describeIfSqlite = DatabaseSync ? describe : describe.skip;

describeIfSqlite('content repository against the bundled snapshot', () => {
  let node: NodeDatabase;
  let db: SQLiteDatabase;

  beforeAll(() => {
    const copy = join(mkdtempSync(join(tmpdir(), 'content-')), 'content.db');
    copyFileSync(join(__dirname, '../../../../../assets/content/content.db'), copy);
    node = new DatabaseSync!(copy);
    db = adapt(node);
  });
  afterAll(() => node.close());

  it('lists destinations of every kind, including regions', async () => {
    const entries = await repo.listCatalog(db, ['country', 'region', 'city']);
    expect(entries.length).toBeGreaterThan(200);
    expect(entries.some((e) => e.kind === 'region' && e.path === '/destinations/europe/')).toBe(true);
  });

  it('finds a country through a city alias', async () => {
    const hits = await repo.searchCatalog(db, 'bali', ['country', 'city']);
    expect(hits.map((h) => h.path)).toContain('/destinations/indonesia/');
  });

  it('runs full-text search across pages', async () => {
    const hits = await repo.searchPages(db, 'IMEI registration');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].snippet.length).toBeGreaterThan(0);
  });

  it('reads plans, facts, a page and the eSIM-check data for Turkey', async () => {
    const plans = await repo.getPlans(db, 'turkey');
    expect(plans.length).toBeGreaterThan(5);
    expect(plans.every((p) => p.price_cents > 0 && p.days > 0)).toBe(true);
    expect((await repo.getDestinationFacts(db, 'turkey'))?.network).toBeTruthy();
    expect((await repo.getPage(db, '/destinations/turkey/'))?.title).toMatch(/Turkey/);
    const check = await repo.getEsimCheckData(db);
    expect(Object.keys(check.countryData).length).toBeGreaterThan(200);
  });

  it('includes unlimited plans and the homepage calculator config', async () => {
    const plans = await repo.getPlans(db, 'turkey');
    expect(plans.some((p) => p.title.startsWith('Unlimited'))).toBe(true);
    const config = await repo.getHomeCalculatorConfig(db);
    expect(config?.countries.length).toBeGreaterThan(10);
    for (const country of config?.countries ?? []) {
      expect((await repo.getPlans(db, country.slug)).length).toBeGreaterThan(0);
    }
  });

  it('upserts a synced page and keeps the full-text index in step', async () => {
    await repo.upsertPage(db, {
      path: '/rules/test-sync/',
      section: 'rules',
      title: 'Zanzibarian roaming rule',
      description: 'Test',
      body: 'Quokkafication of roaming.',
      updated: '2026-12-01',
      lastmod: '2026-12-01',
      syncedAt: '2026-12-17T00:00:00Z',
    });
    expect((await repo.searchPages(db, 'quokkafication')).map((h) => h.path)).toEqual(['/rules/test-sync/']);
    expect((await repo.getPageLastmods(db)).get('/rules/test-sync/')).toBe('2026-12-01');
  });
});
