# Twiggy Genie

Twiggy Genie is a food discovery and ordering workspace built with Next.js, TypeScript and Prisma. It uses SQLite locally and supports PostgreSQL on Neon for deployment. Gemini 2.5 Flash helps customers find meals and manage a cart. The same commerce service powers the web app, REST API and authenticated MCP endpoint.

## Features

- Finds meals using a customer's city, diet, allergens and budget. The server checks these constraints again when items are added or an order is previewed.
- Browses restaurants and dishes in Catalog Explorer, with filters, restaurant comparisons and a direct add-to-cart action.
- Supports a single-restaurant cart, order previews and explicit confirmation for high-value orders.
- Tracks simulated order progress and records eligible cancellations and refunds in Genie Cash.
- Streams chat responses and tool activity. Browser dictation fills the editable chat input.

### Feature Status

- Conversational Genie and MCP tools — complete
- Dietary, allergen and budget guardrails — complete
- Sticky Catalog Explorer and cart — complete
- Email, Google OAuth and demo login — complete; Google requires OAuth credentials
- Prisma persistence — complete for PostgreSQL and local SQLite
- Vercel Analytics and Speed Insights — integrated in the root layout

## Project layout

```text
src/
  app/
    api/               REST routes for accounts, catalog, chat and orders
    mcp/               Streamable HTTP MCP endpoint
    page.tsx           Ordering workspace entry point
  components/          Chat, catalog, cart and account views
  hooks/               Client state, streaming and dictation
  lib/
    agent.ts           Gemini tool-calling loop
    commerce.ts        Cart, preview, order and tracking operations
    guardrails.ts      Diet, allergen, budget and catalog text checks
    catalog-dishes.ts  Filtered dish browsing and comparison
    mcp.ts             MCP tool definitions
prisma/                Schemas, seed and Turso SQL
data/                  Catalog and evaluation fixtures
scripts/               Evaluation, build and integration checks
```

```mermaid
flowchart TD
  Browser["User Browser"] e1@--> AuthEntry["AuthEntry: Sign in / Create Account / Google / Demo"]
  AuthEntry e2@--> Workspace["Ordering Workspace: page.tsx, components/ and hooks/"]
  Workspace e3@--> Rest["REST API Routes: src/app/api/"]
  Workspace e4@-.->|Connection details| McpRoute["MCP Endpoint: src/app/mcp/"]
  External["External MCP Client"] e5@--> McpRoute
  Rest e6@-->|Chat| Agent["agent.ts: Gemini tool loop"]
  Agent e7@--> Tools["agent-tools.ts: tool bindings"]
  Rest e8@--> Commerce["commerce.ts: cart and order operations"]
  Rest e9@--> Catalog["catalog-dishes.ts: dish browsing"]
  McpRoute e10@--> McpTools["mcp.ts: MCP tool definitions"]
  McpTools e11@--> Commerce
  Tools e12@--> Commerce
  Tools e13@--> Guards["guardrails.ts: diet, allergens and budget"]
  Commerce e14@--> Guards
  Catalog e15@--> Guards
  Commerce e16@--> Prisma["prisma.ts: Prisma client"]
  Catalog e17@--> Prisma
  Prisma e18@--> Database["Database: Neon PostgreSQL or local SQLite"]
  Seed["prisma/: schemas and seed data"] e19@-.-> Database

  classDef frontend fill:#e0f2fe,stroke:#0284c7,color:#0f172a
  classDef gateway fill:#eef2ff,stroke:#4f46e5,color:#0f172a
  classDef safety fill:#fef3c7,stroke:#d97706,color:#0f172a
  classDef data fill:#dcfce7,stroke:#16a34a,color:#0f172a
  class Browser,AuthEntry,Workspace,External frontend
  class Rest,McpRoute,McpTools gateway
  class Agent,Tools,Guards safety
  class Commerce,Catalog,Prisma,Database,Seed data

  e1@{ animate: true }
  e2@{ animate: true }
  e3@{ animate: true }
  e4@{ animate: true }
  e5@{ animate: true }
  e6@{ animate: true }
  e7@{ animate: true }
  e8@{ animate: true }
  e9@{ animate: true }
  e10@{ animate: true }
  e11@{ animate: true }
  e12@{ animate: true }
  e13@{ animate: true }
  e14@{ animate: true }
  e15@{ animate: true }
  e16@{ animate: true }
  e17@{ animate: true }
  e18@{ animate: true }
  e19@{ animate: true }

  linkStyle 0,1,2,3,4,9 stroke:#0284c7,stroke-width:2px,stroke-dasharray:2 6 !important,stroke-linecap:round
  linkStyle 5,6,12,13,14 stroke:#d97706,stroke-width:2px,stroke-dasharray:2 6 !important,stroke-linecap:round
  linkStyle 7,8,10,11,15,16,17,18 stroke:#16a34a,stroke-width:2px,stroke-dasharray:2 6 !important,stroke-linecap:round
```

