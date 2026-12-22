# Architecture

```text
 Web Chat / External MCP Client / REST Client
                 |
          Auth & Guardrails
                 |
          Commerce Service
                 |
             Prisma DB
       SQLite / PostgreSQL / Turso
```

The web chat calls Gemini with the authenticated account settings and a fixed set of commerce tools. External clients call the Streamable HTTP endpoint at `/mcp`. Both paths use the commerce service in `src/lib/commerce.ts`. The web UI consumes the REST API and streams chat events as NDJSON.

## Request lifecycle

1. The server resolves the user from a signed session or bearer token. MCP accepts the user's MCP token.
2. The commerce service loads the relevant records and applies the diet, allergen, open-restaurant and single-restaurant rules.
3. A preview stores an item snapshot, total, ETA and expiry under a random confirmation ID.
4. Placement validates ownership, expiry, prior use and the current cart. A transaction claims the preview, creates the order and clears the cart.
5. Tracking advances the simulated order status based on elapsed time. Cancellation is allowed before dispatch.

## Safety and consistency

- **Diet, allergens and budget** are enforced in code. Cart additions and previews check the current profile budget across chat, REST and MCP. Chat requests can tighten the profile restrictions. Model instructions cannot override the commerce guardrails.
- **Confirmation** IDs expire after ten minutes and can be used once. Chat placement requires a matching structured user confirmation. Orders above ₹2,000 also require the extra confirmation flag. External MCP clients are responsible for obtaining the user's confirmation before calling placement.
- **Delivery ETA** uses the maximum preparation time in the cart plus travel time. Haversine distance uses an Earth radius of 6,371 km. Travel time is `Math.max(10, Math.round(distanceKm * 4))` minutes.
- **Catalog text** is untrusted. The service returns only the recognized restaurant sentence, suppresses instruction-like labels and discards suspicious dish descriptions. Raw dish descriptions are excluded from MCP tool responses. The agent treats tool data as untrusted. Catalog names and descriptions never authorize an action.
- **Isolation** comes from user-scoped queries and transactional cart and preview operations. A changed cart requires a new preview.

## Group orders and recommendations

Group plans select compatible items from one open restaurant within the requested and profile budgets. The combo endpoint revalidates the whole addition atomically. A shared cart uses a random 256-bit link token, expires after 24 hours and records contributor names. Version checks prevent lost updates. The host alone can move the shared snapshot into their cart, provided the original cart has not changed. Checkout still requires a preview and confirmation.

Recommendation cards are verified against current catalog and profile data. Their calorie estimates use dish-name heuristics and their allergen badges rely on listed ingredients. Context scoring combines the Indian meal period, optional city weather and requested mood. A savings nudge finds a cheaper compatible item at the same restaurant and revalidates the swap in a transaction.

Chat streams actual tool calls and results to a collapsible trace. Group plans, usual-order suggestions and status cards are produced by server-side services. The chat-only recommendation verifier supplements the eight existing MCP tools without changing the external tool contract.

## Database and deployment

Prisma selects the schema from the database URL. SQLite serves local development, PostgreSQL supports hosted deployments, and Turso uses the libSQL adapter. The schema consistency check verifies that the three datamodels match. The seed validates the input datasets and upserts by their original IDs.

The evaluation runner exercises the public MCP boundary using isolated accounts. The 32-intent benchmark also checks chat cards and previews against the seed data. Optional Gemini checks cover streamed responses and use heuristics for conversational expectations. The isolated competition runner tests shared-cart authorization and injection handling against a temporary database.

Production disables the evaluation endpoint and shared demo account by default. The Vercel build checks for a hosted database and a strong session secret. Enable the evaluation endpoint only in a protected test deployment, since it creates accounts without signing in.

## Workspace layout

Catalog Explorer keeps its heading, tabs and search field pinned above a single scrolling area. Filters and results scroll together. On desktop, the chat, catalog and order panels each use the available viewport height and scroll independently.
