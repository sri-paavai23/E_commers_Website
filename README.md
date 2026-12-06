# Amazing Store — Production Single-Shop E-Commerce Platform

A production-ready, mobile-first single-shop e-commerce web application built with **Next.js (App Router, TypeScript strict)**, **MongoDB Atlas + Mongoose**, **Tailwind CSS + shadcn/ui**, **Framer Motion**, **Zustand**, **React Hook Form**, and **Zod**.

- **Customers never log in**: guest shopping cart persists in `localStorage` via Zustand; checkout collects delivery details and generates sequential order numbers (`ORD-0001`) with server-recomputed totals and no online payment gateway.
- **Admin-only portal (`/admin`)**: single-administrator authentication protected by HTTP-only `SameSite=Strict` signed JWT cookies, CSRF verification, and per-IP rate limiting.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Cache Components / ISR with `revalidateTag`)
- **Language**: TypeScript (`strict: true`, zero `any`)
- **Database**: MongoDB Atlas + Mongoose (transactions for order creation, atomic `Counter` for order numbers)
- **UI & Motion**: Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Framer Motion (`reducedMotion="user"`), Lucide icons, Sonner toasts
- **Forms & Validation**: React Hook Form + Zod (shared client/server schemas)
- **State**: Zustand persisted to `localStorage` (hydration-safe)
- **Media, Rate Limiting & Monitoring**: Cloudinary signed uploads, Upstash Redis rate limiting, Resend owner notifications, Pino structured logs, Sentry error tracking
- **Testing & CI**: Vitest, `mongodb-memory-server` (replica set), Playwright, GitHub Actions

---

## 1. Local Setup

### Prerequisites

- Node.js **22.x** and npm **10+**
- A MongoDB Atlas cluster (or local MongoDB running as a replica set for transactions)

### Installation

```bash
git clone <your-repo-url>
cd Amazing_store
npm ci
cp .env.example .env.local
```

### Generate Admin Password Hash & Auth Secret

```bash
# Generate a bcrypt password hash (cost 12) for ADMIN_PASSWORD_HASH:
npm run hash-password -- "YourStrongPassword123!"

# Generate a 64-char hex secret for AUTH_SECRET:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the generated values and your MongoDB URI into `.env.local`.

### Seed Sample Catalog (Idempotent)

Populates **4 categories** and **5 products per category** (20 products total) and initializes the `order` counter:

```bash
npm run seed
```

### Start Development Server

```bash
npm run dev
```

- Public storefront: `http://localhost:3000`
- Admin login: `http://localhost:3000/admin/login`
- Health endpoint: `http://localhost:3000/api/health`

---

## 2. Environment Variables

All environment variables are validated at startup in `src/lib/env.ts` (server-only) and `src/lib/public-env.ts` (`NEXT_PUBLIC_*` only). Missing or malformed required variables fail fast on startup.

| Variable                      | Scope  | Required  | Description                                                     |
| :---------------------------- | :----- | :-------- | :-------------------------------------------------------------- |
| `MONGODB_URI`                 | Server | Yes       | MongoDB Atlas connection string (`mongodb+srv://...`)           |
| `ADMIN_EMAIL`                 | Server | Yes       | Single-shop administrator login email                           |
| `ADMIN_PASSWORD_HASH`         | Server | Yes       | Cost-12 bcrypt hash generated via `npm run hash-password`       |
| `AUTH_SECRET`                 | Server | Yes       | 32+ character random secret for signing JWT cookies             |
| `CLOUDINARY_CLOUD_NAME`       | Server | Optional* | Cloudinary cloud name (*all 3 `CLOUDINARY_*` required together) |
| `CLOUDINARY_API_KEY`          | Server | Optional* | Cloudinary API key                                              |
| `CLOUDINARY_API_SECRET`       | Server | Optional* | Cloudinary API secret (never sent to client)                    |
| `UPSTASH_REDIS_REST_URL`      | Server | Optional* | Upstash Redis REST URL (*both `UPSTASH_*` required together)    |
| `UPSTASH_REDIS_REST_TOKEN`    | Server | Optional* | Upstash Redis REST token                                        |
| `RESEND_API_KEY`              | Server | Optional  | Resend API key for owner order email notifications              |
| `RESEND_FROM_EMAIL`           | Server | Optional  | Verified sender email in Resend                                 |
| `OWNER_NOTIFICATION_EMAIL`    | Server | Optional  | Recipient email for new orders (defaults to `ADMIN_EMAIL`)      |
| `SENTRY_DSN`                  | Server | Optional  | Sentry DSN for server/API error reporting                       |
| `NEXT_PUBLIC_SITE_URL`        | Public | Yes       | Canonical URL (e.g., `https://yourshop.com`)                    |
| `NEXT_PUBLIC_SHOP_NAME`       | Public | Optional  | Storefront display name (default: `Amazing Store`)              |
| `NEXT_PUBLIC_CURRENCY_CODE`   | Public | Optional  | 3-letter ISO currency (default: `USD`)                          |
| `NEXT_PUBLIC_CURRENCY_LOCALE` | Public | Optional  | BCP-47 locale (default: `en-US`)                                |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Public | Optional  | Digits-only WhatsApp number for order confirmation links        |
| `NEXT_PUBLIC_SENTRY_DSN`      | Public | Optional  | Sentry DSN for client error boundary reporting                  |

---

## 3. Testing & Quality Checks

```bash
npm run format:check   # Prettier check
npm run lint           # ESLint (no explicit any, no console.log)
npm run typecheck      # TypeScript strict check (tsc --noEmit)
npm test               # Vitest unit + MongoMemoryReplSet integration tests
npm run build          # Production Next.js build
```

### Playwright End-to-End Tests

