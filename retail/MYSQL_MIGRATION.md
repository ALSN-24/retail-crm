# retail-crm-v2 — MySQL migration guide

This project was originally built on **Supabase** (PostgreSQL + Supabase client + Supabase Auth).
It is now fully self-contained on **MySQL 8.0+**, with credential-based authentication and JWT
session cookies. No external services are required beyond a MySQL database.

---

## What changed

| Area | Before | After |
|------|--------|-------|
| Database | Supabase / PostgreSQL | MySQL 8.0+ via `mysql2` |
| Auth | Supabase Auth (email magic link) | Credential auth — bcrypt passwords + signed JWT cookie |
| Session | Supabase SSR cookie | `crm_session` HttpOnly JWT cookie (HS256, 7-day expiry) |
| Client queries | `supabase.from(…).select(…)` | `fetch('/api/…')` → Next.js API routes → raw SQL |
| Middleware | Supabase session refresh | Edge JWT verification |
| Removed packages | `@supabase/ssr`, `@supabase/supabase-js`, `@vercel/analytics` | — |
| Added packages | — | `mysql2`, `bcryptjs`, `jose`, `@types/bcryptjs` |

---

## Quick start

### 1. Install dependencies

```bash
npm install
```

### 2. Create the database

```bash
mysql -u root -p < scripts/001_create_tables_mysql.sql
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_password_here
MYSQL_DATABASE=retail_crm

# Generate a strong secret: openssl rand -base64 32
JWT_SECRET=replace_with_a_long_random_secret
```

### 4. Run

```bash
npm run dev
```

Visit `http://localhost:3000` — you will be redirected to `/auth/login`.
Create your first account via the Sign up link.

---

## Verifying the setup

`GET /api/health` returns the DB and env var status:

```bash
curl http://localhost:3000/api/health
# { "status": "ok", "checks": { "db": true, "jwt_secret": true, "mysql_host": true } }
```

---

## Project file map

```
app/
  page.tsx                    dashboard
  customers/page.tsx
  inventory/page.tsx
  orders/page.tsx
  reports/page.tsx

  auth/
    login/page.tsx            login form
    sign-up/page.tsx          registration form
    sign-up-success/page.tsx  post-registration landing
    error/page.tsx            generic auth error page

  api/
    auth/
      login/route.ts          POST  - verify credentials, set JWT cookie
      logout/route.ts         POST  - clear JWT cookie
      register/route.ts       POST  - create user, set JWT cookie
    customers/
      route.ts                GET, POST
      [id]/route.ts           PUT, DELETE
    products/
      route.ts                GET, POST
      [id]/route.ts           PUT, DELETE
    orders/
      route.ts                GET, POST
      [id]/route.ts           GET, PUT, DELETE
    health/
      route.ts                GET  - liveness check (no auth required)

components/
  crm-layout.tsx              shell with sidebar
  crm-sidebar.tsx             nav + logout button
  customers-content.tsx       client component - CRUD + toast feedback
  inventory-content.tsx       client component - CRUD + toast feedback
  orders-content.tsx          client component - CRUD + toast feedback
  dashboard-content.tsx       read-only stats display
  reports-content.tsx         read-only charts (recharts)

lib/
  auth.ts                     createUser, signIn, signOut, getSession, createSession
  mysql/
    db.ts                     pool singleton, query(), queryOne(), withTransaction()
    queries.ts                all data-access functions
  types.ts                    Customer, Product, Order, OrderItem, DashboardStats

middleware.ts                 JWT verification for all page + API routes
scripts/
  001_create_tables_mysql.sql full schema
```

---

## Authentication flow

```
Sign up  POST /api/auth/register  bcrypt hash  INSERT users  sign JWT  set cookie  redirect /
Login    POST /api/auth/login     bcrypt verify sign JWT      set cookie  redirect /
Logout   POST /api/auth/logout    expire cookie redirect /auth/login
```

The `middleware.ts` runs on every request (edge runtime):

- `/api/auth/*` and `/api/health` -- public, no auth required
- All other `/api/*` -- requires valid JWT cookie; returns 401 if missing/expired
- `/`, `/customers`, `/inventory`, `/orders`, `/reports` -- requires valid JWT cookie; redirects to `/auth/login` if missing/expired
- `/auth/login`, `/auth/sign-up` -- redirects to `/` if already authenticated

---

## Database schema overview

```sql
users          id, email, password_hash, name
customers      id, name, email, phone, address, member_since
products       id, name, sku, category, price, stock, low_stock_threshold, description, status
orders         id, customer_id (FK customers), status, total
order_items    id, order_id (FK orders), product_id (FK products), quantity, price
```

All tables use CHAR(36) UUIDs generated via crypto.randomUUID() in application code.
Dates are stored as DATETIME and returned as ISO strings (dateStrings: true in the pool config).
DECIMAL columns are automatically cast to JS numbers (decimalNumbers: true).
Multi-row writes (e.g. creating an order with items) use withTransaction() so partial failures
are automatically rolled back.

---

## Notes

- Node.js 19+ is required for crypto.randomUUID(). On Node 18, replace with
  `import { randomUUID } from 'crypto'` and call randomUUID().
- `serverExternalPackages: ["mysql2", "bcryptjs"]` in next.config.mjs prevents Next.js
  from attempting to bundle these Node.js native packages for the edge runtime.
- The pool singleton is stored on globalThis.__mysqlPool in development so that Next.js HMR
  module reloads reuse the existing pool instead of leaking connections.
- Supabase Row-Level Security policies are no longer needed. The API routes are protected at
  the middleware level and the MySQL schema has no equivalent concept.
