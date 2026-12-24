#!/usr/bin/env node
// Builds the offline content snapshot (assets/content/content.db) from esimrules.com.
// Pages are read as markdown (the site serves it for `Accept: text/markdown`);
// plans, the order-panel facts and the eSIM-check data are read from page HTML until
// the content API described in docs/api/content-api.md exists.
//
// Usage: node ./scripts/content/build-snapshot.mjs [--limit N]

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';

const ORIGIN = 'https://esimrules.com';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = join(ROOT, 'assets', 'content');
const DB_PATH = join(OUT_DIR, 'content.db');
const META_TS = join(ROOT, 'src', 'core', 'database', 'content-snapshot.generated.ts');
const CONCURRENCY = 6;
const EXTRA_PATHS = ['/terms/'];
const limitArg = process.argv.indexOf('--limit');
const LIMIT = limitArg > -1 ? Number(process.argv[limitArg + 1]) : Infinity;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchResponse(url, accept) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { Accept: accept, 'User-Agent': 'roamingtalk-app-snapshot/1.0' },
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { text: await res.text(), type: res.headers.get('content-type') ?? '' };
    } catch (err) {
      if (attempt >= 4) throw new Error(`${url}: ${err.message}`);
      await sleep(500 * 2 ** attempt);
    }
  }
}

async function fetchText(url, accept) {
  return (await fetchResponse(url, accept))?.text ?? null;
}

const turndown = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', codeBlockStyle: 'fenced' });
turndown.use(gfm);
turndown.remove(['script', 'style', 'svg', 'button', 'form', 'nav', 'noscript', 'dialog']);

// Fallback for pages the site does not serve as markdown (guides, some hubs).
function htmlPageToMarkdown(html) {
  const meta = (attr, name) =>
    new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`).exec(html)?.[1] ?? null;
  const main = /<main[^>]*>([\s\S]*?)<\/main>/.exec(html)?.[1] ?? '';
  const article = /<article[^>]*>([\s\S]*?)<\/article>/.exec(main)?.[1] ?? main;
  const title = stripTags(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(article)?.[1] ?? meta('property', 'og:title') ?? '');
  const cleaned = article.replace(/<h1[^>]*>[\s\S]*?<\/h1>/, '').replace(/ data-astro-cid-\w+/g, '');
  return {
    title,
    updated: meta('property', 'article:modified_time') ?? /<time datetime="([^"]+)"/.exec(html)?.[1] ?? null,
    description: decode(meta('name', 'description') ?? ''),
    body: turndown.turndown(cleaned).replace(/\n{3,}/g, '\n\n').trim(),
  };
}

async function mapPool(items, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'");
const stripTags = (s) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

function sectionOf(path) {
  const seg = path.split('/').filter(Boolean);
  if (seg.length === 0) return 'home';
  const first = seg[0];
  if (['destinations', 'rules', 'guides', 'devices', 'reviews', 'tools'].includes(first)) {
    return seg.length === 1 ? `${first}-index` : first;
  }
  return 'static';
}

function parseMarkdownPage(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  let title = '';
  let updated = null;
  let description = '';
  let bodyStart = -1;
  for (let i = 0; i < Math.min(lines.length, 12); i++) {
    const line = lines[i];
    if (!title && line.startsWith('# ')) title = line.slice(2).trim();
    else if (line.startsWith('Updated:')) updated = line.slice(8).trim() || null;
    else if (line.startsWith('> ')) {
      description = line.slice(2).trim();
      bodyStart = i + 1;
      break;
    }
  }
  if (bodyStart < 0) {
    const meta = lines.findIndex((l, i) => i > 0 && /^(Source|Author|Updated):/.test(l));
    bodyStart = meta < 0 ? 1 : lines.findIndex((l, i) => i > meta && !/^(Source|Author|Updated):/.test(l));
  }
  const body = lines.slice(Math.max(bodyStart, 0)).join('\n').trim();
  return { title, updated, description, body };
}

function parsePlans(html, slug) {
  const buyIdx = html.indexOf('id="buy"');
  if (buyIdx < 0) return [];
  const end = html.indexOf('id="order-panel"', buyIdx);
  const region = html.slice(buyIdx, end > 0 ? end : undefined);
  const tokens = region.matchAll(
    /<h3 class="sub"[^>]*>([\s\S]*?)<\/h3>|<article class="plan((?: [\w-]+)*)"[^>]*>([\s\S]*?)<\/article>/g,
  );
  const plans = [];
  let group = 'Plans';
  let order = 0;
  for (const t of tokens) {
    if (t[1] !== undefined) {
      group = stripTags(t[1]);
      continue;
    }
    const body = t[3];
    const btn = /<button class="buy"([^>]*)>/.exec(body);
    if (!btn) continue;
    const attr = (name) => {
      const m = new RegExp(`data-${name}="([^"]*)"`).exec(btn[1]);
      return m ? decode(m[1]) : null;
    };
    const price = attr('price');
    const priceCents = price ? Math.round(Number(price.replace(/[^\d.]/g, '')) * 100) : NaN;
    if (!attr('package') || !Number.isFinite(priceCents)) continue;
    plans.push({
      package_id: attr('package'),
      destination_slug: slug,
      country_param: attr('country') ?? slug,
      cc: attr('cc') ?? '',
      title: attr('title') ?? '',
      price_cents: priceCents,
      days: Number(attr('days') ?? 0),
      clock: attr('clock') === 'installation' ? 'installation' : 'first-usage',
      group_label: group,
      featured: /\bhot\b/.test(t[2] ?? '') ? 1 : 0,
      sort: order++,
    });
  }
  return plans;
}