Ensure Playwright browsers are installed (`npx playwright install chromium`), `.env.local` points to a test database, and sample data is seeded (`npm run seed`), then run:

```bash
npm run test:e2e
```

You can override credentials via `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` or target a running server with `PLAYWRIGHT_BASE_URL=http://localhost:3000`.

---

## 4. Production Deployment

### Option A: Vercel + MongoDB Atlas (Recommended)

1. **MongoDB Atlas Setup**:
   - Create an **M0** (or higher) cluster in your target region (closest to your Vercel deployment region, e.g., `us-east-1` or `ap-south-1`).
   - **Least-Privilege Database User**: Under _Database Access_, create a dedicated user (e.g. `amazing_store_app`) with role **`readWrite` scoped strictly to the `amazing_store` database** (never grant `atlasAdmin` or `readWriteAnyDatabase`).
   - **Network Access**: Under _Network Access_, allow Vercel egress (`0.0.0.0/0` if using dynamic Vercel IPs, combined with strong 32+ char credentials, OR configure Vercel Private Link / Static Egress IPs on Pro/Enterprise).
   - **Backups**: Enable **Continuous Cloud Backup** (M10+) or scheduled daily snapshots in Atlas.
2. **Vercel Setup**:
   - Import the repository in Vercel (`Framework Preset: Next.js`).
   - Add every environment variable from `.env.example` under _Project Settings -> Environment Variables_ (use a fresh production `AUTH_SECRET` and production `ADMIN_PASSWORD_HASH`).
   - Set `NEXT_PUBLIC_SITE_URL` to your production HTTPS domain (e.g., `https://shop.yourdomain.com`).
3. **Custom Domain & HTTPS**:
   - Under _Project Settings -> Domains_, add your custom domain and configure the DNS `A` / `CNAME` records shown by Vercel.
   - Vercel automatically provisions and renews Let's Encrypt TLS certificates and enforces HTTPS alongside the app's `Strict-Transport-Security` header.
4. **Post-Deploy Verification**:
   - Visit `https://shop.yourdomain.com/api/health` and confirm `{"ok":true,"data":{"status":"healthy","database":{"connected":true,...}}}`.
   - Visit `https://shop.yourdomain.com/sitemap.xml` and `https://shop.yourdomain.com/robots.txt`.

### Option B: VPS with Docker & Docker Compose

1. Provision a Linux VPS (Ubuntu 24.04) with Docker & Docker Compose installed.
2. Create `.env.local` on the server from `.env.example`.
   - If using MongoDB Atlas, remove the `mongo` service from `docker-compose.yml` and set `MONGODB_URI` to Atlas.
   - If using the included `mongo` replica-set container, set `MONGODB_URI=mongodb://mongo:27017/amazing_store?replicaSet=rs0`.
3. Build and start:
   ```bash
   docker compose up -d --build
   ```
4. Place **Caddy** or **Nginx + Certbot** in front of port `3000` for automatic HTTPS TLS termination and reverse proxying (`X-Forwarded-Proto`, `X-Forwarded-For`, `Host`).

---

## 5. Backup & Restore

### MongoDB Atlas Snapshots

- **Restore via Atlas UI**: Navigate to _Cluster -> Backup -> Snapshots_, select a snapshot, and restore either to the primary cluster or a staging cluster.

### Manual `mongodump` / `mongorestore`

Requires [MongoDB Database Tools](https://www.mongodb.com/docs/database-tools/):

```bash
# Backup (creates timestamped archive)
mongodump --uri="$MONGODB_URI" --archive=backup-$(date +%Y%m%d).gz --gzip

# Restore (use --drop carefully if replacing collections)
mongorestore --uri="$MONGODB_URI" --archive=backup-20261203.gz --gzip --drop
```

_Tip_: Also periodically export your orders as CSV from `/admin/orders` using the **Export CSV** button for offline accounting records.

---

## 6. Shop Owner Handover Guide

### Signing In

1. Go to **`https://yourshop.com/admin/login`** (this link is intentionally hidden from search engines via `robots.txt`).
2. Sign in with your configured `ADMIN_EMAIL` and password.
3. Always click **Logout** in the bottom-left sidebar when finished on a shared computer.

### Daily Operations

1. **Dashboard (`/admin`)**: View live counts of **Total Orders**, **New Orders** (awaiting confirmation), **Products**, **Categories**, and the **Latest 5 Orders**.
2. **Processing Orders (`/admin/orders`)**:
   - Filter by status (`NEW`, `CONTACTED`, `CONFIRMED`, `DELIVERED`, `CANCELLED`), date range, or search by customer name, phone, or order number (`ORD-0001`).
   - Click an order to open full details: use **Call customer** or **WhatsApp customer** to confirm delivery, update the **Order Status**, record **Internal Admin Notes**, and click **Save Updates**.
   - Click **Export CSV** to download filtered or full order spreadsheets.
3. **Managing Categories (`/admin/categories`)**:
   - Click **Add Category**, enter a name (slug auto-generates), upload a cover image, and toggle **Active**.
   - Drag rows or edit order numbers and click **Save Order** to rearrange categories on the home page immediately.
   - If deleting a category that still has products, choose another category to reassign those products before deleting.
4. **Managing Products (`/admin/products`)**:
   - Click **Add Product**, select a category, set **Regular Price** and optional **Offer Price** (must be lower than regular price), upload up to 8 images, and toggle **In Stock** / **Active**.
   - Use the table switches to mark items out-of-stock or hidden in one click—storefront pages refresh automatically.

### Rotating the Admin Password

1. Run `npm run hash-password -- "NewStrongPassword!"` locally.
2. Update `ADMIN_PASSWORD_HASH` (and optionally `AUTH_SECRET` to invalidate all active sessions) in your hosting environment variables and redeploy.

# E_commers_Website
