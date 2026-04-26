# Headless E-commerce Platform

A multi-market headless e-commerce stack built around a modular Node.js backend, a React admin panel, and a Next.js storefront.

## Stack overview

| Component | Tech | Location | Default port |
|-----------|------|----------|---------------|
| **Backend API** | Node.js 20 · Express · TypeScript · tsyringe DI · PostgreSQL 16 · Redis 7 · BullMQ | `./` | `3000` |
| **Admin panel** | React 19 · Vite · TanStack Query · React Router | `./admin/` | `3002` (Docker) / `5173` (dev) |
| **Storefront** | Next.js 16 · React 19 · next-intl · Tailwind | `../headless-ecom-storefront/` | `3001` |

### Key features

- **Multi-market** architecture (EUR / USD / GBP / CHF / CAD), market resolved per request via `X-Market` header
- **i18n**: 6 storefront locales (en, fr, de, es, it, nl); market may have multiple languages (e.g. CH = de/fr/it)
- **Payments**: Stripe + PayPal
- **Email**: Resend, queued via BullMQ
- **Invoices**: locale + currency-aware PDF generation (pdfkit)
- **Auth**: JWT (access + refresh) for customers and admins
- **Class-based OOP** throughout the backend with tsyringe DI

## Repository layout

```
headless-ecom-core/          # Backend + admin panel
├── src/                     # Express app, modules, services
├── admin/                   # React admin SPA (Vite)
├── migrations/              # SQL migrations (node-pg-migrate)
├── scripts/                 # seed.ts, create-test-db.ts
├── tests/                   # vitest unit + e2e
├── Dockerfile               # Production backend image
├── Dockerfile.tools         # Tools image (migrations, seeds)
└── docker-compose.yml       # Full stack orchestration

headless-ecom-storefront/    # Next.js customer-facing site
├── src/                     # App Router pages, components
├── messages/                # Translations (en/fr/de/es/it/nl)
└── Dockerfile
```

## Local development (without Docker)

### Prerequisites
- Node.js >= 20
- PostgreSQL 16
- Redis 7

### Backend
```bash
npm install
cp .env.example .env       # fill in your values
npm run migrate:up
npm run seed               # optional sample data
npm run dev                # http://localhost:3000
```

### Admin panel
```bash
cd admin
npm install
npm run dev                # http://localhost:5173 (proxies /api → :3000)
```

### Storefront
```bash
cd ../headless-ecom-storefront
npm install
# create .env.local — see .env.local.example
npm run dev                # http://localhost:3001
```

## Docker

The full stack runs from `docker-compose.yml` at the backend root. The compose file builds the storefront from `../headless-ecom-storefront`, so both repos must sit side-by-side on disk.

### First-time setup

```bash
# 1. Configure secrets (single .env file for both local dev and Docker)
cp .env.example .env       # then edit values

# 2. Start infrastructure + apps
docker compose up -d --build

# 3. Run migrations (one-shot, see "Tools" below)
docker compose --profile tools run --rm migrate

# 4. (Optional) seed sample data
docker compose --profile tools run --rm seed
```

After setup:
- Backend API → http://localhost:3000
- Storefront → http://localhost:3001
- Admin panel → http://localhost:3002

### Services

| Service | Image | Notes |
|---------|-------|-------|
| `postgres` | `postgres:16-alpine` | Volume: `pgdata`. Healthcheck via `pg_isready`. |
| `redis` | `redis:7-alpine` | Volume: `redisdata`. |
| `backend` | Built from `Dockerfile` | Waits for postgres + redis healthy. |
| `storefront` | Built from `../headless-ecom-storefront/Dockerfile` | Next.js standalone. Server-side proxies `/api/*` to `backend:3000`. |
| `admin` | Built from `./admin/Dockerfile` | nginx-served SPA. Proxies `/api/*` to `backend:3000`. |
| `migrate` | Built from `Dockerfile.tools` | **Profile: `tools`**. One-shot. |
| `seed` | Built from `Dockerfile.tools` | **Profile: `tools`**. One-shot. |