function parseOrderFacts(html) {
  const panelIdx = html.indexOf('id="order-panel"');
  if (panelIdx < 0) return null;
  const panel = html.slice(panelIdx, html.indexOf('data-order-submit', panelIdx));
  const sub = /data-head-sub[^>]*>([^<]*)</.exec(panel);
  const notes = [...panel.matchAll(/<p class="note[^"]*"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => stripTags(m[1]));
  const notCovered = [...panel.matchAll(/<p class="sum-region"[^>]*>([\s\S]*?)<\/p>/g)]
    .map((m) => stripTags(m[1]).replace(/^Not covered:\s*/, ''))
    .filter(Boolean);
  const json = (id) => {
    const m = new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)</script>`).exec(html);
    try {
      return m ? JSON.parse(m[1]) : null;
    } catch {
      return null;
    }
  };
  return {
    network: sub ? stripTags(sub[1]) || null : null,
    notes,
    notCovered,
    upsell: json('plan-upsell'),
    coverage: json('plan-coverage'),
  };
}

function extractJsObject(html, name) {
  const start = html.indexOf(`const ${name} = `);
  if (start < 0) throw new Error(`${name} not found`);
  const open = html.indexOf('{', start);
  let depth = 0;
  let inStr = false;
  for (let j = open; j < html.length; j++) {
    const c = html[j];
    if (inStr) {
      if (c === '\\') j++;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return JSON.parse(html.slice(open, j + 1));
  }
  throw new Error(`${name} unterminated`);
}

function parseEsimCheck(html) {
  const countryData = extractJsObject(html, 'countryData');
  const modelData = extractJsObject(html, 'modelData');
  const select = /<select id="chk-model"[\s\S]*?<\/select>/.exec(html)?.[0] ?? '';
  const models = [];
  for (const g of select.matchAll(/<optgroup label="([^"]*)"[^>]*>([\s\S]*?)<\/optgroup>/g)) {
    for (const o of g[2].matchAll(/<option value="([^"]+)"([^>]*)>([^<]*)<\/option>/g)) {
      models.push({
        value: o[1],
        group: decode(g[1]),
        label: decode(o[3]).trim(),
        tier: /data-tier="([^"]+)"/.exec(o[2])?.[1] ?? null,
        os: /data-os="([^"]+)"/.exec(o[2])?.[1] ?? null,
      });
    }
  }
  return { countryData, modelData, models };
}

// The homepage "Find your eSIM" calculator: which countries it offers, in order, and its slider ranges.
// Plans themselves come from the plans table so they stay in step with the country pages.
function parseHomeCalculator(html) {
  const form = /<form class="calc[^"]*" id="calc"[\s\S]*?<\/form>/.exec(html)?.[0];
  if (!form) throw new Error('Homepage calculator (#calc) not found');
  const homeData = /<script[^>]*id="home-data"[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1];
  const networks = new Map((homeData ? JSON.parse(homeData).c : []).map((c) => [c.s, c.net ?? null]));
  const select = /<select id="calc-country"[\s\S]*?<\/select>/.exec(form)?.[0] ?? '';
  const countries = [...select.matchAll(/<option value="([^"]+)"[^>]*>([^<]*)<\/option>/g)].map((m) => {
    const label = decode(m[2]).trim();
    const [flag, ...rest] = label.split(' ');
    const hasFlag = /\p{Regional_Indicator}/u.test(flag);
    return { slug: m[1], name: hasFlag ? rest.join(' ') : label, flag: hasFlag ? flag : '', network: networks.get(m[1]) ?? null };
  });
  const range = (id) => {
    const tag = new RegExp(`<input type="range" id="${id}"[^>]*>`).exec(form)?.[0] ?? '';
    const num = (attr) => Number(new RegExp(`${attr}="(\\d+)"`).exec(tag)?.[1]);
    return { min: num('min'), max: num('max'), value: num('value') };
  };
  return { countries, days: range('calc-days'), gb: range('calc-gb') };
}

function createSchema(db) {
  db.exec(`
    CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE pages (
      path TEXT PRIMARY KEY,
      section TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL,
      updated TEXT,
      lastmod TEXT,
      synced_at TEXT NOT NULL
    );
    CREATE INDEX pages_section ON pages(section);
    CREATE VIRTUAL TABLE pages_fts USING fts5(path UNINDEXED, title, description, body, tokenize='unicode61 remove_diacritics 2');
    CREATE TABLE catalog (
      path TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      name TEXT NOT NULL,
      cc TEXT NOT NULL DEFAULT '',
      flag TEXT NOT NULL DEFAULT '',
      hint TEXT NOT NULL DEFAULT '',
      from_cents INTEGER,
      badge TEXT,
      search_key TEXT NOT NULL
    );
    CREATE INDEX catalog_kind ON catalog(kind, name);
    CREATE TABLE plans (
      package_id TEXT NOT NULL,
      destination_slug TEXT NOT NULL,
      country_param TEXT NOT NULL,
      cc TEXT NOT NULL,
      title TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      days INTEGER NOT NULL,
      clock TEXT NOT NULL,
      group_label TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      sort INTEGER NOT NULL,
      PRIMARY KEY (destination_slug, package_id)
    );
    CREATE TABLE destination_facts (slug TEXT PRIMARY KEY, json TEXT NOT NULL);
    CREATE TABLE kv_json (key TEXT PRIMARY KEY, json TEXT NOT NULL);
  `);
}

async function main() {
  const started = new Date().toISOString();
  console.log('Reading sitemap…');
  const sitemap = await fetchText(`${ORIGIN}/sitemap.xml`, 'application/xml');
  const entries = [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)]
    .map((m) => ({ path: new URL(m[1]).pathname, lastmod: m[2] ?? null }))
    .filter((e) => !/^\/(de|nl)\//.test(e.path));
  for (const p of EXTRA_PATHS) if (!entries.some((e) => e.path === p)) entries.push({ path: p, lastmod: null });
  const work = entries.slice(0, LIMIT);
  console.log(`${work.length} pages`);

  const pages = await mapPool(work, async (e, i) => {
    const res = await fetchResponse(ORIGIN + e.path, 'text/markdown');
    if (i % 50 === 0) console.log(`  page ${i}/${work.length}`);
    if (!res) return null;
    const parsed = res.type.includes('markdown') ? parseMarkdownPage(res.text) : htmlPageToMarkdown(res.text);
    if (!parsed.title) console.warn(`  ! no title: ${e.path}`);
    return { ...e, section: sectionOf(e.path), ...parsed };
  });

  const destinationPaths = work.map((e) => e.path).filter((p) => /^\/destinations\/[a-z0-9-]+\/$/.test(p));
  const destinations = await mapPool(destinationPaths, async (path, i) => {
    const html = await fetchText(ORIGIN + path, 'text/html');
    if (i % 50 === 0) console.log(`  html ${i}/${destinationPaths.length}`);
    if (!html) return null;
    const slug = path.split('/')[2];
    return { slug, plans: parsePlans(html, slug), facts: parseOrderFacts(html) };
  });

  const countries = JSON.parse(await fetchText(`${ORIGIN}/countries.json`, 'application/json'));
  const esimCheck = parseEsimCheck(await fetchText(`${ORIGIN}/tools/esim-check/`, 'text/html'));
  const homeCalculator = parseHomeCalculator(await fetchText(`${ORIGIN}/`, 'text/html'));

  rmSync(DB_PATH, { force: true });
  mkdirSync(OUT_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  createSchema(db);
  db.exec('BEGIN');
  const insPage = db.prepare(
    'INSERT INTO pages (path, section, title, description, body, updated, lastmod, synced_at) VALUES (?,?,?,?,?,?,?,?)',
  );
  const insFts = db.prepare('INSERT INTO pages_fts (path, title, description, body) VALUES (?,?,?,?)');
  let pageCount = 0;
  for (const p of pages) {
    if (!p || !p.title) continue;
    insPage.run(p.path, p.section, p.title, p.description, p.body, p.updated, p.lastmod, started);
    insFts.run(p.path, p.title, p.description, p.body);
    pageCount++;
  }

  const insCatalog = db.prepare(
    'INSERT OR REPLACE INTO catalog (path, kind, name, cc, flag, hint, from_cents, badge, search_key) VALUES (?,?,?,?,?,?,?,?,?)',
  );
  const regionSlugs = new Set(
    destinations.filter((d) => d?.plans.some((p) => p.cc.startsWith('R-'))).map((d) => d.slug),
  );
  const listed = new Set();
  const normalize = (s) =>
    s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  for (const [name, cc, path, flag, hint] of countries) {
    const parts = String(hint).split(' · ');
    const isDevice = path.startsWith('/devices/');
    const isCity = parts[0] === 'city';
    const from = parts.find((p) => p.startsWith('from $'));
    const fromCents = from ? Math.round(Number(from.replace(/[^\d.]/g, '')) * 100) : null;
    const badge = isDevice ? null : (parts.find((p) => p === 'guide' || p === 'rules') ?? null);
    const kind = isDevice ? 'device' : isCity ? 'city' : 'country';
    const slug = path.split('/').filter(Boolean).pop();
    insCatalog.run(path, kind, name, cc ?? '', flag ?? '', String(hint), fromCents, badge, normalize(`${name} ${cc} ${slug}`));
    listed.add(path);
  }
  // Regional and other destination pages that the site search index does not list.
  for (const d of destinations) {
    const path = `/destinations/${d?.slug}/`;
    if (!d || listed.has(path) || d.plans.length === 0) continue;
    const page = pages.find((p) => p?.path === path);
    const name = page?.title.split(/ eSIM|:/)[0].trim() || d.slug;
    const fromCents = Math.min(...d.plans.map((p) => p.price_cents));
    const kind = regionSlugs.has(d.slug) ? 'region' : 'country';
    insCatalog.run(path, kind, name, d.plans[0].cc, '', '', fromCents, null, normalize(`${name} ${d.slug}`));
  }

  const insPlan = db.prepare(
    `INSERT OR IGNORE INTO plans (package_id, destination_slug, country_param, cc, title, price_cents, days, clock, group_label, featured, sort)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
  );
  const insFacts = db.prepare('INSERT INTO destination_facts (slug, json) VALUES (?,?)');
  let planCount = 0;
  for (const d of destinations) {
    if (!d) continue;
    for (const pl of d.plans) {
      insPlan.run(
        pl.package_id, pl.destination_slug, pl.country_param, pl.cc, pl.title, pl.price_cents,
        pl.days, pl.clock, pl.group_label, pl.featured, pl.sort,
      );
      planCount++;
    }
    if (d.facts) insFacts.run(d.slug, JSON.stringify(d.facts));
  }

  const insKv = db.prepare('INSERT INTO kv_json (key, json) VALUES (?, ?)');
  insKv.run('esim-check', JSON.stringify(esimCheck));
  insKv.run('home-calculator', JSON.stringify(homeCalculator));
  const version = started.replace(/[-:TZ.]/g, '').slice(0, 14);
  const insMeta = db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)');
  insMeta.run('snapshot_version', version);
  insMeta.run('snapshot_built_at', started);
  insMeta.run('source', ORIGIN);
  db.exec('COMMIT');
  db.exec('VACUUM');
  db.close();

  writeFileSync(
    META_TS,
    `// Generated by scripts/content/build-snapshot.mjs — do not edit.\n` +
      `export const CONTENT_SNAPSHOT_VERSION = '${version}';\n` +
      `export const CONTENT_SNAPSHOT_BUILT_AT = '${started}';\n`,
  );
  console.log(`Done: ${pageCount} pages, ${countries.length} catalog entries, ${planCount} plans → ${DB_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