The workspace shows the connection details for external MCP clients. Those clients call `/mcp` through `src/app/mcp/`.

The profile supplies constraints to chat and catalog queries. Gemini requests actions through the same services used by REST and MCP, so a model response cannot bypass the checks. See [ARCHITECTURE.md](ARCHITECTURE.md) for the request lifecycle.

## Setup / Installation

Use Node.js 22 and npm. From the repository root

```sh
npm install
```

### Environment Setup (.env.example)

Copy the example environment file to `.env.local` for Next.js and Prisma.

```powershell
Copy-Item .env.example .env.local
```

On macOS or Linux, use `cp .env.example .env.local`. You can also copy it to `.env`; `.env.local` takes precedence. Generate a session secret and put it in `AUTH_SECRET` in your local file. Existing deployments may use `JWT_SECRET` instead. Set only one.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set these values in `.env.local` and keep the file out of source control.

```dotenv
DATABASE_URL="file:./dev.db"
AUTH_SECRET="your-generated-secret"
GEMINI_API_KEY=
```

Set `DATABASE_URL` to your PostgreSQL connection string for a hosted database. Set `GEMINI_API_KEY` to use Gemini, or leave it blank to use the local catalog agent. Google sign-in is optional. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from your OAuth client, and set `GOOGLE_REDIRECT_URI` to the registered callback URL. See `.env.example` for the other options.

```sh
npx prisma db push
npx prisma db seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The seed creates 120 restaurants, 3,000 dishes and the shared demo account.

### Test & Demo Logins

Select **Use Demo Account** on the sign-in screen to enter the workspace in one click. For a manual incognito test, sign in with `demo@twiggygenie.app` and `Demo@1234`. The server creates the demo profile on first login if it is missing. The shared account is available in production by default. Set `ENABLE_DEMO_ACCOUNT=false` to disable it. Avoid entering personal details in the shared profile.

## Usage

Sign in with the demo account or create an account, then set your city, diet, allergens and budget in your profile. Ask Genie for a meal or browse restaurants and dishes in Catalog Explorer. Add dishes from one restaurant, review the cart and confirm the order in the preview. The order tracker shows its simulated progress.

The same account can connect an external tool through MCP. See [Connect an MCP client](#connect-an-mcp-client) for configuration examples.

With the development server running, use a second terminal for the evaluation.

```sh
npm run eval
```

For a production compile and an isolated end-to-end run

```sh
npx next build --webpack
npm run test:competition
```

The competition runner creates and removes a temporary SQLite database. It runs the evaluation against a local production server. The default evaluation uses the local agent. `npm run eval -- --with-llm` also calls Gemini and may use API quota. Run evaluations against a test database because they create accounts and orders.

## Deploy on Vercel

1. Import the repository as a Next.js project. Use Node.js 22 and the default `npm run build` command.
2. Provision a hosted PostgreSQL database, such as Neon. Set `DATABASE_URL`, `AUTH_SECRET` and `GEMINI_API_KEY` in the project’s Environment Variables settings. Use a unique random session secret. If the runtime URL uses a pooler, set `DIRECT_URL` to the provider’s direct connection URL for schema operations.
3. Set `APP_ORIGIN` to the public HTTPS origin. For Google sign-in, also set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REDIRECT_URI` to the registered callback at `/api/auth/google/callback`.
4. Initialize a **fresh** database from a trusted shell with the same database variables. Generate the matching client, review the target, then run the schema push and seed.

   ```sh
   npm run db:generate
   npx prisma db push
   npx prisma db seed
   ```

