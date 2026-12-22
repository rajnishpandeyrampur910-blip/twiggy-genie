# Project report

## Problem and design

Food discovery needs to account for restrictions before a customer reaches checkout. Twiggy Genie lets customers set a diet, allergen exclusions and a budget. Catalog queries use those preferences to narrow the list, and the interface shows the relevant details on each recommendation.

The model receives the same constraints and instructions to ask for confirmation. The commerce service checks them again when an item is added and when a preview is created. This matters because a tool can be called directly through REST or MCP, without a model or a browser. A preview expires after ten minutes and can be used once. Orders over ₹2,000 require an extra confirmation.

## Implementation

The chat route streams text, tool results and cards as NDJSON. The `@google/genai` client calls Gemini 2.5 Flash with the commerce tools. A local agent handles requests when the key is absent or the provider fails. Both paths use the same catalog and order services.

Catalog Explorer keeps its heading, tabs and search field visible while the filters and results scroll. On desktop, the ordering workspace fits the viewport and the chat, catalog and order panels scroll independently. The layout stacks on smaller screens.

The database is SQLite for local development. Prisma selects the PostgreSQL or Turso schema from the connection URL. The seed validates the catalog IDs and upserts the data. Hosted deployments use a remote database and a separate signing secret for each environment.

## Verification

The production webpack build and the isolated competition runner were run against the current source. The runner seeded 120 restaurants and 3,000 dishes in a temporary SQLite database, then ran `npm run eval` and the integration checks.

| Check | Result |
| --- | --- |
| Production webpack build and TypeScript | Passed |
| Evaluation assertions | 51/51 passed |
| Local chat benchmark | 32/32 intents, 0 constraint violations |
| Catalog tests | 4/4 passed |
| Commerce integration checks | 7/7 passed |
| Account and refund checks | 10/10 passed |
| Dictation and context tests | 5/5 passed |
| Chat fallback checks | Passed |
| Production demo and evaluation access checks | Passed |
| Schema consistency and ESLint | Passed |
| PostgreSQL client typecheck | Passed with a generated PostgreSQL client |
| Vercel-style PostgreSQL build | Compiled in an isolated copy with a synthetic URL |
| npm dependency audit | 0 vulnerabilities reported |

The final local build and evaluation used Node.js 22, matching the Vercel configuration. The isolated PostgreSQL build used a synthetic connection URL. The checks used the local agent and a simulated provider failure. They do not establish live Gemini response quality or production database connectivity. The expiry timestamp was checked without waiting ten minutes for a real expiry.

The Prisma CLI currently pins two dependencies with security advisories. The package overrides select patched versions of [deepmerge-ts](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) and [Effect](https://github.com/advisories/GHSA-7589-6fvf-x4pw). Revisit the overrides when Prisma updates its pins.

## Limitations and next steps

- The catalog, availability and order progression are seeded or simulated. Connect a restaurant provider before accepting real orders.
- Genie Cash is an internal ledger. A payment provider and reconciliation are needed for real charges and refunds.
- Allergen badges reflect listed ingredients. They cannot establish kitchen cross-contact safety.
- Order history persists in the configured database. Add retention, backup and restore procedures before handling customer data at scale.
- The public evaluation route is disabled by default in production. The shared demo account is available for evaluation and can be disabled with `ENABLE_DEMO_ACCOUNT=false`. Add deployment-level rate limits for sign-in, chat and other write endpoints before a public launch.
