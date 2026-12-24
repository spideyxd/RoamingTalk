# RoamingTalk — mobile app

Native iOS and Android app built on the content and checkout of [esimrules.com](https://esimrules.com): per-country eSIM rules,
plans and checkout, device compatibility, and the site's three tools. Built with Expo (SDK 58),
Expo Router, TypeScript (strict), TanStack Query, Zustand, Zod and Expo SQLite.

## Run it

```bash
npm install
npx expo run:ios       # or: npx expo run:android  (development build — expo-sqlite/secure-store are native)
```

| Command | What it does |
| --- | --- |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `expo lint` |
| `npm test` | Jest (unit tests + SQL checks against the bundled snapshot) |
| `npm run content:snapshot` | Re-crawls esimrules.com into `assets/content/content.db` (Node ≥ 22.5) |

Environment (optional, `.env` / EAS secrets):

| Variable | Default | Purpose |
| --- | --- | --- |
| `EXPO_PUBLIC_SITE_ORIGIN` | `https://esimrules.com` | Website: content, `/pay/*` checkout API |
| `EXPO_PUBLIC_APP_API_URL` | `${SITE_ORIGIN}/api/v1` | Accounts API (not deployed yet) |

No secrets live in the app. Provider and payment credentials stay on the server.

## What maps to what

| Website | App |
| --- | --- |
| Home, header search | Home tab, Search (offline full-text search) |
| Homepage "Find your eSIM" calculator (country, days, GB sliders) | Price estimator card on Home → checkout |
| `/destinations/` catalogue | Destinations tab (countries, regional, cities, with a guide) |
| `/destinations/<country>/` plans + guide | Country screen: day-range filter, plan cards, coverage, guide |
| Order panel (email, gift recipient, promo, upsell, device hint) | Checkout screen → Stripe in an in-app browser |
| Pending-payment bar, `/order/recover/` | Pending banner, Orders tab, Order screen, Find my order |
| `/rules/`, `/guides/`, `/reviews/` | Rules & guides tab, page screen |
| `/devices/` | Phones with eSIM (search + brand filter + verdict) |
| `/tools/*` | eSIM check, data calculator, IMEI fee calculator (same formulas as the site) |
| `/promo-codes/`, about, author, policies, terms, contact, updates | More tab |

## Architecture

```
src/
  app/                 Expo Router screens only (tabs + stack)
  components/          Shared UI kit (ui/, layout/, feedback/, markdown/)
  core/                api client, config, errors, logging, database, storage, network, query
  features/
    content/           offline content: repository (SQLite + FTS5), sync, link routing
    destinations/      plan domain logic and plan card
    checkout/          /pay/* API client, quote/checkout hooks, email + upsell + device-hint rules
    orders/            local order store, status interpretation, polling
    tools/             data calculator, IMEI fee, eSIM check (pure functions)
    devices/           brand grouping
    authentication/    accounts against docs/api/auth-api.md
  theme/               design tokens from the brand palette, light + dark
assets/content/content.db   bundled offline snapshot (generated)
scripts/content/            snapshot builder
docs/api/                   proposed content and accounts APIs
```

### Data and trust boundaries

- **Informational content is offline-first.** The app ships `content.db` (pages, catalogue, plans,
  eSIM-check data, FTS index). On launch (at most every 12 h, when online) it reads the sitemap and
  re-downloads changed pages as markdown. Pages the site only serves as HTML keep their snapshot
  copy until the content API exists ([docs/api/content-api.md](docs/api/content-api.md)).
- **Commercial data is never trusted from cache.** Listed prices are labelled with their date; the
  checkout always calls `POST /pay/quote` for the live price and shows when it differs.
- **Payment is verified by the server only.** The app creates the session (`POST /pay/checkout`),
  stores the order locally as `pending`, opens Stripe, and learns the outcome only from
  `GET /pay/order-status`. A 404 is shown as "session closed", never as paid. Card data never
  touches the app.
- User data: order references in `app.db` (SQLite), checkout preferences in the SQLite key-value
  store, auth tokens in SecureStore. Logs redact emails, tokens and payment URLs.

## Known limitations

- **Accounts** are client-side only until the backend implements [docs/api/auth-api.md](docs/api/auth-api.md).
- **Order statuses** other than `pending` are not documented by the site's API; the app shows unknown
  values as reported instead of guessing.
- **Plans** refresh only with a new snapshot/app release until the content API provides them.
- **App icon and splash** are still the Expo defaults — brand assets are needed.
- **Store policy:** selling eSIM data through an external (Stripe) checkout must be confirmed
  against the current App Store Review Guidelines (3.1.x) and Google Play payments policy before
  submission.
- English only; the site's `de`/`nl` pages open on the web.