5. Deploy. Sign in with a test account, send a meal request in Genie Chat and confirm that the response and catalog cards appear. Check Vercel function logs if the request fails. Redeploy after changing environment variables.

Use a separate database and secret for previews. The Vercel build rejects file-based databases and weak session secrets. Production disables `/api/eval/token` by default. Enable `ENABLE_EVAL_API=true` only in a protected test deployment. The shared demo login works without a separate seed step for the account itself. Never enable fixed phone OTPs on a public deployment.

For later schema changes, back up the database and review a migration plan before applying changes. The initial `db push` above is for a fresh database. See [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables) and [Prisma’s Vercel guide](https://www.prisma.io/docs/orm/v6/prisma-client/deployment/serverless/deploy-to-vercel).

### Turso

For a new Turso database, set `DATABASE_URL` to its `libsql://` URL and `TURSO_AUTH_TOKEN` to its token. Apply `prisma/turso-init.sql` using the Turso CLI, then run `npm run db:generate` and `npx prisma db seed` with those variables set. Prisma’s `db push` targets a local SQLite file for this provider. Review the checked-in upgrade SQL and back up existing databases before applying changes.

## Connect an MCP client

Sign in and copy the token from **MCP** in the header. Use the deployed HTTPS URL in place of localhost when connecting remotely. Keep tokens out of source control.

For Cursor, add this to your user-level MCP configuration

```json
{
  "mcpServers": {
    "twiggy-genie": {
      "url": "http://localhost:3000/mcp",
      "headers": { "Authorization": "Bearer YOUR_MCP_TOKEN" }
    }
  }
}
```

For Claude Desktop, use the included stdio bridge. Replace the script path with its absolute path on your machine.

```json
{
  "mcpServers": {
    "twiggy-genie": {
      "command": "node",
      "args": ["/absolute/path/to/twiggy-genie/scripts/mcp-stdio.mjs"],
      "env": {
        "TWIGGY_MCP_URL": "http://localhost:3000/mcp",
        "TWIGGY_MCP_TOKEN": "YOUR_MCP_TOKEN"
      }
    }
  }
}
```

MCP Inspector can connect over Streamable HTTP to `/mcp` with the same bearer header.

## Engineering checks

```sh
npm run db:check-schemas
npm run typecheck
npm run lint
npm run build
npm run test:competition
npm run test:deployment
```

The evaluation covers tool authentication, dietary and allergen checks, budget limits, preview expiry and confirmation. The isolated suite also checks catalog filtering, account and refund flows, dictation and the local fallback. See [the project report](docs/PROJECT_REPORT.md) for the latest verification results and limitations.

Before a public launch, configure rate limits for sign-in, chat and other write endpoints at the deployment boundary. Keep production database backups and test restoration.

## First GitHub push

Review the files before committing. Environment files and local databases should not appear in the list.

```sh
git status --short
git add .
git diff --cached --check
git diff --cached --stat
git commit -m "Prepare Twiggy Genie for deployment"
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
```

## AI Usage Log

- Codex assisted with the sign-in flow, UI and layout refinements, including sticky catalog controls, dish image mapping and the Mermaid architecture diagram. It also helped wire the favicon and Vercel analytics integrations.
- Gemini 2.5 Flash is the model used by Genie for conversational meal discovery and tool calls. The app also has a local fallback for requests when Gemini is unavailable.
- Local verification included the production build, isolated demo-login checks and an incognito browser run. The deployed site and its environment still need their own incognito check.