### Migrations and seeds in Docker

Migrations are **not run automatically** when the stack starts. This is intentional:
- In production, schema changes should be a deliberate, reviewed step — not coupled to a code deploy.
- Failed migrations during container startup cause downtime; running them as a separate step keeps the apps deployable independently.

Both `migrate` and `seed` live behind the `tools` Compose profile, so they're skipped by default and only invoked on demand:

```bash
# Apply pending migrations
docker compose --profile tools run --rm migrate

# Roll back the last migration
docker compose --profile tools run --rm migrate npm run migrate:down

# Create a new migration file
docker compose --profile tools run --rm migrate npm run migrate:create -- my_new_table

# Seed sample data
docker compose --profile tools run --rm seed
```

The `--rm` flag cleans up the one-shot container after it exits.

### Common Compose commands

```bash
docker compose up -d                        # start everything
docker compose down                         # stop (volumes preserved)
docker compose down -v                      # stop + delete volumes (DESTROYS DB)
docker compose logs -f backend              # tail backend logs
docker compose restart backend              # restart a service
docker compose build --no-cache backend     # force rebuild
docker compose exec backend sh              # shell into a running container
docker compose ps                           # service status
```

## Architecture notes

### Multi-market

A market is identified by code (`fr-eu`, `us`, `ch`, etc.) and carries:
- `currency_code` (EUR, USD, GBP, CHF, CAD)
- `country_code`
- One or more `language_code`s (a market like CH has 3)

The frontend sends `X-Market: <code>` on every request. The backend's `resolveMarket` middleware attaches `req.market` to all storefront requests. **Market != language**: language comes from the URL path (`/fr/...`, `/de/...`).

### Request flow (storefront → backend)

```
Browser                Next.js (port 3001)            Backend (port 3000)
   │                          │                              │
   │  GET /api/products       │                              │
   ├─────────────────────────►│                              │
   │                          │  rewrite to                  │
   │                          │  http://backend:3000/api/... │
   │                          ├─────────────────────────────►│
   │                          │                              │
```

`NEXT_PUBLIC_API_URL=/api/storefront` keeps browser calls relative; Next's server-side rewrite proxies them to the backend on the Docker network.

### DI container

Every service/repository/controller is decorated with `@injectable()` and resolved via `tsyringe`. New modules should follow the same pattern (see existing modules for reference).

## Testing

```bash
npm test                  # vitest watch mode
npm run test:unit         # unit tests only
npm run test:e2e          # e2e (requires test DB)
npm run test:db:create    # create headless-ecom-core-test
npm run test:db:migrate   # apply migrations to test DB
npm run test:coverage     # coverage report
```

Mock helpers live in `tests/helpers/mocks.ts`. E2E setup is in `tests/helpers/e2e-setup.ts`.

## Environment variables

A **single `.env` file** at the backend root drives both local development (`npm run dev`) and Docker Compose. See [`.env.example`](.env.example) for the full list.

How Compose uses it:
- `env_file: .env` passes every variable to the `backend`, `migrate`, and `seed` containers.
- A small `environment:` block in `docker-compose.yml` overrides values that need to point at the Docker network (`DATABASE_URL`, `REDIS_URL`, `NODE_ENV`, `PORT`, `CORS_ORIGINS`).
- Two Compose-only keys live in the same `.env`:
  - `POSTGRES_PASSWORD` — initial password for the postgres container, also used to build the Docker `DATABASE_URL`
  - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_PAYPAL_CLIENT_ID` — baked into the storefront image at build time

Storefront-specific vars (in `headless-ecom-storefront/.env.local`, only for local dev):
- `NEXT_PUBLIC_API_URL` — defaults to `/api/storefront` (relative, proxied by Next)
- `BACKEND_INTERNAL_URL` — set in Docker to `http://backend:3000` so server-side rewrites resolve
