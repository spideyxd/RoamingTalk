import { z } from 'zod';

export type PageSection =
  | 'home'
  | 'destinations'
  | 'destinations-index'
  | 'rules'
  | 'rules-index'
  | 'guides'
  | 'guides-index'
  | 'devices'
  | 'devices-index'
  | 'reviews'
  | 'reviews-index'
  | 'tools'
  | 'tools-index'
  | 'static';

export interface Page {
  path: string;
  section: PageSection;
  title: string;
  description: string;
  body: string;
  /** Editorial "Updated" date printed on the page (YYYY-MM-DD). */
  updated: string | null;
  /** Sitemap lastmod used to detect changes during sync. */
  lastmod: string | null;
  syncedAt: string;
}

export type PageSummary = Pick<Page, 'path' | 'section' | 'title' | 'description' | 'updated'>;

export type CatalogKind = 'country' | 'city' | 'region' | 'device';

export interface CatalogEntry {
  path: string;
  kind: CatalogKind;
  name: string;
  cc: string;
  flag: string;
  /** Raw hint from the site index, e.g. "from $3.99 · guide" or "phone · no eSIM". */
  hint: string;
  /** "From" price shown in the catalogue, in USD cents. Indicative only. */
  fromCents: number | null;
  badge: 'guide' | 'rules' | null;
}

export interface PageSearchHit {
  path: string;
  title: string;
  section: PageSection;
  snippet: string;
}

export const destinationFactsSchema = z.object({
  network: z.string().nullable(),
  notes: z.array(z.string()),
  notCovered: z.array(z.string()),
  upsell: z
    .object({
      id: z.string(),
      title: z.string(),
      gb: z.number(),
      days: z.number(),
      price: z.string(),
      priceNum: z.number(),
    })
    .nullable(),
  coverage: z.object({ count: z.number(), missing: z.array(z.string()) }).nullable(),
});

export type DestinationFacts = z.infer<typeof destinationFactsSchema>;

export const esimCheckDataSchema = z.object({
  countryData: z.record(
    z.string(),
    z.object({
      name: z.string(),
      flag: z.string(),
      page: z.string().nullable(),
      apnAndroid: z.enum(['automatic', 'manual']),
      apnValue: z.string().nullable(),
      /** null when packages differ (activationSplit). */
      activation: z.enum(['first-usage', 'installation']).nullable(),
      activationSplit: z.boolean(),
      fromUsd: z.string().nullable(),
    }),
  ),
  modelData: z.record(
    z.string(),
    z.object({
      name: z.string(),
      verdict: z.enum(['yes', 'no', 'depends']),
      note: z.string().optional(),
      url: z.string(),
    }),
  ),
  models: z.array(
    z.object({
      value: z.string(),
      group: z.string(),
      label: z.string(),
      tier: z.enum(['floor', 'esim', 'dual']).nullable(),
      os: z.enum(['ios', 'android']).nullable(),
    }),
  ),
});

export type EsimCheckData = z.infer<typeof esimCheckDataSchema>;

const rangeSchema = z.object({ min: z.number().int(), max: z.number().int(), value: z.number().int() });

/** Config of the homepage price calculator: offered countries (in order) and slider ranges. */
export const homeCalculatorSchema = z.object({
  countries: z
    .array(z.object({ slug: z.string(), name: z.string(), flag: z.string(), network: z.string().nullable() }))
    .min(1),
  days: rangeSchema,
  gb: rangeSchema,
});

export type HomeCalculatorConfig = z.infer<typeof homeCalculatorSchema>;
