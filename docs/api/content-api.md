# Content API (proposed) — `/api/v1/content`

Status: **not deployed**. The app works today from a bundled snapshot plus an incremental sync
that reads the website's existing public surfaces (see "Today" below). This spec describes the
versioned JSON API that should replace those surfaces so the app no longer depends on page HTML.

## Today (what the app uses until this API exists)

| Need | Current source | Limitation |
| --- | --- | --- |
| Page text | `GET /<path>` with `Accept: text/markdown` | Guides and some hubs return HTML only; the app keeps their snapshot copy |
| Change detection | `GET /sitemap.xml` (`lastmod`) | Some URLs have no `lastmod`, so edits to them are not detected |
| Destination + device index | `GET /countries.json` | Positional tuples, no schema version |
| Plans, network, coverage, upsell | Parsed from destination page HTML **at snapshot build time only** | Plan lists are not refreshed between app releases |
| eSIM-check data | Parsed from `/tools/esim-check/` HTML at build time | Same |

Prices are never trusted from any of these: the app always calls `POST /pay/quote` before payment.

## Conventions

- Base URL: `https://esimrules.com/api/v1`. JSON, UTF-8, `camelCase` fields.
- Dates: ISO 8601 (`2026-10-20` for editorial dates, full timestamps for `updatedAt`).
- Money: integer cents + ISO currency (`{ "amountCents": 399, "currency": "USD" }`).
- Errors: `{ "error": { "code": "not_found", "message": "Human-readable, safe to show" } }` with a matching HTTP status.
- Caching: every response carries `ETag`; clients send `If-None-Match` and expect `304`.
- Collections are paginated with `?cursor=` / `nextCursor`; `limit` defaults to 200, max 500.
- No authentication for content endpoints. Rate limit: 60 req/min per IP.

## Endpoints

### `GET /content/manifest`

One call tells the client what changed since its last sync.

```json
{
  "contentVersion": "20261217T120000Z",
  "generatedAt": "2026-12-17T12:00:00Z",
  "pages": [{ "path": "/destinations/turkey/", "updatedAt": "2026-10-20T10:08:28Z", "hash": "sha256:…" }],
  "catalogHash": "sha256:…",
  "plansHash": "sha256:…",
  "esimCheckHash": "sha256:…"
}
```

`?since=<contentVersion>` returns only pages changed after that version plus `deletedPaths: string[]`.

### `GET /content/pages/{path}`

`path` is URL-encoded, e.g. `/content/pages/%2Fdestinations%2Fturkey%2F`.

```json
{
  "path": "/destinations/turkey/",
  "section": "destinations",
  "title": "Turkey eSIM: Buy and Activate Before You Land",
  "description": "Six unlimited-data day-tiers on Türk Telekom…",
  "updated": "2026-10-20",
  "author": { "name": "Nikita Drozdov", "path": "/author/" },
  "bodyMarkdown": "## Buy and activate before you arrive…",
  "sources": [{ "label": "airalo.com/turkey-esim", "url": "https://www.airalo.com/turkey-esim", "checked": "2026-08-10" }],
  "updatedAt": "2026-10-20T10:08:28Z"
}
```

`section` is one of `home | destinations | rules | guides | devices | reviews | tools | static`
(index pages use `<section>-index`). Links inside `bodyMarkdown` stay site-relative (`/rules/…`).

### `GET /content/catalog`

Replaces `countries.json`.

```json
{
  "items": [
    {
      "path": "/destinations/turkey/",
      "kind": "country",
      "name": "Turkey",
      "countryCode": "TR",
      "flag": "🇹🇷",
      "fromPrice": { "amountCents": 399, "currency": "USD" },
      "badge": "rules",
      "aliases": ["istanbul", "antalya", "türkiye"]
    }
  ]
}
```

`kind`: `country | region | city | device`. `badge`: `guide | rules | null`.
Devices add `"verdict": "yes" | "no" | "depends"`. Aliases replace the hard-coded search alias map in the app.

### `GET /content/destinations/{slug}/plans`

Indicative listing for the country screen. **Not a price guarantee** — checkout still quotes live.

```json
{
  "slug": "turkey",
  "checkoutCountry": "turkey",
  "network": "Turk Telekom (Avea) 5G network",
  "notes": ["QR code valid a year after purchase — install any day before the trip."],
  "notCovered": ["This eSIM does not cover Northern Cyprus."],
  "coverage": { "count": 41, "missing": ["Kosovo"] },
  "upsell": { "packageId": "merhaba-15days-10gb", "title": "10 GB - 15 days", "gb": 10, "days": 15, "price": { "amountCents": 899, "currency": "USD" } },
  "groups": [
    {
      "label": "By data",
      "plans": [
        {
          "packageId": "merhaba-7days-1gb",
          "title": "1 GB - 7 days",
          "dataGb": 1,
          "unlimited": false,
          "voiceMinutes": null,
          "sms": null,
          "days": 7,
          "clock": "first-usage",
          "price": { "amountCents": 399, "currency": "USD" },
          "featured": false
        }
      ]
    }
  ],
  "pricesCheckedAt": "2026-12-17T08:00:00Z"
}
```

`clock`: `first-usage | installation`.

### `GET /content/tools/esim-check`

The data behind the eSIM compatibility tool, same shape the app stores today
(`countryData`, `modelData`, `models`). `activation` may be `null` when `activationSplit` is `true`.

## Migration in the app

`src/features/content/services/content-sync.ts` is the only place that talks to these surfaces.
When this API ships: replace the sitemap/markdown/`countries.json` calls with `manifest` + `pages` +
`catalog`, add plan and eSIM-check refresh, and drop HTML parsing from `scripts/content/build-snapshot.mjs`.
